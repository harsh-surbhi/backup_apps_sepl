import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import {
  getNotifications,
  getUnseenCount,
  markNotificationAsRead,
  markAllAsRead,
  deleteNotification,
} from '../controllers/notifications';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

// GET /api/notifications - List all notifications
router.get('/', getNotifications);

// GET /api/notifications/unseen - Get unseen count
router.get('/unseen', getUnseenCount);

// POST /api/notifications/:id/read - Mark as read
router.post('/:id/read', markNotificationAsRead);

// POST /api/notifications/read-all - Mark all as read
router.post('/read-all', markAllAsRead);

// DELETE /api/notifications/:id - Delete a notification
router.delete('/:id', deleteNotification);

export default router;
