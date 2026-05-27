import { Router, Response } from 'express';
import pool from '../database';
import { AuthenticatedRequest, authMiddleware } from '../middleware/auth';

const router = Router();

function normalizeRowDates(r: any) {
  const out: any = { ...r };
  const norm = (v: any) => {
    if (!v) return v;
    if (v instanceof Date) return v.toISOString();
    const s = v.toString();
    // If already YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
    // Try appending year
    const d2 = new Date(s + ' ' + new Date().getFullYear());
    if (!Number.isNaN(d2.getTime())) return d2.toISOString().slice(0, 10);
    return s.slice(0, 10);
  };

  if (out.assigned_date) out.assigned_date = norm(out.assigned_date);
  if (out.due_date) out.due_date = norm(out.due_date);
  if (out.created_at) {
    const c = new Date(out.created_at);
    if (!Number.isNaN(c.getTime())) out.created_at = c.toISOString();
  }
  if (out.updated_at) {
    const u = new Date(out.updated_at);
    if (!Number.isNaN(u.getTime())) out.updated_at = u.toISOString();
  }
  return out;
}

// Get tasks for any user (admin access)
router.get('/tasks/user/:userId', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const emailParam = typeof req.query.email === 'string' ? req.query.email : undefined;
    let userId = parseInt(req.params.userId);
    const { status, priority, start_date, end_date } = req.query;

    if (emailParam) {
      const conn = await pool.getConnection();
      const [rows] = await conn.query('SELECT id FROM users WHERE email = ? LIMIT 1', [emailParam]);
      conn.release();
      const found = Array.isArray(rows) && rows.length > 0 ? (rows[0] as any).id : null;
      if (found) {
        userId = Number(found);
      } else if (!userId || Number.isNaN(userId)) {
        return res.status(404).json({ error: 'User not found' });
      }
    }

    if (!userId || Number.isNaN(userId)) {
      return res.status(400).json({ error: 'Invalid user id' });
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

    const out = Array.isArray(tasks) ? (tasks as any[]).map(normalizeRowDates) : tasks;
    res.json(out);
  } catch (err) {
    console.error('Admin get user tasks error:', err);
    res.status(500).json({ error: 'Failed to fetch user tasks' });
  }
});

// Get meetings for any user (admin access)
router.get('/meetings/user/:userId', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const emailParam = typeof req.query.email === 'string' ? req.query.email : undefined;
    let userId = parseInt(req.params.userId);
    const { status, start_date, end_date } = req.query;

    if (emailParam) {
      const conn = await pool.getConnection();
      const [rows] = await conn.query('SELECT id FROM users WHERE email = ? LIMIT 1', [emailParam]);
      conn.release();
      const found = Array.isArray(rows) && rows.length > 0 ? (rows[0] as any).id : null;
      if (found) {
        userId = Number(found);
      } else if (!userId || Number.isNaN(userId)) {
        return res.status(404).json({ error: 'User not found' });
      }
    }

    if (!userId || Number.isNaN(userId)) {
      return res.status(400).json({ error: 'Invalid user id' });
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
    console.error('Admin get user meetings error:', err);
    res.status(500).json({ error: 'Failed to fetch user meetings' });
  }
});

// Get leave dates for any user (admin access)
router.get('/leaves/user/:userId', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const emailParam = typeof req.query.email === 'string' ? req.query.email : undefined;
    let userId = parseInt(req.params.userId);
    const { start_date, end_date } = req.query;

    if (emailParam) {
      const conn = await pool.getConnection();
      const [rows] = await conn.query('SELECT id FROM users WHERE email = ? LIMIT 1', [emailParam]);
      conn.release();
      const found = Array.isArray(rows) && rows.length > 0 ? (rows[0] as any).id : null;
      if (found) {
        userId = Number(found);
      } else if (!userId || Number.isNaN(userId)) {
        return res.status(404).json({ error: 'User not found' });
      }
    }

    if (!userId || Number.isNaN(userId)) {
      return res.status(400).json({ error: 'Invalid user id' });
    }

    let query = 'SELECT * FROM leave_dates WHERE user_id = ?';
    const params: any[] = [userId];

    if (start_date) {
      query += ' AND leave_date >= ?';
      params.push(start_date);
    }

    if (end_date) {
      query += ' AND leave_date <= ?';
      params.push(end_date);
    }

    query += ' ORDER BY leave_date DESC';

    const conn = await pool.getConnection();
    const [rows] = await conn.query(query, params);
    conn.release();

    res.json(rows);
  } catch (err) {
    console.error('Admin get user leaves error:', err);
    res.status(500).json({ error: 'Failed to fetch user leaves' });
  }
});

export default router;
