import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useAuth } from '../../hooks/CustomLoginHook.jsx';
import {
  fetchTrending,
  fetchFeaturedCreators,
  fetchLiveSpaces,
  fetchExplorePosts,
  fetchHotDiscussions,
  toggleFollow,
} from '../../features/explore/exploreSlice.js';
import {
  toggleLikePost,
  toggleBookmarkPost,
  toggleRepostPost,
  votePoll,
} from '../../features/post/postSlice.js';
import {
  SparklesIcon,
  HeartIcon,
  RepeatIcon,
  BookmarkIcon,
  CheckBadgeIcon,
} from '../../components/ui/Icons.jsx';

const categories = [
  'All',
  'Trending',
  'Design & UX',
  'AI Swarms',
  'Spatial Web',
  'Hardware',
  'Audio Labs',
];

const Explore = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { getToken } = useAuth();
  const { profile } = useSelector((state) => state.user);

  const {
    trending = [],
    creators = [],
    spaces = [],
    explorePosts = [],
    hotDiscussion = null,
    followedUsers = {},
    isPostsLoading = false,
  } = useSelector((state) => state.explore);

  const [activeCategory, setActiveCategory] = useState('All');

  // Load backend explore data on mount and category change
  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      let token = null;
      try {
        token = await getToken();
      } catch {
        // Unauthenticated visitor
      }
      if (isMounted) {
        dispatch(fetchTrending());
        dispatch(fetchFeaturedCreators(token));
        dispatch(fetchLiveSpaces());
        dispatch(fetchHotDiscussions(token));
        dispatch(fetchExplorePosts({ token, category: activeCategory }));
      }
    };
    loadData();
    return () => {
      isMounted = false;
    };
  }, [dispatch, getToken, activeCategory]);

  const handleToggleFollow = async (creator) => {
    const targetKey = creator.username || creator._id;
    try {
      const token = await getToken();
      if (!token) return navigate('/login');
      dispatch(toggleFollow({ token, targetId: targetKey }));
    } catch (err) {
      console.error('Error toggling follow:', err);
    }
  };

  const handleLike = async (postId) => {
    try {
      const token = await getToken();
      if (!token) return navigate('/login');
      await dispatch(toggleLikePost({ token, postId, currentUserId: profile?._id })).unwrap();
      dispatch(fetchExplorePosts({ token, category: activeCategory }));
      dispatch(fetchHotDiscussions(token));
    } catch (err) {
      console.error('Error liking post:', err);
    }
  };

  const handleBookmark = async (postId) => {
    try {
      const token = await getToken();
      if (!token) return navigate('/login');
      await dispatch(toggleBookmarkPost({ token, postId, currentUserId: profile?._id })).unwrap();
      dispatch(fetchExplorePosts({ token, category: activeCategory }));
    } catch (err) {
      console.error('Error bookmarking post:', err);
    }
  };

  const handleRepost = async (postId) => {
    try {
      const token = await getToken();
      if (!token) return navigate('/login');
      await dispatch(toggleRepostPost({ token, postId, currentUserId: profile?._id })).unwrap();
      dispatch(fetchExplorePosts({ token, category: activeCategory }));
    } catch (err) {
      console.error('Error reposting post:', err);
    }
  };

  const handleVote = async (postId, optionIndex) => {
    try {
      const token = await getToken();
      if (!token) return navigate('/login');
      await dispatch(votePoll({ token, postId, optionIndex, currentUserId: profile?._id })).unwrap();
      dispatch(fetchExplorePosts({ token, category: activeCategory }));
      dispatch(fetchHotDiscussions(token));
    } catch (err) {
      console.error('Error voting on poll:', err);
    }
  };

  const activeSpace = spaces[0];

  return (
    <div className="w-full flex flex-col gap-6 min-w-0">
      {/* Hero Spotlight Space Banner */}
      {activeSpace && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-950/80 via-purple-950/60 to-zinc-900 border border-indigo-500/20 p-5 sm:p-7 shadow-2xl backdrop-blur-md">
          <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 blur-3xl pointer-events-none rounded-full" />
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            <div className="flex flex-col gap-2 max-w-xl">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                <span className="text-[11px] font-bold text-rose-400 uppercase tracking-wider">
                  Live Zeno Space
                </span>
                <span className="text-xs text-zinc-400">
                  • {activeSpace.listenersCount || 428} listening right now
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-snug">
                {activeSpace.title}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-300">
                {activeSpace.description}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="flex -space-x-2.5">
                {activeSpace.hosts?.map((host, idx) => (
                  <img
                    key={idx}
                    src={host.avatar}
                    alt={host.name}
                    className="w-8 h-8 rounded-full border-2 border-zinc-900 object-cover"
                  />
                ))}
              </div>
              <button
                type="button"
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:brightness-110 active:scale-95 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition cursor-pointer"
              >
                Tune In 🎧
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none w-full min-w-0">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
              activeCategory === cat
                ? 'bg-zinc-800 text-white border border-white/10 shadow-xs'
                : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Trending Topics Grid */}
      <section className="flex flex-col gap-3 min-w-0">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <SparklesIcon className="w-4 h-4 text-indigo-400" />
            <span>Trending on Zeno</span>
          </h2>
          <span
            onClick={() => navigate('/search')}
            className="text-xs text-indigo-400 hover:text-indigo-300 cursor-pointer"
          >
            Explore all topics →
          </span>
        </div>

        {trending.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {trending.map((item) => (
              <div
                key={item.tag}
                onClick={() => navigate(`/search?q=${encodeURIComponent(item.tag)}`)}
                className="p-4 rounded-xl bg-zinc-900/50 hover:bg-zinc-900/80 border border-white/5 hover:border-indigo-500/30 transition-all duration-200 cursor-pointer group flex flex-col justify-between gap-3 shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-mono font-bold text-indigo-400">{item.rank}</span>
                    <span className="text-[10px] text-emerald-400 font-semibold">{item.delta}</span>
                  </div>
                  <h3 className="text-sm font-bold text-zinc-100 group-hover:text-indigo-300 transition">
                    {item.tag}
                  </h3>
                  <p className="text-xs text-zinc-400 line-clamp-2 mt-1 leading-snug">
                    {item.title}
                  </p>
                </div>
                <span className="text-[11px] text-zinc-500 font-medium">{item.count}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-5 rounded-xl bg-zinc-900/30 border border-white/5 text-center text-xs text-zinc-500">
            No trending tags right now. Add hashtags to your posts to spark trending topics.
          </div>
        )}
      </section>

      {/* Top Creators Spotlight Carousel/Grid */}
      <section className="flex flex-col gap-3 min-w-0">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider">
          Featured Creators
        </h2>

        {creators.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {creators.map((creator) => {
              const handleKey = (creator.handle || creator.username || '').replace('@', '');
              const isFollowed = followedUsers[handleKey] || creator.isFollowing;
              return (
                <div
                  key={creator._id || handleKey}
                  className="p-4 rounded-xl bg-zinc-900/50 border border-white/5 flex flex-col justify-between gap-4 shadow-lg backdrop-blur-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      onClick={() => navigate(`/profile/${handleKey}`)}
                      className="flex items-center gap-3 cursor-pointer group"
                    >
                      <img
                        src={creator.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'}
                        alt={creator.fullName || creator.username}
                        className="w-11 h-11 rounded-full object-cover ring-1 ring-white/10 group-hover:ring-indigo-500 transition"
                      />
                      <div>
                        <div className="flex items-center gap-1">
                          <span className="text-sm font-semibold text-white group-hover:text-indigo-300 transition">
                            {creator.fullName || creator.username}
                          </span>
                          {creator.isVerified && <CheckBadgeIcon className="w-3.5 h-3.5 text-indigo-400" />}
                        </div>
                        <span className="text-xs text-zinc-500">
                          {creator.handle || `@${creator.username}`}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleFollow(creator)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                        isFollowed
                          ? 'bg-zinc-800 text-zinc-300 hover:text-white border border-white/10'
                          : 'bg-white text-zinc-950 hover:bg-zinc-200'
                      }`}
                    >
                      {isFollowed ? 'Following' : 'Follow'}
                    </button>
                  </div>

                  <p className="text-xs text-zinc-300 line-clamp-2 leading-relaxed">
                    {creator.bio || 'Creator on Zeno platform.'}
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[11px] text-zinc-500">
                    <span>{creator.followers || `${creator.followersCount || 0} followers`}</span>
                    <span
                      onClick={() => navigate(`/profile/${handleKey}`)}
                      className="text-indigo-400 hover:underline cursor-pointer"
                    >
                      View profile
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-6 rounded-xl bg-zinc-900/30 border border-white/5 text-center text-xs text-zinc-500">
            No other creators registered yet. Share Zeno with fellow builders!
          </div>
        )}
      </section>

      {/* Curated Feed Highlight Card / Hot Discussion (Connected to Backend) */}
      {hotDiscussion && (
        <section className="flex flex-col gap-3 min-w-0">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <span>⚡ Hot Discussion</span>
          </h2>

          <div className="p-4 sm:p-5 rounded-2xl bg-zinc-900/40 border border-white/5 flex flex-col gap-3.5 shadow-xl">
            <div className="flex items-center justify-between">
              <div
                onClick={() => navigate(`/profile/${hotDiscussion.author?.username}`)}
                className="flex items-center gap-2.5 cursor-pointer"
              >
                <img
                  src={
                    hotDiscussion.author?.avatar ||
                    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120'
                  }
                  alt=""
                  className="w-9 h-9 rounded-full object-cover ring-1 ring-white/10"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs sm:text-sm font-semibold text-white">
                      {hotDiscussion.author?.fullName || hotDiscussion.author?.username || 'Creator'}
                    </span>
                    {hotDiscussion.author?.isVerified && (
                      <CheckBadgeIcon className="w-3.5 h-3.5 text-indigo-400" />
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500">
                    @{hotDiscussion.author?.username || 'zeno'}
                  </p>
                </div>
              </div>
            </div>

            <p className="text-sm text-zinc-200 leading-relaxed">
              {hotDiscussion.content}
            </p>

            {/* Render Poll If Present */}
            {hotDiscussion.poll && hotDiscussion.poll.options?.length > 0 && (
              <div className="p-3.5 rounded-xl bg-zinc-800/40 border border-white/5 flex flex-col gap-2.5">
                {hotDiscussion.poll.options.map((opt, idx) => (
                  <div
                    key={idx}
                    onClick={() => handleVote(hotDiscussion._id, idx)}
                    className="flex flex-col gap-1 cursor-pointer group"
                  >
                    <div className="flex items-center justify-between text-xs text-zinc-200">
                      <span className="group-hover:text-indigo-300 transition">
                        {opt.text}
                      </span>
                      <span className="font-bold font-mono text-indigo-400">
                        {opt.percentage}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-300"
                        style={{ width: `${opt.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
                <span className="text-[10px] text-zinc-500 self-end mt-1 font-mono">
                  {hotDiscussion.poll.totalVotes || 0} votes
                </span>
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-zinc-400 pt-2 border-t border-white/5">
              <div className="flex items-center gap-5">
                <button
                  type="button"
                  onClick={() => handleLike(hotDiscussion._id)}
                  className={`flex items-center gap-1.5 transition cursor-pointer ${
                    hotDiscussion.isLiked ? 'text-rose-400' : 'hover:text-rose-400'
                  }`}
                >
                  <HeartIcon className="w-4 h-4" filled={hotDiscussion.isLiked} />
                  <span>{hotDiscussion.likesCount || 0}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRepost(hotDiscussion._id)}
                  className={`flex items-center gap-1.5 transition cursor-pointer ${
                    hotDiscussion.isReposted ? 'text-indigo-400' : 'hover:text-indigo-400'
                  }`}
                >
                  <RepeatIcon className="w-4 h-4" />
                  <span>{hotDiscussion.repostsCount || 0}</span>
                </button>
                <span className="flex items-center gap-1.5">
                  💬 {hotDiscussion.commentsCount || 0}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleBookmark(hotDiscussion._id)}
                className={`transition cursor-pointer ${
                  hotDiscussion.isBookmarked ? 'text-amber-400' : 'hover:text-white'
                }`}
              >
                <BookmarkIcon className="w-4 h-4" filled={hotDiscussion.isBookmarked} />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Explore Posts Feed by Category */}
      <section className="flex flex-col gap-3 min-w-0">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <span>{activeCategory === 'All' ? 'Recent Explorations' : `${activeCategory} Feed`}</span>
          </h2>
          <span className="text-xs text-zinc-500 font-mono">
            {explorePosts.length} {explorePosts.length === 1 ? 'post' : 'posts'}
          </span>
        </div>

        {isPostsLoading ? (
          <div className="p-12 text-center text-xs text-zinc-500 flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <span>Loading explored posts...</span>
          </div>
        ) : explorePosts.length > 0 ? (
          <div className="flex flex-col gap-4">
            {explorePosts.map((post) => {
              const author = post.author || {};
              const authorName = author.fullName || author.username || 'Creator';
              const authorHandle = author.username ? `@${author.username}` : '@user';

              return (
                <article
                  key={post._id}
                  className="p-4 sm:p-5 rounded-2xl bg-zinc-900/40 hover:bg-zinc-900/60 border border-white/5 transition flex flex-col gap-3 shadow-lg"
                >
                  <div className="flex items-center justify-between">
                    <div
                      onClick={() => navigate(`/profile/${author.username}`)}
                      className="flex items-center gap-3 cursor-pointer group"
                    >
                      <img
                        src={author.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120'}
                        alt={authorName}
                        className="w-10 h-10 rounded-full object-cover ring-1 ring-white/10 group-hover:ring-indigo-500 transition"
                      />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-semibold text-white group-hover:text-indigo-300 transition">
                            {authorName}
                          </span>
                          {author.isVerified && (
                            <CheckBadgeIcon className="w-3.5 h-3.5 text-indigo-400" />
                          )}
                        </div>
                        <span className="text-xs text-zinc-500">{authorHandle}</span>
                      </div>
                    </div>
                    <span className="text-[11px] text-zinc-500">
                      {new Date(post.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>

                  <p className="text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap">
                    {post.content}
                  </p>

                  {/* Media Gallery if any */}
                  {post.media?.length > 0 && (
                    <div className="rounded-xl overflow-hidden border border-white/5 max-h-96">
                      <img
                        src={post.media[0].url}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  {/* Poll inside feed post */}
                  {post.poll && post.poll.options?.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-zinc-800/40 border border-white/5 flex flex-col gap-2.5">
                      <p className="text-xs font-semibold text-white">{post.poll.question}</p>
                      {post.poll.options.map((opt, idx) => (
                        <div
                          key={idx}
                          onClick={() => handleVote(post._id, idx)}
                          className="flex flex-col gap-1 cursor-pointer group"
                        >
                          <div className="flex items-center justify-between text-xs text-zinc-200">
                            <span className="group-hover:text-indigo-300 transition">
                              {opt.text}
                            </span>
                            <span className="font-bold font-mono text-indigo-400">
                              {opt.percentage}%
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
                              style={{ width: `${opt.percentage}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Action Bar */}
                  <div className="flex items-center justify-between text-xs text-zinc-400 pt-2 border-t border-white/5">
                    <div className="flex items-center gap-5">
                      <button
                        type="button"
                        onClick={() => handleLike(post._id)}
                        className={`flex items-center gap-1.5 transition cursor-pointer ${
                          post.isLiked ? 'text-rose-400' : 'hover:text-rose-400'
                        }`}
                      >
                        <HeartIcon className="w-4 h-4" filled={post.isLiked} />
                        <span>{post.likesCount || 0}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRepost(post._id)}
                        className={`flex items-center gap-1.5 transition cursor-pointer ${
                          post.isReposted ? 'text-indigo-400' : 'hover:text-indigo-400'
                        }`}
                      >
                        <RepeatIcon className="w-4 h-4" />
                        <span>{post.repostsCount || 0}</span>
                      </button>
                      <span className="flex items-center gap-1.5 text-zinc-400">
                        💬 {post.commentsCount || 0}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBookmark(post._id)}
                      className={`transition cursor-pointer ${
                        post.isBookmarked ? 'text-amber-400' : 'hover:text-white'
                      }`}
                    >
                      <BookmarkIcon className="w-4 h-4" filled={post.isBookmarked} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="p-8 rounded-2xl bg-zinc-900/30 border border-white/5 text-center flex flex-col items-center gap-2.5">
            <span className="text-2xl">🌌</span>
            <p className="text-xs font-semibold text-zinc-300">
              No posts found in &quot;{activeCategory}&quot;
            </p>
            <p className="text-[11px] text-zinc-500 max-w-sm">
              Be the first to publish a thought, architecture breakthrough, or demo in this space.
            </p>
            <button
              type="button"
              onClick={() => navigate('/create')}
              className="mt-1 px-4 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition cursor-pointer"
            >
              Create a Post ⚡
            </button>
          </div>
        )}
      </section>
    </div>
  );
};

export default Explore;
