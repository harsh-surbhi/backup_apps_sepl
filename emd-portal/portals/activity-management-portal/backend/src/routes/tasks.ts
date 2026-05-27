import { Router, Response } from 'express';
import pool from '../database';
import { AuthenticatedRequest, authMiddleware } from '../middleware/auth';

const router = Router();

function normalizeTaskRow(row: any) {
  const r: any = { ...row };
  const toISOUTC = (v: any) => {
    if (!v) return v;
    if (v instanceof Date) return v.toISOString();
    let s = v.toString();
    if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s)) s = s.replace(' ', 'T') + 'Z';
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return v;
    return d.toISOString();
  };

  if (r.created_at) {
    r.created_at = toISOUTC(r.created_at);
  }
  if (r.updated_at) {
    r.updated_at = toISOUTC(r.updated_at);
  }
  if (r.assigned_date) {
    const s = r.assigned_date instanceof Date ? r.assigned_date.toISOString().slice(0,10) : r.assigned_date.toString().trim();
    // If already YYYY-MM-DD, keep as-is
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      r.assigned_date = s;
    } else {
      // Try parsing directly
      let d = new Date(s);
      if (Number.isNaN(d.getTime())) {
        // Try appending current year (handles strings like 'Mon Feb 16')
        d = new Date(`${s} ${new Date().getFullYear()}`);
      }
      if (Number.isNaN(d.getTime())) {
        // Try to extract month/day like 'Mon Feb 16'
        const m = s.match(/[A-Za-z]{3}\s+([A-Za-z]{3})\s+(\d{1,2})/);
        if (m) {
          const monName = m[1];
          const day = parseInt(m[2], 10);
          const monIndex = new Date(Date.parse(`${monName} 1, 2000`)).getMonth() + 1;
          const year = new Date().getFullYear();
          const mm = String(monIndex).padStart(2, '0');
          const dd = String(day).padStart(2, '0');
          r.assigned_date = `${year}-${mm}-${dd}`;
        } else {
          // Fallback: take first 10 chars
          r.assigned_date = s.slice(0, 10);
        }
      } else {
        r.assigned_date = d.toISOString().slice(0, 10);
      }
    }
  }
  if (r.due_date) {
    const s2 = r.due_date instanceof Date ? r.due_date.toISOString().slice(0,10) : r.due_date.toString().trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s2)) {
      r.due_date = s2;
    } else {
      let d2 = new Date(s2);
      if (Number.isNaN(d2.getTime())) d2 = new Date(`${s2} ${new Date().getFullYear()}`);
      if (Number.isNaN(d2.getTime())) {
        const m2 = s2.match(/[A-Za-z]{3}\s+([A-Za-z]{3})\s+(\d{1,2})/);
        if (m2) {
          const monName = m2[1];
          const day = parseInt(m2[2], 10);
          const monIndex = new Date(Date.parse(`${monName} 1, 2000`)).getMonth() + 1;
          const year = new Date().getFullYear();
          const mm = String(monIndex).padStart(2, '0');
          const dd = String(day).padStart(2, '0');
          r.due_date = `${year}-${mm}-${dd}`;
        } else {
          r.due_date = s2.slice(0, 10);
        }
      } else {
        r.due_date = d2.toISOString().slice(0, 10);
      }
    }
  }
  return r;
}

function normalizeIncomingDate(v: any) {
  if (!v) return null;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = v.toString().trim();
  // If already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  // If ISO datetime or contains time, prefer the date portion to avoid TZ shifts
  if (s.indexOf('T') >= 0) return s.slice(0, 10);
  // Try parsing flexibly (handles 'Mon Feb 16' etc.)
  let d = new Date(s);
  if (Number.isNaN(d.getTime())) d = new Date(`${s} ${new Date().getFullYear()}`);
  if (Number.isNaN(d.getTime())) {
    const m = s.match(/[A-Za-z]{3}\s+([A-Za-z]{3})\s+(\d{1,2})/);
    if (m) {
      const monName = m[1];
      const day = parseInt(m[2], 10);
      const monIndex = new Date(Date.parse(`${monName} 1, 2000`)).getMonth() + 1;
      const year = new Date().getFullYear();
      const mm = String(monIndex).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      return `${year}-${mm}-${dd}`;
    }
    return s.slice(0, 10);
  }
  return d.toISOString().slice(0, 10);
}

