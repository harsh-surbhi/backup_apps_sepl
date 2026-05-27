import { Router, Response } from 'express';
import pool from '../database';
import { AuthenticatedRequest, authMiddleware } from '../middleware/auth';

const router = Router();

// Create notification (optional helper endpoint)
router.post('/', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const { recipient_user_id, entity_type, entity_id, message, link } = req.body;
    if (!recipient_user_id || !message) return res.status(400).json({ error: 'Missing fields' });

    const conn = await pool.getConnection();
    const [result] = await conn.query(
      'INSERT INTO notifications (recipient_user_id, actor_user_id, portal, entity_type, entity_id, message, link) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [recipient_user_id, req.user.id, 'tasktracker', entity_type || null, entity_id || null, message, link || null]
    );
    conn.release();

    res.status(201).json({ id: (result as any).insertId });
  } catch (err: any) {
    console.error('Create notification error:', err);
    res.status(500).json({ error: err.message || 'Failed to create notification' });
  }
});

// Get notifications for a user
router.get('/user/:userId', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const userId = parseInt(req.params.userId);

    // Users can only fetch their own notifications unless admin/manager
    if (req.user.id !== userId && !['admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const conn = await pool.getConnection();
    const [rows] = await conn.query(
      `SELECT n.*, u.name as actor_name, u.email as actor_email
       FROM notifications n
       LEFT JOIN users u ON n.actor_user_id = u.id
       WHERE n.recipient_user_id = ?
       ORDER BY n.created_at DESC`,
      [userId]
    );
    conn.release();

    // Normalize created_at to ISO UTC strings so frontend interprets dates correctly
    const out = Array.isArray(rows)
      ? (rows as any[]).map((r) => ({
          ...r,
          created_at: r.created_at ? new Date(r.created_at + 'Z').toISOString() : null,
        }))
      : rows;

    res.json(out);
  } catch (err: any) {
    console.error('Fetch notifications error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch notifications' });
  }
});

// Get unread count for a user
router.get('/unread-count/:userId', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const userId = parseInt(req.params.userId);

    if (req.user.id !== userId && !['admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const conn = await pool.getConnection();
    const [rows] = await conn.query('SELECT COUNT(*) as cnt FROM notifications WHERE recipient_user_id = ? AND read_at IS NULL', [userId]);
    conn.release();

    const cnt = Array.isArray(rows) && rows.length > 0 ? (rows as any)[0].cnt : 0;
    res.json({ unread: cnt });
  } catch (err: any) {
    console.error('Unread count error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch unread count' });
  }
});

// Mark a notification as read
router.put('/:id/mark-read', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const id = parseInt(req.params.id);

    const conn = await pool.getConnection();
    const [rows] = await conn.query('SELECT recipient_user_id FROM notifications WHERE id = ?', [id]);
    if (Array.isArray(rows) && rows.length === 0) {
      conn.release();
      return res.status(404).json({ error: 'Notification not found' });
    }
    const notif = (rows as any)[0];

    if (req.user.id !== notif.recipient_user_id && !['admin', 'manager'].includes(req.user.role)) {
      conn.release();
      return res.status(403).json({ error: 'Access denied' });
    }

    await conn.query('UPDATE notifications SET read_at = NOW() WHERE id = ?', [id]);
    conn.release();

    res.json({ message: 'Marked as read' });
  } catch (err: any) {
    console.error('Mark read error:', err);
    res.status(500).json({ error: err.message || 'Failed to mark read' });
  }
});

export default router;
