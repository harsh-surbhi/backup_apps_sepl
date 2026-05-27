import { Router, Response } from 'express';
import pool from '../database';
import { AuthenticatedRequest, authMiddleware, roleMiddleware } from '../middleware/auth';

const router = Router();

// Get dashboard summary for current user
router.get('/dashboard', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const conn = await pool.getConnection();
    const today = new Date().toISOString().split('T')[0];
    const userId = req.user.id;

    // Today's tasks
    const [todayTasks] = await conn.query(
      'SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND assigned_date = ?',
      [userId, today]
    );

    // Completed today
    const [completedToday] = await conn.query(
      'SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND assigned_date = ? AND status = ?',
      [userId, today, 'completed']
    );

    // Pending tasks
    const [pendingTasks] = await conn.query(
      'SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status IN (?, ?)',
      [userId, 'planned', 'pending']
    );

    // Upcoming meetings
    const now = new Date();
    const [upcomingMeetings] = await conn.query(
      'SELECT COUNT(*) as count FROM meetings WHERE organizer_id = ? AND meeting_date > ? AND status IN (?, ?)',
      [userId, now, 'scheduled', 'rescheduled']
    );

    // Pending follow-ups
    const [pendingFollowups] = await conn.query(
      'SELECT COUNT(*) as count FROM meetings WHERE organizer_id = ? AND follow_up_date IS NOT NULL AND follow_up_date <= ? AND status != ?',
      [userId, today, 'cancelled']
    );

    // Recent tasks
    const [recentTasks] = await conn.query(
      'SELECT id, title, status, priority, due_date FROM tasks WHERE user_id = ? ORDER BY created_at DESC LIMIT 5',
      [userId]
    );

    // Recent meetings
    const [recentMeetings] = await conn.query(
      'SELECT id, client_name, meeting_date, status FROM meetings WHERE organizer_id = ? ORDER BY created_at DESC LIMIT 5',
      [userId]
    );

    conn.release();

    res.json({
      todayTasksCount: (todayTasks as any)[0].count,
      completedTodayCount: (completedToday as any)[0].count,
      pendingTasksCount: (pendingTasks as any)[0].count,
      upcomingMeetingsCount: (upcomingMeetings as any)[0].count,
      pendingFollowupsCount: (pendingFollowups as any)[0].count,
      recentTasks,
      recentMeetings,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch dashboard' });
  }
});

// Get activity report for date range
router.get('/activity-report', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const { start_date, end_date, user_id } = req.query;
    const reportUserId = user_id ? parseInt(user_id as string) : req.user.id;

    // Check permission
    if (req.user.id !== reportUserId && !['admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const conn = await pool.getConnection();

    // Tasks summary
    let taskQuery = 'SELECT status, COUNT(*) as count FROM tasks WHERE user_id = ?';
    const taskParams: any[] = [reportUserId];

    if (start_date) {
      taskQuery += ' AND assigned_date >= ?';
      taskParams.push(start_date);
    }
    if (end_date) {
      taskQuery += ' AND assigned_date <= ?';
      taskParams.push(end_date);
    }

    taskQuery += ' GROUP BY status';

    const [taskStats] = await conn.query(taskQuery, taskParams);

    // Meetings summary
    let meetingQuery = 'SELECT status, COUNT(*) as count FROM meetings WHERE organizer_id = ?';
    const meetingParams: any[] = [reportUserId];

    if (start_date) {
      meetingQuery += ' AND DATE(meeting_date) >= ?';
      meetingParams.push(start_date);
    }
    if (end_date) {
      meetingQuery += ' AND DATE(meeting_date) <= ?';
      meetingParams.push(end_date);
    }

    meetingQuery += ' GROUP BY status';

    const [meetingStats] = await conn.query(meetingQuery, meetingParams);

    // Weekly breakdown
    let weeklyQuery = 'SELECT WEEK(assigned_date) as week, status, COUNT(*) as count FROM tasks WHERE user_id = ?';
    const weeklyParams: any[] = [reportUserId];

    if (start_date) {
      weeklyQuery += ' AND assigned_date >= ?';
      weeklyParams.push(start_date);
    }
    if (end_date) {
      weeklyQuery += ' AND assigned_date <= ?';
      weeklyParams.push(end_date);
    }

    weeklyQuery += ' GROUP BY week, status';

    const [weeklyStats] = await conn.query(weeklyQuery, weeklyParams);

    conn.release();

    res.json({
      taskStats,
      meetingStats,
      weeklyStats,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

// Get team report (admin/manager only)
router.get('/team-report', authMiddleware, roleMiddleware(['admin', 'manager']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { start_date, end_date } = req.query;

    const conn = await pool.getConnection();

    let query = `
      SELECT 
        u.id,
        u.name,
        u.email,
        COUNT(DISTINCT t.id) as total_tasks,
        SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) as completed_tasks,
        COUNT(DISTINCT m.id) as total_meetings,
        SUM(CASE WHEN m.status = 'completed' THEN 1 ELSE 0 END) as completed_meetings
      FROM users u
      LEFT JOIN tasks t ON u.id = t.user_id
      LEFT JOIN meetings m ON u.id = m.organizer_id
      WHERE u.is_active = TRUE AND u.role = 'sales_executive'
    `;

    const params: any[] = [];

    if (start_date) {
      query += ' AND DATE(t.assigned_date) >= ? AND DATE(m.meeting_date) >= ?';
      params.push(start_date, start_date);
    }

    if (end_date) {
      query += ' AND DATE(t.assigned_date) <= ? AND DATE(m.meeting_date) <= ?';
      params.push(end_date, end_date);
    }

    query += ' GROUP BY u.id ORDER BY u.name';

    const [teamStats] = await conn.query(query, params);
    conn.release();

    res.json(teamStats);
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate team report' });
  }
});

export default router;
