import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { User } from '../models/user.model.js';
import { clerkClient } from '../middlewares/auth.middleware.js';

/**
 * Helper to fetch fallback details from Clerk user account
 */
const getClerkUserDetails = async (clerkId) => {
  if (!clerkId) return null;
  try {
    const clerkUser = await clerkClient.users.getUser(clerkId);
    const primaryEmail = clerkUser?.emailAddresses?.find(
      (e) => e.id === clerkUser.primaryEmailAddressId
    )?.emailAddress || clerkUser?.emailAddresses?.[0]?.emailAddress;

    const fullName = [clerkUser?.firstName, clerkUser?.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();

    return {
      email: primaryEmail || '',
      username: clerkUser?.username || (primaryEmail ? primaryEmail.split('@')[0] : `user_${clerkId.slice(-6)}`),
      fullName: fullName || clerkUser?.username || '',
      avatar: clerkUser?.imageUrl || '',
    };
  } catch (error) {
    console.warn(`Could not fetch details from Clerk for user ${clerkId}:`, error?.message);
    return null;
  }
};


const signupUser = asyncHandler(async (req, res) => {
  // Extract clerkId from verified token or request body
  const clerkId = req.auth?.userId || req.userId || req.body.clerkId;
  let { email, username, fullName, avatar, bio, location, website } = req.body;

  // If user signed up via Clerk and passed token or clerkId
  if (clerkId) {
    const existingUser = await User.findOne({ clerkId });
    if (existingUser) {
      return res.status(200).json(
        new ApiResponse(200, existingUser, 'User already exists in database')
      );
    }
  }

  // If email or details are missing, fetch from Clerk API
  if (clerkId && (!email || !fullName || !avatar)) {
    const clerkData = await getClerkUserDetails(clerkId);
    if (clerkData) {
      email = email || clerkData.email;
      username = username || clerkData.username;
      fullName = fullName || clerkData.fullName;
      avatar = avatar || clerkData.avatar;
    }
  }

  if (!email && !clerkId) {
    throw new ApiError(400, 'Either email or clerkId is required to register');
  }

  // Ensure unique username fallback
  const safeUsername = username || (email ? email.split('@')[0] : `user_${Date.now()}`);

  // Check if email already registered
  if (email) {
    const emailExists = await User.findOne({ email });
    if (emailExists) {
      // If user signed in with same email but new clerkId, sync clerkId
      if (clerkId && emailExists.clerkId !== clerkId) {
        emailExists.clerkId = clerkId;
        if (avatar) emailExists.avatar = avatar;
        if (fullName) emailExists.fullName = fullName;
        await emailExists.save();
        return res.status(200).json(
          new ApiResponse(200, emailExists, 'User synced successfully')
        );
      }
      return res.status(200).json(
        new ApiResponse(200, emailExists, 'User with this email already registered')
      );
    }
  }

  const user = await User.create({
    clerkId: clerkId || `clerk_temp_${Date.now()}`,
    email: email || `${safeUsername}@zeno.local`,
    username: safeUsername,
    fullName: fullName || safeUsername,
    avatar: avatar || '',
    bio: bio || '',
    location: location || '',
    website: website || '',
  });

  return res.status(201).json(
    new ApiResponse(201, user, 'User registered successfully')
  );
});

/**
 * @route   POST /api/v1/users/signin
 * @desc    Sign in / verify user session and return user profile
 * @access  Public or Protected with Clerk token
 */
const signinUser = asyncHandler(async (req, res) => {
  const clerkId = req.auth?.userId || req.userId || req.body.clerkId;
  const { email } = req.body;

  if (!clerkId && !email) {
    throw new ApiError(400, 'clerkId or email is required to sign in');
  }

  let user = null;
  if (clerkId) {
    user = await User.findOne({ clerkId });
  }

  if (!user && email) {
    user = await User.findOne({ email });
    if (user && clerkId && user.clerkId !== clerkId) {
      user.clerkId = clerkId;
      await user.save();
    }
  }

  // Auto-provision if user authenticated with Clerk but record not yet created in MongoDB
  if (!user && clerkId) {
    const clerkData = await getClerkUserDetails(clerkId);
    user = await User.create({
      clerkId,
      email: clerkData?.email || req.body.email || `${clerkId}@zeno.local`,
      username: clerkData?.username || req.body.username || `user_${clerkId.slice(-6)}`,
      fullName: clerkData?.fullName || req.body.fullName || '',
      avatar: clerkData?.avatar || req.body.avatar || '',
      bio: req.body.bio || '',
      location: req.body.location || '',
      website: req.body.website || '',
    });
  }

  if (!user) {
    throw new ApiError(404, 'User not found. Please register first.');
  }

  return res.status(200).json(
    new ApiResponse(200, user, 'User signed in successfully')
  );
});

/**
 * @route   GET /api/v1/users/profile
 * @desc    Get currently authenticated user's profile
 * @access  Protected (Requires Clerk Token)
 */
const getCurrentUserProfile = asyncHandler(async (req, res) => {
  const clerkId = req.auth?.userId || req.userId;

  if (!clerkId) {
    throw new ApiError(401, 'Unauthorized request: Missing user identity');
  }

  let user = await User.findOne({ clerkId });

  // Auto-provision if user authenticated with Clerk but record doesn't exist in MongoDB
  if (!user) {
    const clerkData = await getClerkUserDetails(clerkId);
    user = await User.create({
      clerkId,
      email: clerkData?.email || `${clerkId}@zeno.local`,
      username: clerkData?.username || `user_${clerkId.slice(-6)}`,
      fullName: clerkData?.fullName || '',
      avatar: clerkData?.avatar || '',
      bio: 'Exploring the spatial obsidian frontier on Zeno.',
      location: 'Earth',
      website: '',
    });
  }

  return res.status(200).json(
    new ApiResponse(200, user, 'Current user profile fetched successfully')
  );
});

/**
 * @route   GET /api/v1/users/profile/:username
 * @desc    Get user profile by username or id
 * @access  Public
 */
const getUserProfileByUsername = asyncHandler(async (req, res) => {
  const { username } = req.params;

  if (!username) {
    throw new ApiError(400, 'Username parameter is required');
  }

  // Match username (case-insensitive) or MongoDB _id
  let query = { username: { $regex: new RegExp(`^${username}$`, 'i') } };
  if (username.match(/^[0-9a-fA-F]{24}$/)) {
    query = { $or: [{ _id: username }, query] };
  }

  const user = await User.findOne(query).select('-__v');

  if (!user) {
    throw new ApiError(404, `User profile '@${username}' not found`);
  }

  return res.status(200).json(
    new ApiResponse(200, user, 'User profile fetched successfully')
  );
});

/**
 * @route   PATCH /api/v1/users/profile
 * @desc    Update current user's profile details
 * @access  Protected (Requires Clerk Token)
 */
const updateUserProfile = asyncHandler(async (req, res) => {
  const clerkId = req.auth?.userId || req.userId;

  if (!clerkId) {
    throw new ApiError(401, 'Unauthorized request: Missing user identity');
  }

  const user = await User.findOne({ clerkId });

  if (!user) {
    throw new ApiError(404, 'User not found in database');
  }

  const { fullName, bio, location, website, avatar, username } = req.body;

  // Validate and handle username change
  if (username && username.trim().toLowerCase() !== user.username) {
    const safeUsername = username.trim().toLowerCase();
    const usernameTaken = await User.findOne({
      username: safeUsername,
      _id: { $ne: user._id },
    });
    if (usernameTaken) {
      throw new ApiError(409, 'Username is already taken by another user');
    }
    user.username = safeUsername;
  }

  if (fullName !== undefined) user.fullName = fullName.trim();
  if (bio !== undefined) user.bio = bio.trim();
  if (location !== undefined) user.location = location.trim();
  if (website !== undefined) user.website = website.trim();
  if (avatar !== undefined) user.avatar = avatar.trim();

  await user.save();

  // Optionally update Clerk user name if changed
  if (fullName) {
    try {
      const parts = fullName.trim().split(' ');
      const firstName = parts[0] || '';
      const lastName = parts.slice(1).join(' ') || '';
      await clerkClient.users.updateUser(clerkId, {
        firstName,
        lastName,
      });
    } catch (clerkErr) {
      console.warn('Note: Could not sync name change to Clerk:', clerkErr?.message);
    }
  }

  return res.status(200).json(
    new ApiResponse(200, user, 'User profile updated successfully')
  );
});

export {
  signupUser,
  signinUser,
  getCurrentUserProfile,
  getUserProfileByUsername,
  updateUserProfile,
};
