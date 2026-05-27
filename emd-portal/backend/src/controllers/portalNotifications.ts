import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { executeQuery } from '../config/database';

type Portal = 'emd' | 'epbg' | 'sepl' | 'insurance' | 'tasks' | 'products';

export async function getPortalNotifications(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.id;
    const { portal } = req.params as { portal: Portal };

    if (!['emd', 'epbg', 'sepl', 'insurance', 'tasks', 'products'].includes(portal)) {
      return res.status(400).json({ error: 'Invalid portal' });
    }

    let notifications: any[] = [];

    switch (portal) {
      case 'emd':
        notifications = await executeQuery(`
          SELECT 
            en.id,
            en.emd_id as item_id,
            'emd' as portal,
            en.title,
            en.message,
            en.notification_type,
            en.is_read,
            en.created_at,
            u.name as created_by_name
          FROM emd_notifications en
          JOIN emd e ON en.emd_id = e.id
          JOIN users u ON e.user_id = u.id
          WHERE en.user_id = ?
          ORDER BY en.created_at DESC
        `, [userId]);
        break;

      case 'epbg':
        notifications = await executeQuery(`
          SELECT 
            en.id,
            en.epbg_id as item_id,
            'epbg' as portal,
            en.title,
            en.message,
            en.notification_type,
            en.is_read,
            en.created_at,
            u.name as created_by_name
          FROM epbg_notifications en
          JOIN epbg e ON en.epbg_id = e.id
          JOIN users u ON e.user_id = u.id
          WHERE en.user_id = ?
          ORDER BY en.created_at DESC
        `, [userId]);
        break;

      case 'sepl':
        notifications = await executeQuery(`
          SELECT 
            sn.id,
            sn.opportunity_id as item_id,
            'sepl' as portal,
            sn.title,
            sn.message,
            sn.notification_type,
            sn.is_read,
            sn.created_at,
            u.name as created_by_name
          FROM sepl_notifications sn
          JOIN sepl_opportunities so ON sn.opportunity_id = so.id
          JOIN users u ON so.created_by_id = u.id
          WHERE sn.user_id = ?
          ORDER BY sn.created_at DESC
        `, [userId]);
        break;

      case 'insurance':
        notifications = await executeQuery(`
          SELECT 
            in_.id,
            COALESCE(in_.claim_id, in_.policy_id) as item_id,
            'insurance' as portal,
            in_.title,
            in_.message,
            in_.notification_type,
            in_.is_read,
            in_.created_at,
            'Insurance Portal' as created_by_name
          FROM insurance_notifications in_
          WHERE in_.user_id = ?
          ORDER BY in_.created_at DESC
        `, [userId]);
        break;

      case 'tasks':
        notifications = await executeQuery(`
          SELECT 
            tn.id,
            tn.task_id as item_id,
            'tasks' as portal,
            t.title as title,
            t.description as message,
            'task' as notification_type,
            tn.is_read,
            tn.created_at,
            u.name as created_by_name
          FROM task_notifications tn
          JOIN tasks t ON tn.task_id = t.id
          JOIN users u ON t.user_id = u.id
          WHERE tn.user_id = ? AND tn.portal = 'tasks'
          ORDER BY tn.created_at DESC
        `, [userId]);
        break;

      case 'products':
        notifications = await executeQuery(`
          SELECT 
            pn.id,
            pn.product_id as item_id,
            'products' as portal,
            p.name as title,
            CONCAT('Expires on ', p.expiry_date) as message,
            'expiry_reminder' as notification_type,
            pn.is_read,
            pn.created_at,
            u.name as created_by_name
          FROM product_notifications pn
          JOIN products p ON pn.product_id = p.id
          JOIN users u ON p.user_id = u.id
          WHERE pn.user_id = ? AND pn.portal = 'products'
          ORDER BY pn.created_at DESC
        `, [userId]);
        break;
    }

    res.json(notifications);
  } catch (error) {
    console.error('Error fetching portal notifications:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
}

export async function getPortalUnseenCount(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.id;
    const { portal } = req.params as { portal: Portal };

    if (!['emd', 'epbg', 'sepl', 'insurance', 'tasks', 'products'].includes(portal)) {
      return res.status(400).json({ error: 'Invalid portal' });
    }

    let count = 0;

    switch (portal) {
      case 'emd':
        const emdResult: any = await executeQuery(`
          SELECT COUNT(*) as count FROM emd_notifications 
          WHERE user_id = ? AND is_read = FALSE
        `, [userId]);
        count = emdResult[0]?.count || 0;
        break;

      case 'epbg':
        const epbgResult: any = await executeQuery(`
          SELECT COUNT(*) as count FROM epbg_notifications 
          WHERE user_id = ? AND is_read = FALSE
        `, [userId]);
        count = epbgResult[0]?.count || 0;
        break;

      case 'sepl':
        const seplResult: any = await executeQuery(`
          SELECT COUNT(*) as count FROM sepl_notifications 
          WHERE user_id = ? AND is_read = FALSE
        `, [userId]);
        count = seplResult[0]?.count || 0;
        break;

      case 'insurance':
        const insuranceResult: any = await executeQuery(`
          SELECT COUNT(*) as count FROM insurance_notifications 
          WHERE user_id = ? AND is_read = FALSE
        `, [userId]);
        count = insuranceResult[0]?.count || 0;
        break;

      case 'tasks':
        const tasksResult: any = await executeQuery(`
          SELECT COUNT(*) as count FROM task_notifications 
          WHERE user_id = ? AND is_read = FALSE AND portal = 'tasks'
        `, [userId]);
        count = tasksResult[0]?.count || 0;
        break;

      case 'products':
        const productsResult: any = await executeQuery(`
          SELECT COUNT(*) as count FROM product_notifications 
          WHERE user_id = ? AND is_read = FALSE AND portal = 'products'
        `, [userId]);
        count = productsResult[0]?.count || 0;
        break;
    }

    res.json({ unseen: count });
  } catch (error) {
    console.error('Error fetching unseen count:', error);
    res.status(500).json({ error: 'Failed to fetch unseen count' });
  }
}

