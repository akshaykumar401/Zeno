import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { Moment } from '../models/moment.model.js';
import { User } from '../models/user.model.js';
import { uploadOnCloudinary } from '../utils/cloudinary.js';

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
 * @route   POST /api/v1/moments
 * @desc    Create a new 24-hour moment / story
 * @access  Protected
 */
export const createMoment = asyncHandler(async (req, res) => {
  const user = await getAuthUser(req);
  let { mediaUrl, caption, isLive } = req.body;

  // Handle uploaded file if present
  if (req.file) {
    const uploaded = await uploadOnCloudinary(req.file.path, 'zeno/moments');
    if (uploaded?.url) {
      mediaUrl = uploaded.url;
    }
  }

  if (!mediaUrl || !mediaUrl.trim()) {
    throw new ApiError(400, 'Media file or mediaUrl is required for a moment');
  }

  const moment = await Moment.create({
    author: user._id,
    mediaUrl: mediaUrl.trim(),
    mediaType: 'image',
    caption: caption ? caption.trim() : '',
    isLive: Boolean(isLive === true || isLive === 'true'),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
  });

  const populatedMoment = await Moment.findById(moment._id).populate(
    'author',
    'fullName username avatar isVerified'
  );

  return res
    .status(201)
    .json(new ApiResponse(201, populatedMoment, 'Moment posted successfully'));
});

/**
 * @route   GET /api/v1/moments
 * @desc    Get active moments feed grouped by creator (for moments bar)
 * @access  Public / Optional Auth
 */
export const getActiveMoments = asyncHandler(async (req, res) => {
  let currentUser = null;
  if (req.auth?.userId) {
    currentUser = await User.findOne({ clerkId: req.auth.userId });
  }

  // 1. Fetch all unexpired moments
  const now = new Date();
  const moments = await Moment.find({ expiresAt: { $gt: now } })
    .sort({ createdAt: -1 })
    .populate('author', 'fullName username avatar isVerified')
    .lean();

  // 2. Group moments by author
  const authorMap = new Map();

  moments.forEach((m) => {
    if (!m.author) return;
    const authorId = m.author._id.toString();

    if (!authorMap.has(authorId)) {
      authorMap.set(authorId, {
        _id: authorId,
        id: authorId,
        name: m.author.username || m.author.fullName || 'Creator',
        fullName: m.author.fullName,
        username: m.author.username,
        avatar: m.author.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
        live: Boolean(m.isLive),
        isUser: currentUser && currentUser._id.toString() === authorId,
        hasUnviewed: true,
        moments: [],
      });
    }

    const group = authorMap.get(authorId);
    if (m.isLive) group.live = true;

    // Check if viewed by current user
    const viewedByMe =
      currentUser && Array.isArray(m.viewers)
        ? m.viewers.some((v) => v.toString() === currentUser._id.toString())
        : false;

    group.moments.push({
      _id: m._id,
      mediaUrl: m.mediaUrl,
      caption: m.caption,
      createdAt: m.createdAt,
      expiresAt: m.expiresAt,
      isLive: m.isLive,
      viewedByMe,
    });
  });

  const groupedList = Array.from(authorMap.values());

  // Check unviewed status for each author
  groupedList.forEach((group) => {
    group.hasUnviewed = group.moments.some((m) => !m.viewedByMe);
  });

  // Always ensure current user's "Your Story" is at index 0 if authenticated
  let results = [];
  if (currentUser) {
    const userStoryGroup = groupedList.find((g) => g.isUser);
    const otherGroups = groupedList.filter((g) => !g.isUser);

    if (userStoryGroup) {
      userStoryGroup.name = 'Your Story';
      results = [userStoryGroup, ...otherGroups];
    } else {
      results = [
        {
          _id: currentUser._id.toString(),
          id: currentUser._id.toString(),
          name: 'Your Story',
          fullName: currentUser.fullName,
          username: currentUser.username,
          avatar: currentUser.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
          isUser: true,
          live: false,
          hasUnviewed: false,
          moments: [],
        },
        ...otherGroups,
      ];
    }
  } else {
    results = groupedList;
  }

  return res
    .status(200)
    .json(new ApiResponse(200, results, 'Active moments fetched successfully'));
});

/**
 * @route   GET /api/v1/moments/author/:authorId
 * @desc    Get all active moments of a specific creator
 * @access  Public
 */
export const getMomentsByAuthor = asyncHandler(async (req, res) => {
  const { authorId } = req.params;

  let author = await User.findOne({
    $or: [
      { username: { $regex: new RegExp(`^${authorId}$`, 'i') } },
      ...(authorId.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: authorId }] : []),
    ],
  });

  if (!author) {
    throw new ApiError(404, 'Author not found');
  }

  const moments = await Moment.find({
    author: author._id,
    expiresAt: { $gt: new Date() },
  })
    .sort({ createdAt: 1 })
    .populate('author', 'fullName username avatar isVerified');

  return res
    .status(200)
    .json(new ApiResponse(200, moments, `Moments for @${author.username} fetched successfully`));
});

/**
 * @route   POST /api/v1/moments/:id/view
 * @desc    Record a view on a moment
 * @access  Protected
 */
export const viewMoment = asyncHandler(async (req, res) => {
  const user = await getAuthUser(req);
  const { id } = req.params;

  const moment = await Moment.findById(id);
  if (!moment) {
    throw new ApiError(404, 'Moment not found or expired');
  }

  const userIdStr = user._id.toString();
  const alreadyViewed = moment.viewers.some((v) => v.toString() === userIdStr);

  if (!alreadyViewed) {
    moment.viewers.push(user._id);
    await moment.save();
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      { momentId: moment._id, viewersCount: moment.viewers.length },
      'Moment view registered'
    )
  );
});

/**
 * @route   DELETE /api/v1/moments/:id
 * @desc    Delete a moment by author
 * @access  Protected
 */
export const deleteMoment = asyncHandler(async (req, res) => {
  const user = await getAuthUser(req);
  const { id } = req.params;

  const moment = await Moment.findById(id);
  if (!moment) {
    throw new ApiError(404, 'Moment not found');
  }

  if (moment.author.toString() !== user._id.toString()) {
    throw new ApiError(403, 'You can only delete your own moments');
  }

  await Moment.findByIdAndDelete(id);

  return res
    .status(200)
    .json(new ApiResponse(200, {}, 'Moment deleted successfully'));
});
