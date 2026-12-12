import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { Follow } from '../models/follow.model.js';
import { User } from '../models/user.model.js';
import { Notification } from '../models/notification.model.js';

const getAuthUser = async (req) => {
  const clerkId = req.auth?.userId || req.userId;
  if (!clerkId) {
    throw new ApiError(401, 'Unauthorized request: Missing user identity');
  }
  const user = await User.findOne({ clerkId });
  if (!user) {
    throw new ApiError(404, 'User not found in database');
  }
  return user;
};

/**
 * @route   POST /api/v1/follows/:targetId
 * @desc    Toggle follow/unfollow a user
 * @access  Protected
 */
export const toggleFollowUser = asyncHandler(async (req, res) => {
  const currentUser = await getAuthUser(req);
  const { targetId } = req.params;

  let targetUser = await User.findOne({
    $or: [
      { username: { $regex: new RegExp(`^${targetId}$`, 'i') } },
      ...(targetId.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: targetId }] : []),
    ],
  });

  if (!targetUser) {
    throw new ApiError(404, 'Target user to follow not found');
  }

  if (targetUser._id.toString() === currentUser._id.toString()) {
    throw new ApiError(400, 'You cannot follow yourself');
  }

  const existingFollow = await Follow.findOne({
    follower: currentUser._id,
    following: targetUser._id,
  });

  let isFollowing = false;

  if (existingFollow) {
    // Unfollow
    await Follow.findByIdAndDelete(existingFollow._id);
    targetUser.followersCount = Math.max(0, (targetUser.followersCount || 1) - 1);
    currentUser.followingCount = Math.max(0, (currentUser.followingCount || 1) - 1);
    isFollowing = false;
  } else {
    // Follow
    await Follow.create({
      follower: currentUser._id,
      following: targetUser._id,
    });
    targetUser.followersCount = (targetUser.followersCount || 0) + 1;
    currentUser.followingCount = (currentUser.followingCount || 0) + 1;
    isFollowing = true;

    // Trigger Notification
    await Notification.create({
      recipient: targetUser._id,
      sender: currentUser._id,
      type: 'follow',
      content: 'started following your posts on Zeno.',
    });
  }

  await targetUser.save();
  await currentUser.save();

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        isFollowing,
        followersCount: targetUser.followersCount,
      },
      isFollowing ? `Now following @${targetUser.username}` : `Unfollowed @${targetUser.username}`
    )
  );
});

/**
 * @route   GET /api/v1/follows/:targetId/followers
 * @desc    Get user's followers
 * @access  Public
 */
export const getUserFollowers = asyncHandler(async (req, res) => {
  const { targetId } = req.params;
  const user = await User.findOne({
    $or: [
      { username: { $regex: new RegExp(`^${targetId}$`, 'i') } },
      ...(targetId.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: targetId }] : []),
    ],
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const followers = await Follow.find({ following: user._id })
    .populate('follower', 'fullName username avatar bio isVerified')
    .sort({ createdAt: -1 });

  return res.status(200).json(
    new ApiResponse(
      200,
      followers.map((f) => f.follower),
      'Followers fetched successfully'
    )
  );
});

/**
 * @route   GET /api/v1/follows/:targetId/following
 * @desc    Get accounts this user is following
 * @access  Public
 */
export const getUserFollowing = asyncHandler(async (req, res) => {
  const { targetId } = req.params;
  const user = await User.findOne({
    $or: [
      { username: { $regex: new RegExp(`^${targetId}$`, 'i') } },
      ...(targetId.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: targetId }] : []),
    ],
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const following = await Follow.find({ follower: user._id })
    .populate('following', 'fullName username avatar bio isVerified')
    .sort({ createdAt: -1 });

  return res.status(200).json(
    new ApiResponse(
      200,
      following.map((f) => f.following),
      'Following list fetched successfully'
    )
  );
});

/**
 * @route   GET /api/v1/follows/my/following
 * @desc    Get accounts that the logged-in user is following
 * @access  Protected
 */
export const getMyFollowing = asyncHandler(async (req, res) => {
  const clerkId = req.auth?.userId || req.userId;
  if (!clerkId) {
    throw new ApiError(401, 'Unauthorized request: Missing user identity');
  }

  // Clean up any stale dummy seed records
  await User.deleteMany({ clerkId: { $regex: /^seed_/ } });

  const user = await User.findOne({ clerkId });
  if (!user) {
    return res.status(200).json(new ApiResponse(200, [], 'User not found, returning empty following list'));
  }

  const followingList = await Follow.find({ follower: user._id })
    .populate('following', 'fullName username avatar bio isVerified')
    .sort({ createdAt: -1 });

  const creators = followingList
    .map((f) => f.following)
    .filter(Boolean);

  return res.status(200).json(
    new ApiResponse(200, creators, 'My following list fetched successfully')
  );
});

/**
 * @route   GET /api/v1/follows/who-to-follow
 * @desc    Get suggested creators to follow (used in Home and Search widgets)
 * @access  Public
 */
export const getWhoToFollow = asyncHandler(async (req, res) => {
  // Clean up any stale dummy seed records
  await User.deleteMany({ clerkId: { $regex: /^seed_/ } });

  let excludedIds = [];
  if (req.auth?.userId) {
    const me = await User.findOne({ clerkId: req.auth.userId });
    if (me) {
      const alreadyFollowing = await Follow.find({ follower: me._id }).select('following');
      excludedIds = [me._id, ...alreadyFollowing.map((f) => f.following)];
    }
  }

  const suggestions = await User.find({
    _id: { $nin: excludedIds },
    clerkId: { $not: { $regex: /^seed_/ } },
  })
    .sort({ followersCount: -1, createdAt: -1 })
    .limit(6)
    .select('fullName username avatar bio followersCount isVerified');

  return res
    .status(200)
    .json(new ApiResponse(200, suggestions || [], 'Who to follow suggestions fetched successfully'));
});
