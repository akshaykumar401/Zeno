import { Router } from 'express';
import {
  createPost,
  getFeedPosts,
  getPostById,
  getUserPosts,
  toggleLikePost,
  toggleRepostPost,
  toggleBookmarkPost,
  votePoll,
  deletePost,
  getComments,
  addComment,
} from '../controllers/post.controller.js';
import {
  verifyClerkAuth,
  optionalClerkAuth,
} from '../middlewares/auth.middleware.js';
import { upload } from '../middlewares/multer.middleware.js';

const router = Router();

// Feed & creation
router
  .route('/')
  .get(optionalClerkAuth, getFeedPosts)
  .post(verifyClerkAuth, upload.single('media'), createPost);

// Single post operations
router
  .route('/:id')
  .get(getPostById)
  .delete(verifyClerkAuth, deletePost);

// Post by user
router.route('/user/:username').get(getUserPosts);

// Interactions
router.route('/:id/like').post(verifyClerkAuth, toggleLikePost);
router.route('/:id/repost').post(verifyClerkAuth, toggleRepostPost);
router.route('/:id/bookmark').post(verifyClerkAuth, toggleBookmarkPost);
router.route('/:id/poll').post(verifyClerkAuth, votePoll);

// Comments
router
  .route('/:id/comments')
  .get(getComments)
  .post(verifyClerkAuth, addComment);

export default router;
