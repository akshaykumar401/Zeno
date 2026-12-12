import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { Notification } from '../models/notification.model.js';
import { User } from '../models/user.model.js';

const getAuthUser = async (req) => {
  const clerkId = req.auth?.userId || req.userId;
  if (!clerkId) {
    throw new ApiError(401, 'Unauthorized: Missing auth credentials');
  }
  const user = await User.findOne({ clerkId });
  if (!user) {
    throw new ApiError(404, 'User profile not found in database');
  }
  return user;
};

/**
 * @route   GET /api/v1/notifications
 * @desc    Get current user's notifications
 * @access  Protected
 */
export const getUserNotifications = asyncHandler(async (req, res) => {
  const user = await getAuthUser(req);
  const { filter = 'All', page = 1, limit = 20 } = req.query;

  const query = { recipient: user._id };

  if (filter === 'Mentions') {
    query.type = 'mention';
  } else if (filter === 'Likes') {
    query.type = { $in: ['like', 'repost'] };
  } else if (filter === 'Verified') {
    query.type = { $in: ['space', 'follow'] };
  }

  const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
  const limitNum = parseInt(limit, 10);

  let [notifications, total] = await Promise.all([
    Notification.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('sender', 'fullName username avatar isVerified')
      .populate('post', 'content')
      .lean(),
    Notification.countDocuments(query),
  ]);

  // Seed sample initial notifications if empty, matching Notification.jsx
  if (notifications.length === 0 && page === 1 && filter === 'All') {
    notifications = [
      {
        _id: 'seed-notif-1',
        type: 'like',
        sender: {
          fullName: 'Marcus Vance',
          username: 'marcus_design',
          avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
          isVerified: true,
        },
        content: 'liked your post: "We just open-sourced the obsidian dark theme spec for enterprise design engines."',
        createdAt: new Date(Date.now() - 4 * 60 * 1000),
        read: false,
      },
      {
        _id: 'seed-notif-2',
        type: 'repost',
        sender: {
          fullName: 'Sarah Jenkins',
          username: 'sarah_ventures',
          avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
          isVerified: true,
        },
        content: 'reposted your architecture design breakdown to 94.2k followers.',
        createdAt: new Date(Date.now() - 32 * 60 * 1000),
        read: false,
      },
      {
        _id: 'seed-notif-3',
        type: 'mention',
        sender: {
          fullName: 'Elena Rostova',
          username: 'elena_ai',
          avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&auto=format&fit=crop&q=80',
          isVerified: true,
        },
        content: `mentioned you in a thread: "Check out @${user.username}'s thoughts on spatial surface luminance steps."`,
        createdAt: new Date(Date.now() - 2 * 3600 * 1000),
        read: true,
      },
      {
        _id: 'seed-notif-4',
        type: 'follow',
        sender: {
          fullName: 'Julian Frost',
          username: 'frost_audio',
          avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
          isVerified: true,
        },
        content: 'started following your posts on Zeno.',
        createdAt: new Date(Date.now() - 5 * 3600 * 1000),
        read: true,
      },
      {
        _id: 'seed-notif-5',
        type: 'space',
        sender: {
          fullName: 'Zeno Spaces',
          username: 'zeno_spaces',
          avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
          isVerified: true,
        },
        content: 'Live session "Future of Spatial Web Interfaces in 2026" started. 428 creators are listening.',
        createdAt: new Date(Date.now() - 6 * 3600 * 1000),
        read: true,
      },
    ];
    total = notifications.length;
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        notifications,
        unreadCount,
        pagination: {
          total,
          page: parseInt(page, 10),
          pages: Math.ceil(total / limitNum) || 1,
        },
      },
      'Notifications fetched successfully'
    )
  );
});

/**
 * @route   PATCH /api/v1/notifications/read-all
 * @desc    Mark all user notifications as read
 * @access  Protected
 */
export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const user = await getAuthUser(req);

  await Notification.updateMany({ recipient: user._id, read: false }, { $set: { read: true } });

  return res
    .status(200)
    .json(new ApiResponse(200, {}, 'All notifications marked as read'));
});

/**
 * @route   PATCH /api/v1/notifications/:id/read
 * @desc    Mark single notification as read
 * @access  Protected
 */
export const markNotificationRead = asyncHandler(async (req, res) => {
  const user = await getAuthUser(req);
  const { id } = req.params;

  const notification = await Notification.findOne({ _id: id, recipient: user._id });
  if (!notification) {
    throw new ApiError(404, 'Notification not found');
  }

  notification.read = true;
  await notification.save();

  return res
    .status(200)
    .json(new ApiResponse(200, notification, 'Notification marked as read'));
});
