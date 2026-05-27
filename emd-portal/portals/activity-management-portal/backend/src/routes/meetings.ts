import { Router, Response } from 'express';
import pool from '../database';
import { AuthenticatedRequest, authMiddleware, roleMiddleware } from '../middleware/auth';

const router = Router();

// Create meeting
router.post('/', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const { title, description, client_name, client_email, client_phone, meeting_date, duration, duration_minutes, agenda, location, meeting_link, clients, remark_type, follow_up_date, follow_up_time, remarks } = req.body;

    const clientsString = typeof clients === 'string' ? clients : (clients ? JSON.stringify(clients) : null);
    let normalizedClientName = client_name || null;
    let normalizedClientEmail = client_email || null;
    let normalizedClientPhone = client_phone || null;

    if ((!normalizedClientName || !normalizedClientEmail || !normalizedClientPhone) && clientsString) {
      try {
        const parsed = JSON.parse(clientsString);
        const list = Array.isArray(parsed) ? parsed : [parsed];
        const firstValid = list.find((c: any) => c && (c.name || c.email || c.contact || c.phone));
        if (firstValid) {
          if (!normalizedClientName) normalizedClientName = firstValid.name || null;
          if (!normalizedClientEmail) normalizedClientEmail = firstValid.email || null;
          if (!normalizedClientPhone) normalizedClientPhone = firstValid.contact || firstValid.phone || null;
        }
      } catch {
        // Keep incoming values if clients parsing fails
      }
    }

    // DB column `client_name` is non-null; keep insert resilient for dashboard flow.
    if (!normalizedClientName) {
      normalizedClientName = title || 'Client';
    }

    if (!meeting_date) {
      return res.status(400).json({ error: 'Meeting date is required' });
    }

    const conn = await pool.getConnection();
    const [result] = await conn.query(
      'INSERT INTO meetings (organizer_id, title, description, client_name, client_email, client_phone, meeting_date, duration, duration_minutes, agenda, location, meeting_link, clients, remark_type, follow_up_date, follow_up_time, remarks, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        req.user.id, 
        title || null,
        description || null,
        normalizedClientName,
        normalizedClientEmail,
        normalizedClientPhone,
        meeting_date, 
        duration || null,
        duration_minutes || 30, 
        agenda || null, 
        location || null, 
        meeting_link || null,
        clientsString,
        remark_type || null,
        follow_up_date || null,
        follow_up_time || null,
        remarks || null,
        'scheduled'
      ]
    );
    const insertId = (result as any).insertId;

    // Create notifications for recipients
    try {
      let recipientIds: number[] = [];
      if (req.body.notify_user_ids) {
        if (Array.isArray(req.body.notify_user_ids)) {
          recipientIds = req.body.notify_user_ids.map((v: any) => parseInt(v)).filter(Boolean);
        } else if (typeof req.body.notify_user_ids === 'string') {
          recipientIds = req.body.notify_user_ids.split(',').map((s: string) => parseInt(s.trim())).filter(Boolean);
        }
      }

      if (recipientIds.length === 0) {
        const [rows] = await conn.query('SELECT id FROM users WHERE is_active = 1');
        if (Array.isArray(rows)) {
          recipientIds = (rows as any[]).map(r => r.id).filter((id: number) => id !== req.user!.id);
        }
      }

      const message = `New meeting scheduled by ${req.user.name || req.user.email}: ${title || 'Meeting'}`;
      const link = `/tasktracker/meetings/${insertId}`;

      for (const rid of recipientIds) {
        await conn.query(
          'INSERT INTO notifications (recipient_user_id, actor_user_id, portal, entity_type, entity_id, message, link, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())',
          [rid, req.user.id, 'tasktracker', 'meeting', insertId, message, link]
        );
      }
    } catch (notifErr) {
      console.error('Notification creation error (meetings):', notifErr);
    }

    conn.release();

    res.status(201).json({
      id: insertId,
      organizer_id: req.user.id,
      title,
      meeting_date,
      status: 'scheduled',
    });
  } catch (err: any) {
    console.error('Meeting creation error:', err);
    res.status(500).json({ error: err.message || 'Failed to create meeting' });
  }
});

