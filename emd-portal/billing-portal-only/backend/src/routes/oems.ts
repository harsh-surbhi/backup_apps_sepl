import express from 'express';
import {
  getAllOEMs,
  getOEMById,
  createOEM,
  updateOEM,
  deleteOEM,
} from '../controllers/oems';

const router = express.Router();

router.get('/', getAllOEMs);
router.get('/:id', getOEMById);
router.post('/', createOEM);
router.put('/:id', updateOEM);
router.delete('/:id', deleteOEM);

export default router;
