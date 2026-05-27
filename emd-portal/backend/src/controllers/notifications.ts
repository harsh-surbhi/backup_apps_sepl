import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { executeQuery } from '../config/database';

export async function getNotifications(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.id;
    const email = req.user!.email;

    // Get unread task notifications
    const taskNotifications: any[] = await executeQuery(`
      SELECT 
        tn.id,
        tn.task_id as item_id,
        'task' as type,
        t.title as item_title,
        t.description,
        t.due_at,
        t.status,
        tn.is_read,
        tn.created_at,
        u.name as created_by_name,
        u.email as created_by_email
      FROM task_notifications tn
      JOIN tasks t ON tn.task_id = t.id
      JOIN users u ON t.user_id = u.id
      WHERE (t.user_id = ? OR t.id IN (
        SELECT task_id FROM task_notification_emails WHERE email = ?
      ))
      ORDER BY tn.created_at DESC
    `, [userId, email]);

    // Get unread product notifications
    const productNotifications: any[] = await executeQuery(`
      SELECT 
        pn.id,
        pn.product_id as item_id,
        'product' as type,
        p.name as item_title,
        p.vendor,
        p.expiry_date,
        p.purchase_date,
        pn.is_read,
        pn.created_at,
        u.name as created_by_name,
        u.email as created_by_email
      FROM product_notifications pn
      JOIN products p ON pn.product_id = p.id
      JOIN users u ON p.user_id = u.id
      WHERE (p.user_id = ? OR p.id IN (
        SELECT product_id FROM notification_emails WHERE email = ?
      ))
      ORDER BY pn.created_at DESC
    `, [userId, email]);

    // Combine and sort by date
    const allNotifications = [...taskNotifications, ...productNotifications]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    res.json(allNotifications);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
}

export async function getUnseenCount(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.id;
    const email = req.user!.email;

    // Count unread task notifications
    const taskCount: any[] = await executeQuery(`
      SELECT COUNT(*) as count
      FROM task_notifications tn
      JOIN tasks t ON tn.task_id = t.id
      WHERE tn.is_read = FALSE 
      AND (t.user_id = ? OR t.id IN (
        SELECT task_id FROM task_notification_emails WHERE email = ?
      ))
    `, [userId, email]);

    // Count unread product notifications
    const productCount: any[] = await executeQuery(`
      SELECT COUNT(*) as count
      FROM product_notifications pn
      JOIN products p ON pn.product_id = p.id
      WHERE pn.is_read = FALSE 
      AND (p.user_id = ? OR p.id IN (
        SELECT product_id FROM notification_emails WHERE email = ?
      ))
    `, [userId, email]);

    const total = (taskCount[0]?.count || 0) + (productCount[0]?.count || 0);
    res.json({ unseen: total });
  } catch (error) {
    console.error('Error fetching unseen count:', error);
    res.status(500).json({ error: 'Failed to fetch unseen count' });
  }
}

export async function markNotificationAsRead(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;
    const { type } = req.query;

    if (!type || !['task', 'product'].includes(type as string)) {
      return res.status(400).json({ error: 'Invalid notification type' });
    }

    const table = type === 'task' ? 'task_notifications' : 'product_notifications';

    await executeQuery(
      `UPDATE ${table} SET is_read = TRUE WHERE id = ?`,
      [id]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
}

export async function markAllAsRead(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.id;
    const email = req.user!.email;

    // Mark all unread task notifications as read
    await executeQuery(`
      UPDATE task_notifications tn
      SET is_read = TRUE
      WHERE is_read = FALSE 
      AND tn.task_id IN (
        SELECT t.id FROM tasks t
        WHERE t.user_id = ? OR t.id IN (
          SELECT task_id FROM task_notification_emails WHERE email = ?
        )
      )
    `, [userId, email]);

    // Mark all unread product notifications as read
    await executeQuery(`
      UPDATE product_notifications pn
      SET is_read = TRUE
      WHERE is_read = FALSE 
      AND pn.product_id IN (
        SELECT p.id FROM products p
        WHERE p.user_id = ? OR p.id IN (
          SELECT product_id FROM notification_emails WHERE email = ?
        )
      )
    `, [userId, email]);

    res.json({ success: true });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ error: 'Failed to mark all notifications as read' });
  }
}

export async function deleteNotification(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;
    const { type } = req.query;

    if (!type || !['task', 'product'].includes(type as string)) {
      return res.status(400).json({ error: 'Invalid notification type' });
    }

    const table = type === 'task' ? 'task_notifications' : 'product_notifications';

    await executeQuery(
      `DELETE FROM ${table} WHERE id = ?`,
      [id]
    );

    res.json({ success: true, message: 'Notification deleted successfully' });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ error: 'Failed to delete notification' });
  }
}
