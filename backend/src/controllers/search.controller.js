import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { Post } from '../models/post.model.js';
import { User } from '../models/user.model.js';

/**
 * @route   GET /api/v1/search
 * @desc    Search posts, creators, media, and tags
 * @access  Public
 */
export const searchAll = asyncHandler(async (req, res) => {
  const { q = '', scope = 'Top', limit = 20 } = req.query;
  const cleanQ = q.trim();

  if (!cleanQ) {
    return res.status(200).json(
      new ApiResponse(
        200,
        {
          posts: [],
          creators: [],
          tags: [],
        },
        'Empty search query'
      )
    );
  }

  const regex = new RegExp(cleanQ.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const limitNum = parseInt(limit, 10);

  // 1. Search Creators
  const creatorsQuery = {
    $or: [{ username: regex }, { fullName: regex }, { bio: regex }],
  };

  // 2. Search Posts
  let postsQuery = {
    $or: [{ content: regex }, { tags: regex }],
  };

  if (scope === 'Media') {
    postsQuery = {
      $and: [
        { $or: [{ content: regex }, { tags: regex }] },
        { 'media.0': { $exists: true } },
      ],
    };
  } else if (scope === 'Tags') {
    const formattedTag = cleanQ.startsWith('#') ? cleanQ : `#${cleanQ}`;
    postsQuery = { tags: formattedTag.toLowerCase() };
  }

  let postsSort = { createdAt: -1 };
  if (scope === 'Top') {
    // Sort by likes count
    postsSort = { 'likes.length': -1, createdAt: -1 };
  }

  const [creators, posts] = await Promise.all([
    scope === 'Tags' || scope === 'Media'
      ? Promise.resolve([])
      : User.find(creatorsQuery)
          .limit(limitNum)
          .select('fullName username avatar bio followersCount isVerified')
          .lean(),
    scope === 'People'
      ? Promise.resolve([])
      : Post.find(postsQuery)
          .sort(postsSort)
          .limit(limitNum)
          .populate('author', 'fullName username avatar isVerified')
          .lean(),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        query: cleanQ,
        scope,
        creators,
        posts,
      },
      'Search results retrieved successfully'
    )
  );
});
