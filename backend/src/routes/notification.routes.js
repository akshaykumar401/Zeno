import { Router } from 'express';
import {
  getUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../controllers/notification.controller.js';
import { verifyClerkAuth } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(verifyClerkAuth);

router.route('/').get(getUserNotifications);
router.route('/read-all').patch(markAllNotificationsRead);
router.route('/:id/read').patch(markNotificationRead);

export default router;
