import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { Conversation } from '../models/conversation.model.js';
import { Message } from '../models/message.model.js';
import { User } from '../models/user.model.js';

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
 * @route   GET /api/v1/messages/conversations
 * @desc    Get user's conversation threads
 * @access  Protected
 */
export const getUserConversations = asyncHandler(async (req, res) => {
  const user = await getAuthUser(req);

  // Clean up any stale seed dummy users and their orphaned records
  const seedUsers = await User.find({ clerkId: { $regex: /^seed_/ } }).select('_id');
  if (seedUsers.length > 0) {
    const seedIds = seedUsers.map((u) => u._id);
    await Conversation.deleteMany({ participants: { $in: seedIds } });
    await Message.deleteMany({ sender: { $in: seedIds } });
    await User.deleteMany({ _id: { $in: seedIds } });
  }

  const rawConversations = await Conversation.find({ participants: user._id })
    .sort({ updatedAt: -1 })
    .populate('participants', 'fullName username avatar bio isVerified clerkId')
    .lean();

  const formattedConversations = rawConversations
    .filter((conv) => {
      // Must have at least another valid participant
      const partner = conv.participants?.find((p) => p._id.toString() !== user._id.toString());
      return Boolean(partner);
    })
    .map((conv) => {
      const partner =
        conv.participants?.find((p) => p._id.toString() !== user._id.toString()) ||
        conv.participants?.[0] ||
        {};

      return {
        _id: conv._id,
        id: conv._id,
        participants: conv.participants,
        partner,
        name: partner.fullName || partner.username || 'Creator',
        handle: partner.username ? `@${partner.username}` : '@user',
        avatar: partner.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120',
        online: true,
        lastMessage: conv.lastMessage?.text || 'Conversation started',
        time: conv.lastMessage?.createdAt
          ? new Date(conv.lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : 'recent',
        unread: 0,
        updatedAt: conv.updatedAt,
      };
    });

  return res
    .status(200)
    .json(new ApiResponse(200, formattedConversations, 'Conversations fetched successfully'));
});

/**
 * @route   GET /api/v1/messages/:conversationId
 * @desc    Get messages inside a specific conversation
 * @access  Protected
 */
export const getConversationMessages = asyncHandler(async (req, res) => {
  const user = await getAuthUser(req);
  const { conversationId } = req.params;

  if (!conversationId || !conversationId.match(/^[0-9a-fA-F]{24}$/)) {
    throw new ApiError(400, 'Invalid conversation ID format');
  }

  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    throw new ApiError(404, 'Conversation not found');
  }

  // Ensure user is participant
  const isParticipant = conversation.participants.some(
    (p) => p.toString() === user._id.toString()
  );
  if (!isParticipant) {
    throw new ApiError(403, 'You are not a participant in this conversation');
  }

  const messages = await Message.find({ conversation: conversationId })
    .sort({ createdAt: 1 })
    .populate('sender', 'fullName username avatar clerkId')
    .lean();

  // Mark unread messages as read
  await Message.updateMany(
    { conversation: conversationId, sender: { $ne: user._id }, read: false },
    { $set: { read: true } }
  );

  return res
    .status(200)
    .json(new ApiResponse(200, messages, 'Messages fetched successfully'));
});

/**
 * @route   POST /api/v1/messages
 * @desc    Send a message and trigger realistic partner interaction
 * @access  Protected
 */
export const sendMessage = asyncHandler(async (req, res) => {
  const user = await getAuthUser(req);
  const { conversationId, recipientId, text, media } = req.body;

  if (!text || !text.trim()) {
    throw new ApiError(400, 'Message text is required');
  }

  let conversation = null;

  // 1. Look up existing conversation by ID
  if (conversationId && conversationId.match(/^[0-9a-fA-F]{24}$/)) {
    conversation = await Conversation.findById(conversationId);
  }

  // 2. Look up or create by recipient if no conversationId
  if (!conversation && recipientId) {
    let target = await User.findOne({
      $or: [
        { username: { $regex: new RegExp(`^${recipientId}$`, 'i') } },
        ...(recipientId.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: recipientId }] : []),
      ],
    });

    if (target) {
      conversation = await Conversation.findOne({
        participants: { $all: [user._id, target._id] },
      });

      if (!conversation) {
        conversation = await Conversation.create({
          participants: [user._id, target._id],
        });
      }
    }
  }

  // 3. If still no conversation found or recipient missing, report error
  if (!conversation) {
    throw new ApiError(400, 'Valid conversation ID or recipient required to send a message');
  }

  // 4. Create the user's message
  const message = await Message.create({
    conversation: conversation._id,
    sender: user._id,
    text: text.trim(),
    media: Array.isArray(media) ? media : [],
  });

  // Update conversation lastMessage
  conversation.lastMessage = {
    text: text.trim(),
    sender: user._id,
    createdAt: new Date(),
  };
  await conversation.save();

  const populatedMessage = await Message.findById(message._id).populate(
    'sender',
    'fullName username avatar clerkId'
  );

  return res
    .status(201)
    .json(new ApiResponse(201, populatedMessage, 'Message sent successfully'));
});
