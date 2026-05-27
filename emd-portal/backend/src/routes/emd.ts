import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import {
  listEMDs,
  getEMD,
  createEMD,
  updateEMD,
  deleteEMD,
  getEMDDashboard,
  listEPBGs,
  getEPBG,
  createEPBG,
  updateEPBG,
  deleteEPBG,
  getEPBGDashboard,
  getEMDAudit,
  getEPBGAudit,
} from '../controllers/emd';

const router = Router();

router.use(authMiddleware);

// EMD routes - specific routes must come before dynamic routes
router.get('/dashboard', getEMDDashboard);
router.get('/', listEMDs);
router.post('/', createEMD);

// ePBG routes - must come before dynamic /:id routes
router.get('/epbg/dashboard', getEPBGDashboard);
router.get('/epbg/:id/audit', getEPBGAudit);
router.get('/epbg/:id', getEPBG);
router.get('/epbg', listEPBGs);
router.post('/epbg', createEPBG);
router.put('/epbg/:id', updateEPBG);
router.delete('/epbg/:id', deleteEPBG);

// EMD dynamic routes - must come last
router.get('/:id/audit', getEMDAudit);
router.get('/:id', getEMD);
router.put('/:id', updateEMD);
router.delete('/:id', deleteEMD);

export default router;
