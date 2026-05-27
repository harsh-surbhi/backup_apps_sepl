import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import {
  getPortalNotifications,
  getPortalUnseenCount,
  markPortalNotificationAsRead,
  markPortalAllAsRead,
  deletePortalNotification,
} from '../controllers/portalNotifications';

const router = Router();

router.use(authMiddleware);

// More specific routes must come before generic :portal route
// POST /:portal/read-all - Mark all notifications as read for a portal (must come before /:portal/:id)
router.post('/:portal/read-all', markPortalAllAsRead);

// GET /:portal/unseen - Get unseen count for a specific portal (must come before /:portal/:id)
router.get('/:portal/unseen', getPortalUnseenCount);

// POST /:portal/:id/read - Mark notification as read
router.post('/:portal/:id/read', markPortalNotificationAsRead);

// DELETE /:portal/:id - Delete a notification
router.delete('/:portal/:id', deletePortalNotification);

// Generic routes (must come last)
// GET /:portal - Get all notifications for a specific portal
router.get('/:portal', getPortalNotifications);

export default router;
