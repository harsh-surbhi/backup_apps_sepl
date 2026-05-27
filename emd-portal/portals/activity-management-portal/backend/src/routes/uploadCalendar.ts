import { Router, Response } from 'express';
import pool from '../database';
import { AuthenticatedRequest, authMiddleware } from '../middleware/auth';

const router = Router();
const ALLOWED_EMAIL = 'vikas@surbhi.net';
const HOLIDAY_TYPES = ['Public', 'School', 'Custom'] as const;
type HolidayType = typeof HOLIDAY_TYPES[number];

type HolidayMode = 'date' | 'month';

type HolidayRow = {
  id: number;
  mode: HolidayMode;
  holiday_name: string;
  holiday_type: HolidayType;
  holiday_date: string | null;
  month_year: string | null;
  start_date: string;
  end_date: string;
  created_by_email: string;
  created_at: string;
  updated_at: string;
};

function requireUploadCalendarAccess(req: AuthenticatedRequest, res: Response): boolean {
  const email = (req.user?.email || '').toLowerCase();
  if (email !== ALLOWED_EMAIL) {
    res.status(403).json({ error: 'Access denied' });
    return false;
  }
  return true;
}

async function ensureUploadCalendarTable(): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.query(`
      CREATE TABLE IF NOT EXISTS upload_calendar_holidays (
        id INT AUTO_INCREMENT PRIMARY KEY,
        mode ENUM('date', 'month') NOT NULL,
        holiday_name VARCHAR(255) NOT NULL,
        holiday_type ENUM('Public', 'School', 'Custom') NOT NULL,
        holiday_date DATE NULL,
        month_year CHAR(7) NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        created_by_email VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CHECK ((mode = 'date' AND holiday_date IS NOT NULL AND month_year IS NULL)
          OR (mode = 'month' AND holiday_date IS NULL AND month_year IS NOT NULL)),
        UNIQUE KEY uniq_date_holiday (mode, holiday_date, holiday_name),
        UNIQUE KEY uniq_month_holiday (mode, month_year, holiday_name),
        KEY idx_holiday_date (holiday_date),
        KEY idx_month_year (month_year),
        KEY idx_date_range (start_date, end_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
  } finally {
    conn.release();
  }
}

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function toMonthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

function getMonthDateRange(year: number, month: number): { startDate: string; endDate: string } {
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 0));
  const toIso = (d: Date) => d.toISOString().slice(0, 10);
  return { startDate: toIso(start), endDate: toIso(end) };
}

function toISODate(value: any): string {
  if (!value) return '';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const s = String(value);
  const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (m) return m[1];
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  return s.slice(0, 10);
}

function normalizeHolidayRow(row: any): HolidayRow {
  return {
    id: row.id,
    mode: row.mode,
    holiday_name: row.holiday_name,
    holiday_type: row.holiday_type,
    holiday_date: row.holiday_date ? toISODate(row.holiday_date) : null,
    month_year: row.month_year,
    start_date: toISODate(row.start_date),
    end_date: toISODate(row.end_date),
    created_by_email: row.created_by_email,
    created_at: new Date(row.created_at).toISOString(),
    updated_at: new Date(row.updated_at).toISOString(),
  };
}

function expandHolidayDates(row: HolidayRow, year: number, month: number): string[] {
  if (row.mode === 'date' && row.holiday_date) return [row.holiday_date];
  if (row.mode === 'month') {
    const monthKey = toMonthKey(year, month);
    if (row.month_year !== monthKey) return [];
    const { startDate, endDate } = getMonthDateRange(year, month);
    const dates: string[] = [];
    let current = new Date(`${startDate}T00:00:00Z`);
    const end = new Date(`${endDate}T00:00:00Z`);
    while (current <= end) {
      dates.push(current.toISOString().slice(0, 10));
      current.setUTCDate(current.getUTCDate() + 1);
    }
    return dates;
  }
  return [];
}

router.get('/holidays', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    if (!requireUploadCalendarAccess(req, res)) return;

    await ensureUploadCalendarTable();

    const month = Number(req.query.month);
    const year = Number(req.query.year);
    if (!month || !year || month < 1 || month > 12) {
      return res.status(400).json({ error: 'Valid month and year are required' });
    }

    const { startDate, endDate } = getMonthDateRange(year, month);
    const monthKey = toMonthKey(year, month);

    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        `SELECT *
         FROM upload_calendar_holidays
         WHERE (mode = 'date' AND holiday_date BETWEEN ? AND ?)
            OR (mode = 'month' AND month_year = ?)
         ORDER BY holiday_type ASC, holiday_name ASC`,
        [startDate, endDate, monthKey]
      );

      const holidays = (rows as any[]).map(normalizeHolidayRow);
      const events = holidays.flatMap((h) =>
        expandHolidayDates(h, year, month).map((date) => ({
          id: `${h.id}:${date}`,
          sourceId: h.id,
          mode: h.mode,
          date,
          holidayName: h.holiday_name,
          holidayType: h.holiday_type,
          color:
            h.holiday_type === 'Public'
              ? '#ef4444'
              : h.holiday_type === 'School'
              ? '#eab308'
              : '#3b82f6',
        }))
      );

      return res.json({ holidays, events });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Get upload calendar holidays failed:', err);
    return res.status(500).json({ error: 'Failed to fetch holidays' });
  }
});

router.post('/holidays', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    if (!requireUploadCalendarAccess(req, res)) return;

    await ensureUploadCalendarTable();

    const mode = req.body.mode as 'single' | 'multiple' | 'month' | 'monthly-sunday';
    const holidayName = (req.body.holidayName || '').toString().trim();
    const holidayType = req.body.holidayType as HolidayType;

    if (!holidayName) return res.status(400).json({ error: 'Holiday name is required' });
    if (!HOLIDAY_TYPES.includes(holidayType)) return res.status(400).json({ error: 'Invalid holiday type' });

    const conn = await pool.getConnection();
    try {
      if (mode === 'single' || mode === 'multiple') {
        const dates: string[] = Array.isArray(req.body.dates)
          ? req.body.dates.map((d: any) => String(d).slice(0, 10))
          : [];

        if (dates.length === 0) {
          return res.status(400).json({ error: 'At least one date is required' });
        }

        const uniqueDates = [...new Set(dates)].filter(isIsoDate);
        if (uniqueDates.length === 0) {
          return res.status(400).json({ error: 'Invalid date format' });
        }

        const values = uniqueDates.map((d) => [
          'date',
          holidayName,
          holidayType,
          d,
          null,
          d,
          d,
          req.user!.email,
        ]);

        await conn.query(
          `INSERT INTO upload_calendar_holidays
           (mode, holiday_name, holiday_type, holiday_date, month_year, start_date, end_date, created_by_email)
           VALUES ?
           ON DUPLICATE KEY UPDATE
             holiday_type = VALUES(holiday_type),
             updated_at = CURRENT_TIMESTAMP`,
          [values]
        );

        return res.json({ success: true, message: 'Holiday saved successfully' });
      }

      if (mode === 'month') {
        const year = Number(req.body.year);
        const month = Number(req.body.month);
        if (!year || !month || month < 1 || month > 12) {
          return res.status(400).json({ error: 'Valid month and year are required for full month mode' });
        }

        const monthKey = toMonthKey(year, month);
        const { startDate, endDate } = getMonthDateRange(year, month);

        await conn.query(
          `INSERT INTO upload_calendar_holidays
           (mode, holiday_name, holiday_type, holiday_date, month_year, start_date, end_date, created_by_email)
           VALUES (?, ?, ?, NULL, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             holiday_type = VALUES(holiday_type),
             updated_at = CURRENT_TIMESTAMP`,
          ['month', holidayName, holidayType, monthKey, startDate, endDate, req.user.email]
        );

        return res.json({ success: true, message: 'Month holiday saved successfully' });
      }

      if (mode === 'monthly-sunday') {
        const year = Number(req.body.year);
        const month = Number(req.body.month);
        if (!year || !month || month < 1 || month > 12) {
          return res.status(400).json({ error: 'Valid month and year are required for each month Sunday mode' });
        }

        const { startDate, endDate } = getMonthDateRange(year, month);
        const sundays: string[] = [];

        let cursor = new Date(`${startDate}T00:00:00Z`);
        const end = new Date(`${endDate}T00:00:00Z`);
        while (cursor <= end) {
          if (cursor.getUTCDay() === 0) {
            sundays.push(cursor.toISOString().slice(0, 10));
          }
          cursor.setUTCDate(cursor.getUTCDate() + 1);
        }

        if (sundays.length === 0) {
          return res.status(400).json({ error: 'No Sundays found for selected month' });
        }

        const values = sundays.map((d) => [
          'date',
          holidayName,
          holidayType,
          d,
          null,
          d,
          d,
          req.user!.email,
        ]);

        await conn.query(
          `INSERT INTO upload_calendar_holidays
           (mode, holiday_name, holiday_type, holiday_date, month_year, start_date, end_date, created_by_email)
           VALUES ?
           ON DUPLICATE KEY UPDATE
             holiday_type = VALUES(holiday_type),
             updated_at = CURRENT_TIMESTAMP`,
          [values]
        );

        return res.json({ success: true, message: 'Sunday holidays saved successfully' });
      }

      return res.status(400).json({ error: 'Invalid mode' });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Create upload calendar holiday failed:', err);
    return res.status(500).json({ error: 'Failed to save holiday' });
  }
});

router.put('/holidays/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    if (!requireUploadCalendarAccess(req, res)) return;

    await ensureUploadCalendarTable();

    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ error: 'Valid holiday id is required' });

    const holidayName = (req.body.holidayName || '').toString().trim();
    const holidayType = req.body.holidayType as HolidayType;
    if (!holidayName) return res.status(400).json({ error: 'Holiday name is required' });
    if (!HOLIDAY_TYPES.includes(holidayType)) return res.status(400).json({ error: 'Invalid holiday type' });

    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query('SELECT * FROM upload_calendar_holidays WHERE id = ? LIMIT 1', [id]);
      const existing = Array.isArray(rows) && rows.length > 0 ? (rows as any[])[0] : null;
      if (!existing) return res.status(404).json({ error: 'Holiday not found' });

      if (existing.mode === 'date') {
        const holidayDate = (req.body.holidayDate || toISODate(existing.holiday_date) || '').toString().slice(0, 10);
        if (!isIsoDate(holidayDate)) return res.status(400).json({ error: 'Valid holiday date is required' });

        await conn.query(
          `UPDATE upload_calendar_holidays
           SET holiday_name = ?, holiday_type = ?, holiday_date = ?, start_date = ?, end_date = ?
           WHERE id = ?`,
          [holidayName, holidayType, holidayDate, holidayDate, holidayDate, id]
        );
      } else {
        const year = Number(req.body.year);
        const month = Number(req.body.month);

        let monthKey = existing.month_year;
        let startDate = toISODate(existing.start_date);
        let endDate = toISODate(existing.end_date);

        if (year && month && month >= 1 && month <= 12) {
          monthKey = toMonthKey(year, month);
          const range = getMonthDateRange(year, month);
          startDate = range.startDate;
          endDate = range.endDate;
        }

        await conn.query(
          `UPDATE upload_calendar_holidays
           SET holiday_name = ?, holiday_type = ?, month_year = ?, start_date = ?, end_date = ?
           WHERE id = ?`,
          [holidayName, holidayType, monthKey, startDate, endDate, id]
        );
      }

      return res.json({ success: true, message: 'Holiday updated successfully' });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Update upload calendar holiday failed:', err);
    return res.status(500).json({ error: 'Failed to update holiday' });
  }
});

router.delete('/holidays/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    if (!requireUploadCalendarAccess(req, res)) return;

    await ensureUploadCalendarTable();

    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ error: 'Valid holiday id is required' });

    const conn = await pool.getConnection();
    try {
      const [result] = await conn.query('DELETE FROM upload_calendar_holidays WHERE id = ?', [id]);
      const affectedRows = (result as any)?.affectedRows || 0;
      if (affectedRows === 0) {
        return res.status(404).json({ error: 'Holiday not found' });
      }
      return res.json({ success: true, message: 'Holiday deleted successfully' });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Delete upload calendar holiday failed:', err);
    return res.status(500).json({ error: 'Failed to delete holiday' });
  }
});

export default router;
