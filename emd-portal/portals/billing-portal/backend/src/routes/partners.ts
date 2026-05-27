import express from 'express';
import { listPartners, createPartner, updatePartner, deletePartner } from '../controllers/partners';

const router = express.Router();

router.get('/', listPartners);
router.post('/', createPartner);
router.put('/:id', updatePartner);
router.delete('/:id', deletePartner);

export default router;
