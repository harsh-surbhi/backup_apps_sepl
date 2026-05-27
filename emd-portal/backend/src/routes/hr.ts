import { Router } from 'express';
import multer from 'multer';
import { authMiddleware } from '../middleware/auth';
import {
  listApplicants,
  listDeletedApplicants,
  createApplicant,
  updateApplicant,
  deleteApplicant,
  restoreApplicant,
  permanentlyDeleteApplicant,
  downloadApplicantCV,
  previewApplicantCV,
  uploadApplicantCV,
  listApplicantActivity,
  addApplicantRemark,
  listPositions,
  createPosition,
  uploadPositionJD,
  previewPositionJD,
  deletePosition,
} from '../controllers/hr';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

router.use(authMiddleware);

router.get('/applicants', listApplicants);
router.get('/applicants/deleted', listDeletedApplicants);
router.post('/applicants', upload.single('cv'), createApplicant);
router.put('/applicants/:id', updateApplicant);
router.delete('/applicants/:id', deleteApplicant);
router.post('/applicants/:id/restore', restoreApplicant);
router.delete('/applicants/:id/permanent', permanentlyDeleteApplicant);
router.get('/applicants/:id/cv', downloadApplicantCV);
router.get('/applicants/:id/cv/preview', previewApplicantCV);
router.post('/applicants/:id/cv', upload.single('cv'), uploadApplicantCV);
router.get('/applicants/:id/activity', listApplicantActivity);
router.post('/applicants/:id/activity', addApplicantRemark);

router.get('/positions', listPositions);
router.post('/positions', upload.single('jd'), createPosition);
router.post('/positions/:id/jd', upload.single('jd'), uploadPositionJD);
router.get('/positions/:id/jd/preview', previewPositionJD);
router.delete('/positions/:id', deletePosition);

export default router;
