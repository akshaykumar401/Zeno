import { Router } from 'express';
import {
  toggleFollowUser,
  getUserFollowers,
  getUserFollowing,
  getMyFollowing,
  getWhoToFollow,
} from '../controllers/follow.controller.js';
import {
  verifyClerkAuth,
  optionalClerkAuth,
} from '../middlewares/auth.middleware.js';

const router = Router();

// Suggested creators
router.route('/who-to-follow').get(optionalClerkAuth, getWhoToFollow);

// Current user's following list (placed before :targetId to prevent collision)
router.route('/my/following').get(verifyClerkAuth, getMyFollowing);

// Follow / Unfollow target
router.route('/:targetId').post(verifyClerkAuth, toggleFollowUser);

// Follower lists
router.route('/:targetId/followers').get(getUserFollowers);
router.route('/:targetId/following').get(getUserFollowing);

export default router;
