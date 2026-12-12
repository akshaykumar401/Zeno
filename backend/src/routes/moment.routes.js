import { Router } from 'express';
import {
  createMoment,
  getActiveMoments,
  getMomentsByAuthor,
  viewMoment,
  deleteMoment,
} from '../controllers/moment.controller.js';
import {
  verifyClerkAuth,
  optionalClerkAuth,
} from '../middlewares/auth.middleware.js';
import { upload } from '../middlewares/multer.middleware.js';

const router = Router();

router
  .route('/')
  .get(optionalClerkAuth, getActiveMoments)
  .post(verifyClerkAuth, upload.single('media'), createMoment);

router.route('/author/:authorId').get(getMomentsByAuthor);
router.route('/:id/view').post(verifyClerkAuth, viewMoment);
router.route('/:id').delete(verifyClerkAuth, deleteMoment);

export default router;
