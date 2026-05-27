import express, { Response } from 'express';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth';
import pool from '../database';

const router = express.Router();

// Save or update productivity rating
router.post('/', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    let { user_id, rating_date, rating, notes } = req.body;

    console.log('Rating save request:', { user_id, rating_date, rating, user_id_type: typeof user_id });

    // Normalize incoming rating_date to YYYY-MM-DD to avoid TZ/day-shift issues
    let normalizedDate = rating_date;
    if (typeof rating_date === 'string') {
      const m = rating_date.match(/^\d{4}-\d{2}-\d{2}$/);
      if (m) {
        normalizedDate = rating_date;
      } else {
        const parsed = new Date(rating_date);
        if (!Number.isNaN(parsed.getTime())) {
          normalizedDate = parsed.toISOString().slice(0, 10);
        } else {
          // fallback: try stripping time portion
          const tIdx = rating_date.indexOf('T');
          if (tIdx > 0) normalizedDate = rating_date.slice(0, tIdx);
        }
      }
    }
    // eslint-disable-next-line no-console
    console.log('Rating date normalized:', { original: rating_date, normalized: normalizedDate });
    rating_date = normalizedDate;

    if (!user_id || !rating_date || !rating) {
      return res.status(400).json({ error: 'user_id, rating_date, and rating are required' });
    }

    if (rating < 1 || rating > 10) {
      return res.status(400).json({ error: 'Rating must be between 1 and 10' });
    }

    const conn = await pool.getConnection();
    
    // Convert email to user ID if necessary
    if (typeof user_id === 'string' && user_id.includes('@')) {
      console.log('Converting email to user ID:', user_id);
      const [rows] = await conn.query('SELECT id FROM users WHERE email = ? LIMIT 1', [user_id]);
      const found = Array.isArray(rows) && rows.length > 0 ? (rows[0] as any).id : null;
      console.log('Found user ID:', found);
      if (!found) {
        conn.release();
        return res.status(404).json({ error: `User not found for email: ${user_id}` });
      }
      user_id = Number(found);
    } else {
      user_id = Number(user_id);
    }
    
    console.log('Final user_id to save:', user_id);
    
    // Insert or update rating
    await conn.query(
      `INSERT INTO productivity_ratings (user_id, rated_by_id, rating_date, rating, notes)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
       rating = VALUES(rating),
       notes = VALUES(notes),
       rated_by_id = VALUES(rated_by_id),
       updated_at = CURRENT_TIMESTAMP`,
      [user_id, req.user.id, rating_date, rating, notes || null]
    );
    
    conn.release();

    res.json({ message: 'Rating saved successfully' });
  } catch (err: any) {
    console.error('Save rating error:', err);
    res.status(500).json({ error: err.message || 'Failed to save rating' });
  }
});

// Get ratings for a specific user
router.get('/user/:userId', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    let userId: number;
    const userIdParam = req.params.userId;
    const { start_date, end_date } = req.query;

    const conn = await pool.getConnection();
    
    // Convert email to user ID if necessary
    if (userIdParam.includes('@')) {
      const [rows] = await conn.query('SELECT id FROM users WHERE email = ? LIMIT 1', [userIdParam]);
      const found = Array.isArray(rows) && rows.length > 0 ? (rows[0] as any).id : null;
      if (!found) {
        conn.release();
        return res.status(404).json({ error: 'User not found' });
      }
      userId = Number(found);
    } else {
      userId = parseInt(userIdParam);
    }
    
    let query = `
      SELECT
        pr.*,
        ru.email AS rated_by_email,
        ru.name AS rated_by_name
      FROM productivity_ratings pr
      LEFT JOIN users ru ON ru.id = pr.rated_by_id
      WHERE pr.user_id = ?`;
    const params: any[] = [userId];

    if (start_date) {
      query += ' AND pr.rating_date >= ?';
      params.push(start_date);
    }

    if (end_date) {
      query += ' AND pr.rating_date <= ?';
      params.push(end_date);
    }

    query += ' ORDER BY pr.rating_date DESC';

    const [ratings] = await conn.query(query, params);
    conn.release();

    // Normalize rating_date to YYYY-MM-DD to avoid timezone shifts when driver returns Date objects
    const normalized = (ratings as any[]).map(r => {
      const out = { ...r };
      if (out.rating_date instanceof Date) {
        out.rating_date = out.rating_date.toISOString().slice(0,10);
      } else if (typeof out.rating_date === 'string') {
        out.rating_date = out.rating_date.slice(0,10);
      }
      return out;
    });

    res.json(normalized);
  } catch (err: any) {
    console.error('Get ratings error:', err);
    res.status(500).json({ error: err.message || 'Failed to get ratings' });
  }
});

// Get rating for a specific date
router.get('/user/:userId/date/:date', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const userId = parseInt(req.params.userId);
    const { date } = req.params;

    const conn = await pool.getConnection();
    const [ratings] = await conn.query(
      'SELECT * FROM productivity_ratings WHERE user_id = ? AND rating_date = ?',
      [userId, date]
    );
    conn.release();

    if (Array.isArray(ratings) && ratings.length > 0) {
      res.json(ratings[0]);
    } else {
      res.json(null);
    }
  } catch (err: any) {
    console.error('Get rating error:', err);
    res.status(500).json({ error: err.message || 'Failed to get rating' });
  }
});

// Delete a rating
router.delete('/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const conn = await pool.getConnection();
    await conn.query('DELETE FROM productivity_ratings WHERE id = ?', [req.params.id]);
    conn.release();

    res.json({ message: 'Rating deleted successfully' });
  } catch (err: any) {
    console.error('Delete rating error:', err);
    res.status(500).json({ error: err.message || 'Failed to delete rating' });
  }
});

export default router;
