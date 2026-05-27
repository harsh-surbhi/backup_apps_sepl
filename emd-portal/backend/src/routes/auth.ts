import { Router } from 'express';
import { handleAzureCallback, getCurrentUser, demoLogin } from '../controllers/auth';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.post('/azure-callback', handleAzureCallback);
router.post('/demo-login', demoLogin);
router.get('/me', authMiddleware, getCurrentUser);

export default router;