// Create task
router.post('/', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const { title, description, status, priority, assigned_date, due_date, category, notes, duration, clients, remark_type, follow_up_date, follow_up_time, remarks } = req.body;

    if (!title || !assigned_date) {
      return res.status(400).json({ error: 'Title and assigned_date are required' });
    }

    const conn = await pool.getConnection();
    // Normalize incoming date fields to YYYY-MM-DD to avoid TZ shifts
    const normAssigned = normalizeIncomingDate(assigned_date);
    const normDue = normalizeIncomingDate(due_date);

    // Log original vs normalized for debugging
    // eslint-disable-next-line no-console
    console.log('Task create incoming assigned_date/due_date (original -> normalized):', { assigned_date, due_date, normAssigned, normDue });

    const [result] = await conn.query(
      'INSERT INTO tasks (user_id, title, description, status, priority, assigned_date, due_date, category, notes, duration, clients, remark_type, follow_up_date, follow_up_time, remarks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        req.user.id,
        title,
        description || null,
        status || 'planned',
        priority || 'medium',
        normAssigned,
        normDue || null,
        category || null,
        notes || null,
        duration || null,
        typeof clients === 'string' ? clients : (clients ? JSON.stringify(clients) : null),
        remark_type || null,
        follow_up_date || null,
        follow_up_time || null,
        remarks || null
      ]
    );
    const insertId = (result as any).insertId;

    // Log incoming and stored assigned_date for debugging
    // eslint-disable-next-line no-console
    console.log('Task create request body assigned_date/due_date:', { assigned_date, due_date });
    try {
      const [rowsAfter] = await conn.query('SELECT id, assigned_date, due_date, created_at FROM tasks WHERE id = ?', [insertId]);
      // eslint-disable-next-line no-console
      console.log('Task created - DB stored dates:', rowsAfter);
    } catch (afterErr) {
      console.error('Failed to fetch created task for logging:', afterErr);
    }

    // Create notifications for recipients
    try {
      // recipients can be passed as notify_user_ids (array or comma-separated)
      let recipientIds: number[] = [];
      if (req.body.notify_user_ids) {
        if (Array.isArray(req.body.notify_user_ids)) {
          recipientIds = req.body.notify_user_ids.map((v: any) => parseInt(v)).filter(Boolean);
        } else if (typeof req.body.notify_user_ids === 'string') {
          recipientIds = req.body.notify_user_ids.split(',').map((s: string) => parseInt(s.trim())).filter(Boolean);
        }
      }

      // If no explicit recipients, notify all active users (excluding actor)
      if (recipientIds.length === 0) {
        const [rows] = await conn.query('SELECT id FROM users WHERE is_active = 1');
        if (Array.isArray(rows)) {
          recipientIds = (rows as any[]).map(r => r.id).filter((id: number) => id !== req.user!.id);
        }
      }

      const message = `New task created by ${req.user.name || req.user.email}: ${title}`;
      const link = `/tasktracker/tasks/${insertId}`;

      for (const rid of recipientIds) {
        await conn.query(
          'INSERT INTO notifications (recipient_user_id, actor_user_id, portal, entity_type, entity_id, message, link, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())',
          [rid, req.user.id, 'tasktracker', 'task', insertId, message, link]
        );
      }
    } catch (notifErr) {
      console.error('Notification creation error (tasks):', notifErr);
    }

    conn.release();

    res.status(201).json({
      id: insertId,
      user_id: req.user.id,
      title,
      status: status || 'planned',
      priority: priority || 'medium',
      assigned_date,
    });
  } catch (err: any) {
    console.error('Task creation error:', err);
    res.status(500).json({ error: err.message || 'Failed to create task' });
  }
});

// Get today's tasks
router.get('/today', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const conn = await pool.getConnection();
    const today = new Date().toISOString().split('T')[0];

    const [tasks] = await conn.query(
      'SELECT * FROM tasks WHERE user_id = ? AND assigned_date = ? ORDER BY priority DESC, created_at DESC',
      [req.user.id, today]
    );
    conn.release();

    const out = Array.isArray(tasks) ? (tasks as any[]).map(normalizeTaskRow) : tasks;
    res.json(out);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

// Get all tasks for user
router.get('/user/:userId', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const userId = parseInt(req.params.userId);
    const { status, priority, start_date, end_date } = req.query;

    // Check permission: user can see own tasks or admin/manager can see all
    if (req.user.id !== userId && !['admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    let query = 'SELECT * FROM tasks WHERE user_id = ?';
    const params: any[] = [userId];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    if (priority) {
      query += ' AND priority = ?';
      params.push(priority);
    }

    if (start_date) {
      query += ' AND assigned_date >= ?';
      params.push(start_date);
    }

    if (end_date) {
      query += ' AND assigned_date <= ?';
      params.push(end_date);
    }

    query += ' ORDER BY assigned_date DESC, priority DESC';

    const conn = await pool.getConnection();
    const [tasks] = await conn.query(query, params);
    conn.release();

    const out = Array.isArray(tasks) ? (tasks as any[]).map(normalizeTaskRow) : tasks;
    res.json(out);
  } catch (err: any) {
    console.error('Fetch tasks error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch tasks' });
  }
});

