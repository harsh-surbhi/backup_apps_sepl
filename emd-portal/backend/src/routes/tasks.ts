import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { listTasks, listAllTasks, getTask, createTask, updateTask, deleteTask, listTaskNotifications, getTaskHistory, addTaskUpdate, getTaskEmailStatus, retryTaskEmails } from '../controllers/tasks';

const router = Router();

router.use(authMiddleware);

router.get('/', listTasks);
router.get('/all', listAllTasks);
router.get('/notifications/all', listTaskNotifications);
router.get('/:id/history', getTaskHistory);
router.get('/:id/email-status', getTaskEmailStatus);
router.post('/:id/update', addTaskUpdate);
router.post('/:id/retry-emails', retryTaskEmails);
router.get('/:id', getTask);
router.post('/', createTask);
router.put('/:id', updateTask);
router.delete('/:id', deleteTask);

export default router;
