import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { Post } from '../models/post.model.js';
import { User } from '../models/user.model.js';
import { Follow } from '../models/follow.model.js';

/**
 * Helper to get authenticated user if present
 */
const getAuthUserOptional = async (req) => {
  const clerkId = req.auth?.userId || req.userId;
  if (!clerkId) return null;
  return await User.findOne({ clerkId });
};

/**
 * @route   GET /api/v1/explore/trending
 * @desc    Get real trending hashtags and topics dynamically aggregated from posts
 * @access  Public
 */
export const getTrendingTopics = asyncHandler(async (_req, res) => {
  // Aggregate tags from all recent posts in the last 14 days
  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

  // 1. Tag array aggregation
  const tagAggregations = await Post.aggregate([
    { $match: { createdAt: { $gte: fourteenDaysAgo } } },
    { $unwind: '$tags' },
    { $group: { _id: { $toLower: '$tags' }, count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 10 },
  ]);

  let trending = tagAggregations.map((t, idx) => {
    const rawTag = t._id.startsWith('#') ? t._id : `#${t._id}`;
    return {
      rank: `#${idx + 1}`,
      tag: rawTag,
      title: `Trending discussion around ${rawTag}`,
      count: `${t.count} ${t.count === 1 ? 'Post' : 'Posts'}`,
      delta: `+${Math.min(100, t.count * 15 + 10)}% activity`,
      category: 'Zeno • Trending',
    };
  });

  // 2. If fewer than 4 tags in tags array, scan post text for hashtag regex
  if (trending.length < 4) {
    const recentPosts = await Post.find({ createdAt: { $gte: fourteenDaysAgo } })
      .select('content')
      .limit(50)
      .lean();

    const tagCounts = {};
    const hashtagRegex = /#([a-zA-Z0-9_]{2,})/g;

    for (const post of recentPosts) {
      if (post.content) {
        let match;
        while ((match = hashtagRegex.exec(post.content)) !== null) {
          const matchedTag = `#${match[1].toLowerCase()}`;
          tagCounts[matchedTag] = (tagCounts[matchedTag] || 0) + 1;
        }
      }
    }

    const regexTags = Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    for (const [tag, count] of regexTags) {
      if (!trending.some((item) => item.tag.toLowerCase() === tag.toLowerCase())) {
        trending.push({
          rank: `#${trending.length + 1}`,
          tag,
          title: `Active discussion on ${tag}`,
          count: `${count} ${count === 1 ? 'Post' : 'Posts'}`,
          delta: `+${Math.min(100, count * 15 + 10)}% activity`,
          category: 'Community • Active',
        });
      }
    }
  }

  return res
    .status(200)
    .json(new ApiResponse(200, trending, 'Trending topics fetched successfully'));
});

/**
 * @route   GET /api/v1/explore/creators
 * @desc    Get real featured creators on Zeno (with live follow status)
 * @access  Public (Optionally Authenticated)
 */
export const getFeaturedCreators = asyncHandler(async (req, res) => {
  // Purge any legacy dummy seed users
  await User.deleteMany({ clerkId: { $regex: /^seed_/ } });

  const currentUser = await getAuthUserOptional(req);

  // Fetch real users from database
  const creators = await User.find({
    clerkId: { $not: { $regex: /^seed_/ } },
    ...(currentUser ? { _id: { $ne: currentUser._id } } : {}),
  })
    .sort({ followersCount: -1, createdAt: -1 })
    .limit(9)
    .select('fullName username avatar bio followersCount isVerified');

  let followedSet = new Set();
  if (currentUser && creators.length > 0) {
    const follows = await Follow.find({
      follower: currentUser._id,
      following: { $in: creators.map((c) => c._id) },
    }).select('following');
    followedSet = new Set(follows.map((f) => f.following.toString()));
  }

  const formattedCreators = creators.map((c) => ({
    _id: c._id,
    id: c._id,
    name: c.fullName || c.username,
    fullName: c.fullName || c.username,
    username: c.username,
    handle: `@${c.username}`,
    avatar: c.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    bio: c.bio || 'Creator on Zeno platform.',
    followersCount: c.followersCount || 0,
    followers: `${c.followersCount || 0} followers`,
    isVerified: Boolean(c.isVerified),
    isFollowing: followedSet.has(c._id.toString()),
  }));

  return res
    .status(200)
    .json(new ApiResponse(200, formattedCreators, 'Featured creators fetched successfully'));
});

/**
 * @route   GET /api/v1/explore/posts
 * @desc    Get posts filtered by category or tag for the Explore feed
 * @access  Public (Optionally Authenticated)
 */
export const getExplorePosts = asyncHandler(async (req, res) => {
  const { category = 'All', tag, page = 1, limit = 20 } = req.query;
  const currentUser = await getAuthUserOptional(req);

  const query = {};

  if (tag) {
    const cleanTag = tag.replace('#', '').toLowerCase();
    query.$or = [
      { tags: cleanTag },
      { content: { $regex: new RegExp(`#?${cleanTag}`, 'i') } },
    ];
  } else if (category && category !== 'All' && category !== 'Trending') {
    const categoryKeywords = {
      'Design & UX': /design|ux|ui|figma|obsidian|interface|typography|layout/i,
      'AI Swarms': /ai|swarm|agent|llm|intelligence|pipeline|model/i,
      'Spatial Web': /spatial|3d|depth|viewport|oled|interconnect/i,
      'Hardware': /hardware|silicon|chip|node|quantum|optical|gpu/i,
      'Audio Labs': /audio|sound|wave|acoustic|frequency|music|signal/i,
    };

    const matcher = categoryKeywords[category] || new RegExp(category, 'i');
    query.$or = [
      { tags: { $regex: matcher } },
      { content: { $regex: matcher } },
    ];
  }

  let sortOption = { createdAt: -1 };
  if (category === 'Trending') {
    sortOption = { commentsCount: -1, likesCount: -1, createdAt: -1 };
  }

  const skip = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);

  const posts = await Post.find(query)
    .sort(sortOption)
    .skip(skip)
    .limit(parseInt(limit, 10))
    .populate('author', 'fullName username avatar bio isVerified clerkId')
    .lean();

  const formattedPosts = posts.map((post) => {
    const userLikes = Array.isArray(post.likes) ? post.likes.map((id) => id.toString()) : [];
    const userBookmarks = Array.isArray(post.bookmarks) ? post.bookmarks.map((id) => id.toString()) : [];
    const userReposts = Array.isArray(post.reposts) ? post.reposts.map((id) => id.toString()) : [];

    const isLiked = currentUser ? userLikes.includes(currentUser._id.toString()) : false;
    const isBookmarked = currentUser ? userBookmarks.includes(currentUser._id.toString()) : false;
    const isReposted = currentUser ? userReposts.includes(currentUser._id.toString()) : false;

    // Calculate poll votes info if poll is present
    let pollData = null;
    if (post.poll && post.poll.question && post.poll.options?.length > 0) {
      const totalVotes = post.poll.options.reduce((sum, opt) => sum + (opt.votes?.length || 0), 0);
      let userVotedOptionIndex = -1;

      const options = post.poll.options.map((opt, idx) => {
        const optVotes = opt.votes || [];
        if (currentUser && optVotes.some((id) => id.toString() === currentUser._id.toString())) {
          userVotedOptionIndex = idx;
        }
        const count = optVotes.length;
        const percentage = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
        return {
          text: opt.text,
          votesCount: count,
          percentage,
        };
      });

      pollData = {
        question: post.poll.question,
        options,
        totalVotes,
        userVotedOptionIndex,
      };
    }

    return {
      ...post,
      likesCount: userLikes.length,
      bookmarksCount: userBookmarks.length,
      repostsCount: userReposts.length,
      isLiked,
      isBookmarked,
      isReposted,
      poll: pollData,
    };
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        posts: formattedPosts,
        page: parseInt(page, 10),
        category,
        tag: tag || null,
      },
      'Explore posts fetched successfully'
    )
  );
});

