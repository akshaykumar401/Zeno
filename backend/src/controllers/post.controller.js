import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { Post } from '../models/post.model.js';
import { Comment } from '../models/comment.model.js';
import { User } from '../models/user.model.js';
import { Follow } from '../models/follow.model.js';
import { Notification } from '../models/notification.model.js';
import { uploadOnCloudinary } from '../utils/cloudinary.js';

/**
 * Helper to get currently authenticated User document
 */
const getAuthUser = async (req) => {
  const clerkId = req.auth?.userId || req.userId;
  if (!clerkId) {
    throw new ApiError(401, 'Unauthorized request: Missing user credentials');
  }
  let user = await User.findOne({ clerkId });
  if (!user) {
    throw new ApiError(404, 'User profile not found in database');
  }
  return user;
};

/**
 * @route   POST /api/v1/posts
 * @desc    Create and publish a new post
 * @access  Protected
 */
export const createPost = asyncHandler(async (req, res) => {
  const user = await getAuthUser(req);
  const { content, contentHtml, audience, poll, wave, tags: explicitTags } = req.body;

  if (!content || !content.trim()) {
    throw new ApiError(400, 'Content is required to create a post');
  }

  // Extract hashtags from content or merge with explicitTags
  const extractedTags = (content.match(/#[\w]+/g) || []).map((t) =>
    t.toLowerCase().trim()
  );
  const allTags = Array.from(
    new Set([...(Array.isArray(explicitTags) ? explicitTags : []), ...extractedTags])
  );

  // Handle uploaded media files if present
  const mediaList = [];
  if (req.file) {
    const uploaded = await uploadOnCloudinary(req.file.path, 'zeno/posts');
    if (uploaded?.url) {
      mediaList.push({
        url: uploaded.url,
        publicId: uploaded.publicId,
        mediaType: 'image',
      });
    }
  } else if (req.body.media && Array.isArray(req.body.media)) {
    mediaList.push(...req.body.media);
  } else if (req.body.imageUrl) {
    mediaList.push({ url: req.body.imageUrl, mediaType: 'image' });
  }

  // Format poll if provided
  let pollData = undefined;
  if (poll && poll.options && poll.options.length > 0) {
    pollData = {
      question: poll.question || 'Community Poll',
      options: poll.options.map((opt) => ({
        text: typeof opt === 'string' ? opt : opt.text,
        votes: [],
      })),
    };
  }

  const post = await Post.create({
    author: user._id,
    content: content.trim(),
    contentHtml: contentHtml || '',
    media: mediaList,
    tags: allTags,
    audience: audience || 'Everyone',
    poll: pollData,
    wave: wave || undefined,
  });

  // Increment author's post count
  user.postsCount = (user.postsCount || 0) + 1;
  await user.save();

  const populatedPost = await Post.findById(post._id).populate(
    'author',
    'fullName username avatar isVerified clerkId'
  );

  return res
    .status(201)
    .json(new ApiResponse(201, populatedPost, 'Post created successfully'));
});

/**
 * @route   GET /api/v1/posts
 * @desc    Get posts feed (For You, Following, Communities, or Tag filter)
 * @access  Public / Optional Auth
 */
export const getFeedPosts = asyncHandler(async (req, res) => {
  const { tab = 'For You', tag, page = 1, limit = 20 } = req.query;
  const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
  const limitNum = parseInt(limit, 10);

  let query = {};

  // If filtered by specific hashtag/tag
  if (tag) {
    const formattedTag = tag.startsWith('#') ? tag : `#${tag}`;
    query.tags = formattedTag.toLowerCase();
  } else if (tab === 'Following' && req.auth?.userId) {
    const currentUser = await User.findOne({ clerkId: req.auth.userId });
    if (currentUser) {
      const followingDocs = await Follow.find({ follower: currentUser._id }).select('following');
      const followingIds = followingDocs.map((f) => f.following);
      // Include following users and the user's own posts
      query.author = { $in: [...followingIds, currentUser._id] };
    }
  }

  const [posts, total] = await Promise.all([
    Post.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('author', 'fullName username avatar isVerified clerkId')
      .lean(),
    Post.countDocuments(query),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        posts,
        pagination: {
          total,
          page: parseInt(page, 10),
          pages: Math.ceil(total / limitNum) || 1,
          hasMore: skip + posts.length < total,
        },
      },
      'Feed posts fetched successfully'
    )
  );
});

