import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { searchADUsers } from '../controllers/users';

const router = Router();

router.use(authMiddleware);

router.get('/search', searchADUsers);

export default router;
