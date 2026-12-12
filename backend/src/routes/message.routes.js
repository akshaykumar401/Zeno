import { Router } from 'express';
import {
  getUserConversations,
  getConversationMessages,
  sendMessage,
} from '../controllers/message.controller.js';
import { verifyClerkAuth } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(verifyClerkAuth);

router.route('/conversations').get(getUserConversations);
router.route('/:conversationId').get(getConversationMessages);
router.route('/').post(sendMessage);

export default router;