/**
 * @route   GET /api/v1/posts/:id
 * @desc    Get single post details with populated author
 * @access  Public
 */
export const getPostById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const post = await Post.findById(id).populate(
    'author',
    'fullName username avatar isVerified bio location website'
  );

  if (!post) {
    throw new ApiError(404, 'Post not found');
  }

  // Increment views counter
  post.viewsCount = (post.viewsCount || 0) + 1;
  await post.save();

  return res.status(200).json(new ApiResponse(200, post, 'Post fetched successfully'));
});

/**
 * @route   GET /api/v1/posts/user/:username
 * @desc    Get all posts by a specific user
 * @access  Public
 */
export const getUserPosts = asyncHandler(async (req, res) => {
  const { username } = req.params;

  let user = await User.findOne({
    $or: [
      { username: { $regex: new RegExp(`^${username}$`, 'i') } },
      ...(username.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: username }] : []),
    ],
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const posts = await Post.find({ author: user._id })
    .sort({ createdAt: -1 })
    .populate('author', 'fullName username avatar isVerified');

  return res
    .status(200)
    .json(new ApiResponse(200, posts, `Posts for @${user.username} fetched successfully`));
});

/**
 * @route   POST /api/v1/posts/:id/like
 * @desc    Toggle like on a post
 * @access  Protected
 */
export const toggleLikePost = asyncHandler(async (req, res) => {
  const user = await getAuthUser(req);
  const { id } = req.params;

  const post = await Post.findById(id);
  if (!post) {
    throw new ApiError(404, 'Post not found');
  }

  const userIdStr = user._id.toString();
  const likedIndex = post.likes.findIndex((uid) => uid.toString() === userIdStr);
  let isLiked = false;

  if (likedIndex > -1) {
    // Un-like
    post.likes.splice(likedIndex, 1);
    isLiked = false;
  } else {
    // Like
    post.likes.push(user._id);
    isLiked = true;

    // Trigger notification if not liking own post
    if (post.author.toString() !== userIdStr) {
      await Notification.create({
        recipient: post.author,
        sender: user._id,
        type: 'like',
        post: post._id,
        content: `liked your post: "${post.content.slice(0, 80)}..."`,
      });
    }
  }

  await post.save();

  return res.status(200).json(
    new ApiResponse(
      200,
      { isLiked, likesCount: post.likes.length },
      isLiked ? 'Post liked' : 'Post unliked'
    )
  );
});

/**
 * @route   POST /api/v1/posts/:id/repost
 * @desc    Toggle repost
 * @access  Protected
 */
export const toggleRepostPost = asyncHandler(async (req, res) => {
  const user = await getAuthUser(req);
  const { id } = req.params;

  const post = await Post.findById(id);
  if (!post) {
    throw new ApiError(404, 'Post not found');
  }

  const userIdStr = user._id.toString();
  const repostIndex = post.reposts.findIndex((uid) => uid.toString() === userIdStr);
  let isReposted = false;

  if (repostIndex > -1) {
    post.reposts.splice(repostIndex, 1);
    isReposted = false;
  } else {
    post.reposts.push(user._id);
    isReposted = true;

    if (post.author.toString() !== userIdStr) {
      await Notification.create({
        recipient: post.author,
        sender: user._id,
        type: 'repost',
        post: post._id,
        content: `reposted your post to their followers.`,
      });
    }
  }

  await post.save();

  return res.status(200).json(
    new ApiResponse(
      200,
      { isReposted, repostsCount: post.reposts.length },
      isReposted ? 'Post reposted' : 'Repost removed'
    )
  );
});

/**
 * @route   POST /api/v1/posts/:id/bookmark
 * @desc    Toggle bookmark
 * @access  Protected
 */