/**
 * @route   GET /api/v1/explore/hot-discussions
 * @desc    Get top engaging posts or active polls for Explore spotlight
 * @access  Public (Optionally Authenticated)
 */
export const getHotDiscussions = asyncHandler(async (req, res) => {
  const currentUser = await getAuthUserOptional(req);

  // 1. Look for top post with a poll or highest interaction
  let hotPost = await Post.findOne({
    'poll.question': { $exists: true, $ne: '' },
  })
    .sort({ commentsCount: -1, createdAt: -1 })
    .populate('author', 'fullName username avatar bio isVerified')
    .lean();

  if (!hotPost) {
    hotPost = await Post.findOne({})
      .sort({ commentsCount: -1, likesCount: -1, createdAt: -1 })
      .populate('author', 'fullName username avatar bio isVerified')
      .lean();
  }

  if (!hotPost) {
    return res.status(200).json(new ApiResponse(200, null, 'No discussions available yet'));
  }

  const userLikes = Array.isArray(hotPost.likes) ? hotPost.likes.map((id) => id.toString()) : [];
  const isLiked = currentUser ? userLikes.includes(currentUser._id.toString()) : false;

  let pollData = null;
  if (hotPost.poll && hotPost.poll.question && hotPost.poll.options?.length > 0) {
    const totalVotes = hotPost.poll.options.reduce((sum, opt) => sum + (opt.votes?.length || 0), 0);
    let userVotedOptionIndex = -1;

    const options = hotPost.poll.options.map((opt, idx) => {
      const optVotes = opt.votes || [];
      if (currentUser && optVotes.some((id) => id.toString() === currentUser._id.toString())) {
        userVotedOptionIndex = idx;
      }
      const count = optVotes.length;
      const percentage = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
      return {
        text: opt.text,
        votesCount: count,
        percentage,
      };
    });

    pollData = {
      question: hotPost.poll.question,
      options,
      totalVotes,
      userVotedOptionIndex,
    };
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        ...hotPost,
        likesCount: userLikes.length,
        isLiked,
        poll: pollData,
      },
      'Hot discussion post fetched successfully'
    )
  );
});

