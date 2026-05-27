import { Router, Response } from 'express';
import pool from '../database';
import { AuthenticatedRequest, authMiddleware } from '../middleware/auth';

const router = Router();

const ensureLeaveTypeColumn = async () => {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query(
      `SELECT 1
       FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'leave_dates'
         AND COLUMN_NAME = 'leave_type'
       LIMIT 1`
    );

    const hasColumn = Array.isArray(rows) && rows.length > 0;
    if (!hasColumn) {
      await conn.query(
        `ALTER TABLE leave_dates
         ADD COLUMN leave_type VARCHAR(20) NOT NULL DEFAULT 'full_day'`
      );
    }
  } finally {
    conn.release();
  }
};

const ensureLeaveTable = async () => {
  const conn = await pool.getConnection();
  try {
    await conn.query(
      `CREATE TABLE IF NOT EXISTS leave_dates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        leave_date DATE NOT NULL,
        leave_type VARCHAR(20) NOT NULL DEFAULT 'full_day',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_user_date (user_id, leave_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
    );
  } finally {
    conn.release();
  }

  // Migration for pre-existing tables where leave_type column is missing
  await ensureLeaveTypeColumn();
};

void ensureLeaveTable();

// Get leaves for user
router.get('/user/:userId', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const userId = parseInt(req.params.userId, 10);
    const { start_date, end_date } = req.query;

    if (req.user.id !== userId && !['admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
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
  } catch (err: any) {
    console.error('Fetch leave dates error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch leave dates' });
  }
});

// Mark leave for current user
router.post('/', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const { leave_date, leave_type = 'full_day' } = req.body;
    if (!leave_date) {
      return res.status(400).json({ error: 'leave_date is required' });
    }
    const userId = req.user.id;
    const validTypes = ['full_day', 'half_day'];
    const normalizedType = validTypes.includes(leave_type) ? leave_type : 'full_day';

    const runUpsert = async () => {
      const conn = await pool.getConnection();
      try {
        await conn.query(
          `INSERT INTO leave_dates (user_id, leave_date, leave_type)
           VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE leave_type = VALUES(leave_type)`,
          [userId, leave_date, normalizedType]
        );
      } finally {
        conn.release();
      }
    };

    try {
      await runUpsert();
    } catch (innerErr: any) {
      if (String(innerErr?.message || '').includes("Unknown column 'leave_type'")) {
        await ensureLeaveTypeColumn();
        await runUpsert();
      } else {
        throw innerErr;
      }
    }

    res.status(201).json({ message: 'Leave marked', leave_date, leave_type: normalizedType });
  } catch (err: any) {
    console.error('Mark leave error:', err);
    res.status(500).json({ error: err.message || 'Failed to mark leave' });
  }
});

// Unmark leave for current user
router.delete('/', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const { leave_date } = req.body;
    if (!leave_date) {
      return res.status(400).json({ error: 'leave_date is required' });
    }

    const conn = await pool.getConnection();
    await conn.query('DELETE FROM leave_dates WHERE user_id = ? AND leave_date = ?', [req.user.id, leave_date]);
    conn.release();

    res.json({ message: 'Leave unmarked', leave_date });
  } catch (err: any) {
    console.error('Unmark leave error:', err);
    res.status(500).json({ error: err.message || 'Failed to unmark leave' });
  }
});

export default router;
