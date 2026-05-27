import { Router } from 'express';
import {
  getAllPurchaseHeaders,
  getPurchaseHeaderById,
  createPurchaseHeader,
  updatePurchaseHeader,
  deletePurchaseHeader,
} from '../controllers/purchaseHeaders';

const router = Router();

router.get('/', getAllPurchaseHeaders);
router.get('/:id', getPurchaseHeaderById);
router.post('/', createPurchaseHeader);
router.put('/:id', updatePurchaseHeader);
router.delete('/:id', deletePurchaseHeader);

export default router;