/**
 * @route   GET /api/v1/explore/spaces
 * @desc    Get live Zeno spaces & community rooms
 * @access  Public
 */
export const getLiveSpaces = asyncHandler(async (_req, res) => {
  // Pull real creators from DB to serve as live hosts if available
  const activeHosts = await User.find({ clerkId: { $not: { $regex: /^seed_/ } } })
    .limit(3)
    .select('fullName username avatar')
    .lean();

  const defaultHosts =
    activeHosts.length > 0
      ? activeHosts.map((h) => ({
          name: h.fullName || h.username,
          avatar: h.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120',
        }))
      : [
          { name: 'Zeno Host', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120' },
        ];

  const spaces = [
    {
      id: 'space-spatial-web',
      title: 'Future of Spatial Web Interfaces in 2026',
      category: 'Design & Engineering',
      listenersCount: 428,
      status: 'LIVE',
      hosts: defaultHosts,
      description: 'Discussing multi-agent interaction and high-contrast obsidian depth models on Zeno.',
    },
    {
      id: 'space-swarm-pipelines',
      title: 'Multi-Agent Autonomous Pipeline Debugging',
      category: 'AI Swarms',
      listenersCount: 194,
      status: 'LIVE',
      hosts: defaultHosts.slice(0, 1),
      description: 'Live performance comparisons of distributed model inference on modern GPUs.',
    },
  ];

  return res.status(200).json(new ApiResponse(200, spaces, 'Live spaces fetched successfully'));
});

/**
 * @route   GET /api/v1/explore/moments
 * @desc    Get live moments / user stories
 * @access  Public
 */
export const getMoments = asyncHandler(async (_req, res) => {
  return res.status(200).json(new ApiResponse(200, [], 'Moments fetched successfully'));
});