// Get task by ID
router.get('/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const conn = await pool.getConnection();
    const [tasks] = await conn.query('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
    conn.release();

    if (Array.isArray(tasks) && tasks.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const task = normalizeTaskRow((tasks as any)[0]);

    // Check permission
    if (req.user.id !== task.user_id && !['admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json(task);
  } catch (err: any) {
    console.error('Fetch task error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch task' });
  }
});

// Update task
router.put('/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const conn = await pool.getConnection();
    const [tasks] = await conn.query('SELECT user_id FROM tasks WHERE id = ?', [req.params.id]);

    if (Array.isArray(tasks) && tasks.length === 0) {
      conn.release();
      return res.status(404).json({ error: 'Task not found' });
    }

    const task = (tasks as any)[0];

    // Check permission
    if (req.user.id !== task.user_id && !['admin', 'manager'].includes(req.user.role)) {
      conn.release();
      return res.status(403).json({ error: 'Access denied' });
    }

    const { title, description, status, priority, due_date, category, notes, duration, clients, remark_type, follow_up_date, follow_up_time, remarks } = req.body;

    let updateQuery = 'UPDATE tasks SET ';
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
    if (status !== undefined) {
      updateFields.push('status = ?');
      updateParams.push(status);
    }
    if (priority !== undefined) {
      updateFields.push('priority = ?');
      updateParams.push(priority);
    }
    if (due_date !== undefined) {
      updateFields.push('due_date = ?');
      updateParams.push(due_date);
    }
    if (category !== undefined) {
      updateFields.push('category = ?');
      updateParams.push(category);
    }
    if (notes !== undefined) {
      updateFields.push('notes = ?');
      updateParams.push(notes);
    }
    if (duration !== undefined) {
      updateFields.push('duration = ?');
      updateParams.push(duration);
    }
    if (clients !== undefined) {
      updateFields.push('clients = ?');
      updateParams.push(typeof clients === 'string' ? clients : JSON.stringify(clients));
    }
    if (remark_type !== undefined) {
      updateFields.push('remark_type = ?');
      updateParams.push(remark_type);
    }
    if (follow_up_date !== undefined) {
      updateFields.push('follow_up_date = ?');
      updateParams.push(follow_up_date);
    }
    if (follow_up_time !== undefined) {
      updateFields.push('follow_up_time = ?');
      updateParams.push(follow_up_time);
    }
    if (remarks !== undefined) {
      updateFields.push('remarks = ?');
      updateParams.push(remarks);
    }

    updateQuery += updateFields.join(', ') + ' WHERE id = ?';
    updateParams.push(req.params.id);

    await conn.query(updateQuery, updateParams);
    conn.release();

    res.json({ message: 'Task updated successfully' });
  } catch (err: any) {
    console.error('Update task error:', err);
    res.status(500).json({ error: err.message || 'Failed to update task' });
  }
});

// Delete task
router.delete('/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const conn = await pool.getConnection();
    const [tasks] = await conn.query('SELECT user_id, created_at FROM tasks WHERE id = ?', [req.params.id]);

    if (Array.isArray(tasks) && tasks.length === 0) {
      conn.release();
      return res.status(404).json({ error: 'Task not found' });
    }

    const task = (tasks as any)[0];
    const isOwner = req.user.id === task.user_id;
    const isAdminOrManager = ['admin', 'manager'].includes(req.user.role);

    // Check permission
    if (!isOwner && !isAdminOrManager) {
      conn.release();
      return res.status(403).json({ error: 'Access denied' });
    }

    // Users can delete their own tasks only within 24 hours of creation.
    // Admin/manager can still manage records as before.
    if (isOwner && !isAdminOrManager) {
      const createdAtMs = new Date(task.created_at).getTime();
      const ageMs = Number.isNaN(createdAtMs) ? Number.MAX_SAFE_INTEGER : Date.now() - createdAtMs;
      const DELETE_WINDOW_MS = 24 * 60 * 60 * 1000;

      if (ageMs > DELETE_WINDOW_MS) {
        conn.release();
        return res.status(403).json({
          error: 'Task can only be deleted within 24 hours of creation',
        });
      }
    }

    await conn.query('DELETE FROM tasks WHERE id = ?', [req.params.id]);
    conn.release();

    res.json({ message: 'Task deleted successfully' });
  } catch (err: any) {
    console.error('Delete task error:', err);
    res.status(500).json({ error: err.message || 'Failed to delete task' });
  }
});

// Get task activity logs (follow-ups)
router.get('/:id/activity', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const conn = await pool.getConnection();
    const [activities] = await conn.query(
      `SELECT al.*, u.name as user_name 
       FROM activity_logs al 
       LEFT JOIN users u ON al.user_id = u.id 
       WHERE al.entity_type = 'task' AND al.entity_id = ? 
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

// Add task activity log (follow-up)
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
      [req.user.id, 'follow_up', 'task', req.params.id, description]
    );
    conn.release();

    res.status(201).json({
      id: (result as any).insertId,
      user_id: req.user.id,
      user_name: req.user.name,
      activity_type: 'follow_up',
      entity_type: 'task',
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