export const toggleBookmarkPost = asyncHandler(async (req, res) => {
  const user = await getAuthUser(req);
  const { id } = req.params;

  const post = await Post.findById(id);
  if (!post) {
    throw new ApiError(404, 'Post not found');
  }

  const userIdStr = user._id.toString();
  const bookmarkIndex = post.bookmarks.findIndex((uid) => uid.toString() === userIdStr);
  let isBookmarked = false;

  if (bookmarkIndex > -1) {
    post.bookmarks.splice(bookmarkIndex, 1);
    isBookmarked = false;
  } else {
    post.bookmarks.push(user._id);
    isBookmarked = true;
  }

  await post.save();

  return res.status(200).json(
    new ApiResponse(
      200,
      { isBookmarked, bookmarksCount: post.bookmarks.length },
      isBookmarked ? 'Post bookmarked' : 'Bookmark removed'
    )
  );
});

/**
 * @route   POST /api/v1/posts/:id/poll
 * @desc    Vote in a post poll
 * @access  Protected
 */
export const votePoll = asyncHandler(async (req, res) => {
  const user = await getAuthUser(req);
  const { id } = req.params;
  const { optionIndex } = req.body;

  const post = await Post.findById(id);
  if (!post || !post.poll || !post.poll.options) {
    throw new ApiError(404, 'Poll not found on this post');
  }

  const option = post.poll.options[optionIndex];
  if (!option) {
    throw new ApiError(400, 'Invalid poll option index');
  }

  // Remove any previous vote by this user across all options
  post.poll.options.forEach((opt) => {
    opt.votes = opt.votes.filter((uid) => uid.toString() !== user._id.toString());
  });

  // Add new vote
  option.votes.push(user._id);
  await post.save();

  return res
    .status(200)
    .json(new ApiResponse(200, post.poll, 'Vote recorded successfully'));
});

/**
 * @route   DELETE /api/v1/posts/:id
 * @desc    Delete post by author
 * @access  Protected
 */
export const deletePost = asyncHandler(async (req, res) => {
  const user = await getAuthUser(req);
  const { id } = req.params;

  const post = await Post.findById(id);
  if (!post) {
    throw new ApiError(404, 'Post not found');
  }

  if (post.author.toString() !== user._id.toString()) {
    throw new ApiError(403, 'You are not authorized to delete this post');
  }

  await Post.findByIdAndDelete(id);
  await Comment.deleteMany({ post: id });

  user.postsCount = Math.max(0, (user.postsCount || 1) - 1);
  await user.save();

  return res.status(200).json(new ApiResponse(200, {}, 'Post deleted successfully'));
});

/**
 * @route   GET /api/v1/posts/:id/comments
 * @desc    Get comments for a post
 * @access  Public
 */
export const getComments = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const comments = await Comment.find({ post: id })
    .sort({ createdAt: -1 })
    .populate('author', 'fullName username avatar isVerified');

  return res
    .status(200)
    .json(new ApiResponse(200, comments, 'Comments fetched successfully'));
});

/**
 * @route   POST /api/v1/posts/:id/comments
 * @desc    Add comment to a post
 * @access  Protected
 */
export const addComment = asyncHandler(async (req, res) => {
  const user = await getAuthUser(req);
  const { id } = req.params;
  const { content, parentComment } = req.body;

  if (!content || !content.trim()) {
    throw new ApiError(400, 'Comment text is required');
  }

  const post = await Post.findById(id);
  if (!post) {
    throw new ApiError(404, 'Post not found');
  }

  const comment = await Comment.create({
    post: id,
    author: user._id,
    content: content.trim(),
    parentComment: parentComment || null,
  });

  post.commentsCount = (post.commentsCount || 0) + 1;
  await post.save();

  // Trigger notification if commenting on someone else's post
  if (post.author.toString() !== user._id.toString()) {
    await Notification.create({
      recipient: post.author,
      sender: user._id,
      type: 'comment',
      post: post._id,
      content: `replied to your post: "${content.trim().slice(0, 80)}"`,
    });
  }

  const populatedComment = await Comment.findById(comment._id).populate(
    'author',
    'fullName username avatar isVerified'
  );

  return res
    .status(201)
    .json(new ApiResponse(201, populatedComment, 'Comment added successfully'));
});
