import { Router } from 'express';
import {
  getTrendingTopics,
  getFeaturedCreators,
  getLiveSpaces,
  getMoments,
  getExplorePosts,
  getHotDiscussions,
} from '../controllers/explore.controller.js';
import { optionalClerkAuth } from '../middlewares/auth.middleware.js';

const router = Router();

router.route('/trending').get(getTrendingTopics);
router.route('/creators').get(optionalClerkAuth, getFeaturedCreators);
router.route('/spaces').get(getLiveSpaces);
router.route('/moments').get(getMoments);
router.route('/posts').get(optionalClerkAuth, getExplorePosts);
router.route('/hot-discussions').get(optionalClerkAuth, getHotDiscussions);

export default router;