export async function markPortalNotificationAsRead(req: AuthenticatedRequest, res: Response) {
  try {
    const { portal, id } = req.params as { portal: Portal; id: string };

    if (!['emd', 'epbg', 'sepl', 'insurance', 'tasks', 'products'].includes(portal)) {
      return res.status(400).json({ error: 'Invalid portal' });
    }

    const tables: { [key in Portal]: string } = {
      'emd': 'emd_notifications',
      'epbg': 'epbg_notifications',
      'sepl': 'sepl_notifications',
      'insurance': 'insurance_notifications',
      'tasks': 'task_notifications',
      'products': 'product_notifications',
    };

    await executeQuery(
      `UPDATE ${tables[portal]} SET is_read = TRUE WHERE id = ?`,
      [id]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
}

export async function markPortalAllAsRead(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.id;
    const { portal } = req.params as { portal: Portal };

    if (!['emd', 'epbg', 'sepl', 'insurance', 'tasks', 'products'].includes(portal)) {
      return res.status(400).json({ error: 'Invalid portal' });
    }

    const tables: { [key in Portal]: string } = {
      'emd': 'emd_notifications',
      'epbg': 'epbg_notifications',
      'sepl': 'sepl_notifications',
      'insurance': 'insurance_notifications',
      'tasks': 'task_notifications',
      'products': 'product_notifications',
    };

    await executeQuery(
      `UPDATE ${tables[portal]} SET is_read = TRUE WHERE user_id = ? AND is_read = FALSE`,
      [userId]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Error marking all as read:', error);
    res.status(500).json({ error: 'Failed to mark all as read' });
  }
}

export async function deletePortalNotification(req: AuthenticatedRequest, res: Response) {
  try {
    const { portal, id } = req.params as { portal: Portal; id: string };

    if (!['emd', 'epbg', 'sepl', 'insurance', 'tasks', 'products'].includes(portal)) {
      return res.status(400).json({ error: 'Invalid portal' });
    }

    const tables: { [key in Portal]: string } = {
      'emd': 'emd_notifications',
      'epbg': 'epbg_notifications',
      'sepl': 'sepl_notifications',
      'insurance': 'insurance_notifications',
      'tasks': 'task_notifications',
      'products': 'product_notifications',
    };

    await executeQuery(
      `DELETE FROM ${tables[portal]} WHERE id = ?`,
      [id]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ error: 'Failed to delete notification' });
  }
}
