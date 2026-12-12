import { Router } from 'express';
import {
  signupUser,
  signinUser,
  getCurrentUserProfile,
  getUserProfileByUsername,
  updateUserProfile,
} from '../controllers/user.controller.js';
import {
  verifyClerkAuth,
  optionalClerkAuth,
} from '../middlewares/auth.middleware.js';

const router = Router();

// 1. Sign Up & Sign In endpoints (sync user with database)
router.route('/signup').post(optionalClerkAuth, signupUser);
router.route('/signin').post(optionalClerkAuth, signinUser);

// 2. View & Update authenticated user profile
router
  .route('/profile')
  .get(verifyClerkAuth, getCurrentUserProfile)
  .patch(verifyClerkAuth, updateUserProfile)
  .put(verifyClerkAuth, updateUserProfile);

// 3. View public user profile by username or id
router.route('/profile/:username').get(getUserProfileByUsername);

export default router;