// Get upcoming meetings
router.get('/upcoming', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const conn = await pool.getConnection();
    const now = new Date();

    const [meetings] = await conn.query(
      'SELECT * FROM meetings WHERE organizer_id = ? AND meeting_date > ? AND status IN (?, ?) ORDER BY meeting_date ASC',
      [req.user.id, now, 'scheduled', 'rescheduled']
    );
    conn.release();

    res.json(meetings);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch meetings' });
  }
});

// Get user's meetings
router.get('/user/:userId', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const userId = parseInt(req.params.userId);
    const { status, start_date, end_date } = req.query;

    // Check permission
    if (req.user.id !== userId && !['admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    let query = 'SELECT * FROM meetings WHERE organizer_id = ?';
    const params: any[] = [userId];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    if (start_date) {
      query += ' AND DATE(meeting_date) >= ?';
      params.push(start_date);
    }

    if (end_date) {
      query += ' AND DATE(meeting_date) <= ?';
      params.push(end_date);
    }

    query += ' ORDER BY meeting_date DESC';

    const conn = await pool.getConnection();
    const [meetings] = await conn.query(query, params);
    conn.release();

    res.json(meetings);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch meetings' });
  }
});

// Get meeting by ID
router.get('/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const conn = await pool.getConnection();
    const [meetings] = await conn.query('SELECT * FROM meetings WHERE id = ?', [req.params.id]);
    conn.release();

    if (Array.isArray(meetings) && meetings.length === 0) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    const meeting = (meetings as any)[0];

    // Check permission
    if (req.user.id !== meeting.organizer_id && !['admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json(meeting);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch meeting' });
  }
});

// Update meeting
router.put('/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const conn = await pool.getConnection();
    const [meetings] = await conn.query('SELECT organizer_id FROM meetings WHERE id = ?', [req.params.id]);

    if (Array.isArray(meetings) && meetings.length === 0) {
      conn.release();
      return res.status(404).json({ error: 'Meeting not found' });
    }

    const meeting = (meetings as any)[0];

    // Check permission
    if (req.user.id !== meeting.organizer_id && !['admin', 'manager'].includes(req.user.role)) {
      conn.release();
      return res.status(403).json({ error: 'Access denied' });
    }

    const { title, description, client_name, client_email, client_phone, meeting_date, duration, duration_minutes, agenda, meeting_notes, outcome, follow_up_date, follow_up_time, status, location, meeting_link, clients, remark_type, remarks } = req.body;

    let updateQuery = 'UPDATE meetings SET ';
    const updateParams: any[] = [];
    const updateFields = [];

    if (title !== undefined) {
      updateFields.push('title = ?');
      updateParams.push(title);
    }
    if (description !== undefined) {
      updateFields.push('description = ?');
      updateParams.push(description);
    }
    if (client_name !== undefined) {
      updateFields.push('client_name = ?');
      updateParams.push(client_name);
    }
    if (client_email !== undefined) {
      updateFields.push('client_email = ?');
      updateParams.push(client_email);
    }
    if (client_phone !== undefined) {
      updateFields.push('client_phone = ?');
      updateParams.push(client_phone);
    }
    if (meeting_date !== undefined) {
      updateFields.push('meeting_date = ?');
      updateParams.push(meeting_date);
    }
    if (duration !== undefined) {
      updateFields.push('duration = ?');
      updateParams.push(duration);
    }
    if (duration_minutes !== undefined) {
      updateFields.push('duration_minutes = ?');
      updateParams.push(duration_minutes);
    }
    if (agenda !== undefined) {
      updateFields.push('agenda = ?');
      updateParams.push(agenda);
    }
    if (meeting_notes !== undefined) {
      updateFields.push('meeting_notes = ?');
      updateParams.push(meeting_notes);
    }
    if (outcome !== undefined) {
      updateFields.push('outcome = ?');
      updateParams.push(outcome);
    }
    if (follow_up_date !== undefined) {
      updateFields.push('follow_up_date = ?');
      updateParams.push(follow_up_date);
    }
    if (follow_up_time !== undefined) {
      updateFields.push('follow_up_time = ?');
      updateParams.push(follow_up_time);
    }
    if (status !== undefined) {
      updateFields.push('status = ?');
      updateParams.push(status);
    }
    if (location !== undefined) {
      updateFields.push('location = ?');
      updateParams.push(location);
    }
    if (meeting_link !== undefined) {
      updateFields.push('meeting_link = ?');
      updateParams.push(meeting_link);
    }
    if (clients !== undefined) {
      updateFields.push('clients = ?');
      updateParams.push(typeof clients === 'string' ? clients : JSON.stringify(clients));
    }
    if (remark_type !== undefined) {
      updateFields.push('remark_type = ?');
      updateParams.push(remark_type);
    }
    if (remarks !== undefined) {
      updateFields.push('remarks = ?');
      updateParams.push(remarks);
    }

    updateQuery += updateFields.join(', ') + ' WHERE id = ?';
    updateParams.push(req.params.id);

    await conn.query(updateQuery, updateParams);
    conn.release();

    res.json({ message: 'Meeting updated successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update meeting' });
  }
});

// Delete meeting
router.delete('/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const conn = await pool.getConnection();
    const [meetings] = await conn.query('SELECT organizer_id, created_at FROM meetings WHERE id = ?', [req.params.id]);

    if (Array.isArray(meetings) && meetings.length === 0) {
      conn.release();
      return res.status(404).json({ error: 'Meeting not found' });
    }

    const meeting = (meetings as any)[0];
    const isOwner = req.user.id === meeting.organizer_id;
    const isAdminOrManager = ['admin', 'manager'].includes(req.user.role);

    // Check permission
    if (!isOwner && !isAdminOrManager) {
      conn.release();
      return res.status(403).json({ error: 'Access denied' });
    }

    // Users can delete their own meetings only within 24 hours of creation.
    // Admin/manager can still manage records as before.
    if (isOwner && !isAdminOrManager) {
      const createdAtMs = new Date(meeting.created_at).getTime();
      const ageMs = Number.isNaN(createdAtMs) ? Number.MAX_SAFE_INTEGER : Date.now() - createdAtMs;
      const DELETE_WINDOW_MS = 24 * 60 * 60 * 1000;

      if (ageMs > DELETE_WINDOW_MS) {
        conn.release();
        return res.status(403).json({
          error: 'Meeting can only be deleted within 24 hours of creation',
        });
      }
    }

    await conn.query('DELETE FROM meetings WHERE id = ?', [req.params.id]);
    conn.release();

    res.json({ message: 'Meeting deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete meeting' });
  }
});

// Get meeting activity logs (follow-ups)
router.get('/:id/activity', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const conn = await pool.getConnection();
    const [activities] = await conn.query(
      `SELECT al.*, u.name as user_name 
       FROM activity_logs al 
       LEFT JOIN users u ON al.user_id = u.id 
       WHERE al.entity_type = 'meeting' AND al.entity_id = ? 
       ORDER BY al.created_at DESC`,
      [req.params.id]
    );
    conn.release();

    res.json(activities);
  } catch (err: any) {
    console.error('Fetch activity error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch activity' });
  }
});

// Add meeting activity log (follow-up)
router.post('/:id/activity', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const { description } = req.body;

    if (!description) {
      return res.status(400).json({ error: 'Description is required' });
    }

    const conn = await pool.getConnection();
    const [result] = await conn.query(
      'INSERT INTO activity_logs (user_id, activity_type, entity_type, entity_id, description) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'follow_up', 'meeting', req.params.id, description]
    );
    conn.release();

    res.status(201).json({
      id: (result as any).insertId,
      user_id: req.user.id,
      user_name: req.user.name,
      activity_type: 'follow_up',
      entity_type: 'meeting',
      entity_id: req.params.id,
      description,
      created_at: new Date(),
    });
  } catch (err: any) {
    console.error('Add activity error:', err);
    res.status(500).json({ error: err.message || 'Failed to add activity' });
  }
});

export default router;
