import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useAuth } from '../../hooks/CustomLoginHook.jsx';
import { SparklesIcon } from '../../components/ui/Icons.jsx';
import TiptapEditor from '../../components/editor/TiptapEditor.jsx';
import {
  fetchFeedPosts,
  createPost,
  toggleLikePost,
  toggleRepostPost,
  toggleBookmarkPost,
} from '../../features/post/postSlice.js';
import {
  fetchMoments,
  createMoment,
  viewMoment,
  fetchTrending,
  fetchWhoToFollow,
  fetchLiveSpaces,
  toggleFollow,
} from '../../features/explore/exploreSlice.js';

const fallbackMoments = [
  { id: 1, name: 'Your Story', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80', isUser: true },
  { id: 2, name: 'elena_ai', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80', live: true },
  { id: 3, name: 'keej_ux', avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80' },
  { id: 4, name: 'sarah_v', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80' },
  { id: 5, name: 'dev_mar...', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80' },
  { id: 6, name: 'hologram', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80' },
  { id: 7, name: 'tata.code', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80' },
];

const fallbackTrends = [
  { category: 'Technology • Trending', tag: '#AIRevolution', count: '48.2k Posts' },
  { category: 'Design Tools • Hot', tag: '#FigmaUpdate', count: '12.8k Posts' },
  { category: 'Frameworks • Ecosystem', tag: '#NextJS16', count: '9.4k Posts' },
  { category: 'Hardware • Architecture', tag: '#QuantumSilicon', count: '6.1k Posts' },
];

const Home = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user, getToken } = useAuth();

  const { profile } = useSelector((state) => state.user);
  const { posts, isLoading, isPublishing } = useSelector((state) => state.posts);
  const {
    moments = [],
    trending = [],
    whoToFollow = [],
    spaces = [],
    followedUsers = {},
  } = useSelector((state) => state.explore);

  const [activeTab, setActiveTab] = useState('For You');
  const [postContent, setPostContent] = useState('');
  const [homeEditor, setHomeEditor] = useState(null);

  // Moments interaction states
  const [activeMomentStory, setActiveMomentStory] = useState(null);
  const [isCreatingMoment, setIsCreatingMoment] = useState(false);
  const [momentMediaUrl, setMomentMediaUrl] = useState('');
  const [momentCaption, setMomentCaption] = useState('');
  const [isUploadingMoment, setIsUploadingMoment] = useState(false);

  // Fetch feed and widgets on load or tab change
  useEffect(() => {
    let isMounted = true;
    const loadFeedData = async () => {
      let token = null;
      try {
        token = await getToken();
      } catch {
        // Unauthenticated visitor
      }
      if (isMounted) {
        dispatch(fetchFeedPosts({ token, tab: activeTab }));
        dispatch(fetchMoments(token));
        dispatch(fetchTrending());
        dispatch(fetchWhoToFollow(token));
        dispatch(fetchLiveSpaces());
      }
    };
    loadFeedData();
    return () => {
      isMounted = false;
    };
  }, [dispatch, getToken, activeTab]);

  const handleOpenMoment = (item) => {
    if (item.isUser && (!item.moments || item.moments.length === 0)) {
      setIsCreatingMoment(true);
    } else {
      setActiveMomentStory(item);
      const firstMoment = item.moments?.[0];
      if (firstMoment?._id) {
        getToken().then((token) => {
          if (token) dispatch(viewMoment({ token, id: firstMoment._id }));
        });
      }
    }
  };

  const handlePostMomentSubmit = async (e) => {
    e.preventDefault();
    if (!momentMediaUrl.trim()) return;

    setIsUploadingMoment(true);
    try {
      const token = await getToken();
      if (!token) {
        navigate('/login');
        return;
      }

      await dispatch(
        createMoment({
          token,
          momentData: {
            mediaUrl: momentMediaUrl.trim(),
            caption: momentCaption.trim(),
          },
        })
      ).unwrap();

      setMomentMediaUrl('');
      setMomentCaption('');
      setIsCreatingMoment(false);
      dispatch(fetchMoments(token));
    } catch (err) {
      console.error('Error posting moment:', err);
    } finally {
      setIsUploadingMoment(false);
    }
  };

  const handleCreatePost = async () => {
    if (!postContent.trim()) return;
    try {
      const token = await getToken();
      await dispatch(
        createPost({
          token,
          postData: {
            content: postContent,
          },
        })
      ).unwrap();

      homeEditor?.commands.clearContent();
      setPostContent('');
    } catch (err) {
      console.error('Failed to publish post:', err);
    }
  };

  const handleLike = async (postId) => {
    try {
      const token = await getToken();
      if (!token) return navigate('/login');
      dispatch(toggleLikePost({ token, postId, currentUserId: profile?._id }));
    } catch (err) {
      console.error('Error liking post:', err);
    }
  };

  const handleRepost = async (postId) => {
    try {
      const token = await getToken();
      if (!token) return navigate('/login');
      dispatch(toggleRepostPost({ token, postId, currentUserId: profile?._id }));
    } catch (err) {
      console.error('Error reposting:', err);
    }
  };

  const handleBookmark = async (postId) => {
    try {
      const token = await getToken();
      if (!token) return navigate('/login');
      dispatch(toggleBookmarkPost({ token, postId, currentUserId: profile?._id }));
    } catch (err) {
      console.error('Error bookmarking:', err);
    }
  };

  const handleToggleFollow = async (targetId) => {
    try {
      const token = await getToken();
      if (!token) return navigate('/login');
      dispatch(toggleFollow({ token, targetId }));
    } catch (err) {
      console.error('Error following user:', err);
    }
  };

  const firstName = profile?.fullName?.split(' ')[0] || user?.firstName || 'Creator';
  const displayMoments = moments.length > 0 ? moments : fallbackMoments;
  const displayTrends = trending.length > 0 ? trending : fallbackTrends;
  const activeSpace = spaces[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start w-full min-w-0 max-w-full">
      {/* Center Feed Column */}
      <div className="lg:col-span-8 flex flex-col gap-4 sm:gap-6 min-w-0 w-full">
        {/* Moments Bar */}
        <section className="bg-zinc-900/40 border border-white/5 rounded-xl sm:rounded-2xl p-3 sm:p-4 backdrop-blur-md min-w-0 w-full overflow-hidden">
          <div className="flex items-center justify-between mb-2.5 px-0.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-white uppercase tracking-wider">Moments</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                LIVE
              </span>
            </div>
            <Link to="/explore" className="text-xs text-zinc-400 hover:text-white transition cursor-pointer">
              Archive &gt;
            </Link>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto pb-2 scrollbar-none w-full min-w-0 -mx-1 px-1">
            {displayMoments.map((item) => (
              <div
                key={item.id || item._id}
                onClick={() => handleOpenMoment(item)}
                className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
              >
                <div className="relative">
                  <div className={`p-0.5 rounded-full transition-transform duration-200 group-hover:scale-105 ${
                    item.live 
                      ? 'bg-gradient-to-tr from-pink-500 via-indigo-500 to-purple-500' 
                      : item.moments && item.moments.length > 0 && item.hasUnviewed
                      ? 'bg-gradient-to-tr from-cyan-500 via-indigo-500 to-purple-500'
                      : 'bg-zinc-800 border border-white/10'
                  }`}>
                    <img
                      src={item.avatar}
                      alt={item.name}
                      className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover ring-2 ring-[#0B0C10]"
                    />
                  </div>
                  {item.isUser && (!item.moments || item.moments.length === 0) && (
                    <span className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-indigo-600 border-2 border-[#0B0C10] flex items-center justify-center text-white text-[11px] font-bold">
                      +
                    </span>
                  )}
                  {item.live && (
                    <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-1.5 py-0.2 rounded text-[9px] font-bold bg-rose-600 text-white shadow-xs">
                      LIVE
                    </span>
                  )}
                </div>
                <span className="text-[10px] sm:text-[11px] text-zinc-400 group-hover:text-zinc-200 transition truncate max-w-[56px] sm:max-w-[64px] text-center">
                  {item.name}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Post Composer Card */}
        <section className="bg-zinc-900/60 border border-white/5 rounded-xl sm:rounded-2xl p-3.5 sm:p-4 shadow-xl backdrop-blur-md min-w-0 w-full">
          <div className="flex gap-2.5 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-xs sm:text-sm shrink-0 overflow-hidden">
              {profile?.avatar || user?.imageUrl ? (
                <img src={profile?.avatar || user.imageUrl} alt="" className="w-full h-full rounded-full object-cover" />
              ) : (
                firstName.charAt(0)
              )}
            </div>

            <div className="flex-1 min-w-0">
              <TiptapEditor
                placeholder={`What are you building on Zeno, ${firstName}?`}
                showToolbar={false}
                minHeight="min-h-[60px]"
                onEditorReady={(editor) => setHomeEditor(editor)}
                onChange={({ text }) => setPostContent(text)}
              />

              <div className="mt-2.5 pt-2.5 sm:mt-3 sm:pt-3 border-t border-white/5 flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-3 sm:gap-4 text-xs text-zinc-400">
                  <button
                    type="button"
                    onClick={() => navigate('/create')}
                    className="hover:text-indigo-400 transition flex items-center gap-1 cursor-pointer"
                  >
                    <span>🖼️</span> <span className="hidden sm:inline">Media</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/create')}
                    className="hover:text-indigo-400 transition flex items-center gap-1 cursor-pointer"
                  >
                    <span>📊</span> <span className="hidden sm:inline">Poll</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/create')}
                    className="hover:text-indigo-400 transition flex items-center gap-1 cursor-pointer"
                  >
                    <span>⚡</span> <span className="hidden sm:inline">Zeno</span>
                  </button>
                </div>

                <div className="flex items-center gap-2.5 sm:gap-3 ml-auto">
                  <span className="text-[11px] sm:text-xs text-zinc-500 font-mono">
                    {280 - postContent.length}
                  </span>
                  <button
                    type="button"
                    disabled={isPublishing || !postContent.trim()}
                    onClick={handleCreatePost}
                    className="px-4 sm:px-5 py-1.5 sm:py-2 rounded-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:hover:bg-indigo-600 text-white text-xs font-semibold tracking-wide shadow-md shadow-indigo-600/30 active:scale-95 transition cursor-pointer flex items-center gap-1.5"
                  >
                    {isPublishing ? 'Posting...' : 'Post ⚡'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feed Filter Tabs */}
        <div className="flex items-center justify-between border-b border-white/5 pb-2 min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            {['For You', 'Following', 'Communities'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3 sm:px-4 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                  activeTab === tab
                    ? 'bg-zinc-800 text-white border border-white/10'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              getToken().then((token) => dispatch(fetchFeedPosts({ token, tab: activeTab })));
            }}
            className="text-zinc-400 hover:text-white p-1 cursor-pointer"
            aria-label="Refresh feed"
            title="Refresh feed"
          >
            <SparklesIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Posts Feed */}
        {isLoading && posts.length === 0 ? (
          <div className="flex items-center justify-center p-12 text-zinc-500 text-xs gap-2">
            <span className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <span>Loading obsidian feed...</span>
          </div>
        ) : posts.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-10 sm:p-14 text-center rounded-2xl bg-zinc-900/30 border border-white/5 backdrop-blur-md">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-xl text-indigo-400 mb-3 shadow-lg shadow-indigo-500/10">
              ⚡
            </div>
            <h3 className="text-sm sm:text-base font-semibold text-white">No posts in feed yet</h3>
            <p className="text-xs text-zinc-400 mt-1 max-w-sm leading-relaxed">
              Be the first to share your workspace updates, architecture thoughts, or design insights on Zeno.
            </p>
          </div>
        ) : (
          posts.map((post) => {
            const author = post.author || {};
            const isLiked = profile?._id && Array.isArray(post.likes) && post.likes.includes(profile._id);
            const isReposted = profile?._id && Array.isArray(post.reposts) && post.reposts.includes(profile._id);
            const isBookmarked = profile?._id && Array.isArray(post.bookmarks) && post.bookmarks.includes(profile._id);

            return (
              <article
                key={post._id}
                className="bg-zinc-900/50 border border-white/5 rounded-xl sm:rounded-2xl p-3.5 sm:p-5 shadow-xl backdrop-blur-md flex flex-col gap-3.5 sm:gap-4 min-w-0 w-full"
              >
                <div className="flex items-center justify-between min-w-0">
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <img
                      src={author.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                      alt={author.fullName || 'User'}
                      className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover ring-1 ring-white/10 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-semibold text-white truncate">
                          {author.fullName || author.username || 'Creator'}
                        </span>
                        <span className="text-[11px] sm:text-xs text-zinc-500 truncate">
                          @{author.username || 'zeno_user'} • {new Date(post.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      {author.bio && (
                        <p className="text-[10px] sm:text-[11px] text-indigo-400 font-medium truncate">
                          {author.bio}
                        </p>
                      )}
                    </div>
                  </div>
                  <button type="button" className="text-zinc-500 hover:text-zinc-300 p-1">•••</button>
                </div>

                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed wrap-break-words">
                  {post.content}
                </p>

                {post.tags && post.tags.length > 0 && (
                  <div className="flex items-center gap-2 flex-wrap text-xs text-indigo-400 font-medium">
                    {post.tags.map((tag) => (
                      <span
                        key={tag}
                        onClick={() => navigate(`/search?q=${encodeURIComponent(tag)}`)}
                        className="cursor-pointer hover:underline"
                      >
                        {tag.startsWith('#') ? tag : `#${tag}`}
                      </span>
                    ))}
                  </div>
                )}

                {post.media && post.media.length > 0 && (
                  <div className="rounded-xl overflow-hidden border border-white/5 relative group min-w-0 w-full">
                    <img
                      src={post.media[0].url}
                      alt="Post media"
                      className="w-full h-48 sm:h-72 object-cover"
                    />
                  </div>
                )}

                {/* Poll render if attached */}
                {post.poll && post.poll.options && (
                  <div className="p-3.5 rounded-xl bg-zinc-800/40 border border-white/5 flex flex-col gap-2">
                    <span className="text-xs font-semibold text-zinc-200">
                      {post.poll.question || 'Poll'}
                    </span>
                    {post.poll.options.map((opt, idx) => (
                      <div
                        key={idx}
                        className="p-2 rounded-lg bg-zinc-900 border border-white/5 text-xs text-zinc-300 flex items-center justify-between"
                      >
                        <span>{opt.text}</span>
                        <span className="text-zinc-500 font-mono text-[11px]">
                          {opt.votes?.length || 0} votes
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Interaction Footer */}
                <div className="flex items-center justify-between pt-2 border-t border-white/5 text-xs text-zinc-400 min-w-0">
                  <div className="flex items-center gap-3.5 sm:gap-6">
                    <button
                      type="button"
                      onClick={() => handleLike(post._id)}
                      className={`transition flex items-center gap-1 cursor-pointer ${
                        isLiked ? 'text-rose-400 font-semibold' : 'hover:text-rose-400'
                      }`}
                    >
                      <span>{isLiked ? '❤️' : '🤍'}</span>{' '}
                      <span>{post.likesCount ?? post.likes?.length ?? 0}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/posts/${post._id}`)}
                      className="hover:text-indigo-400 transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>💬</span> <span>{post.commentsCount ?? 0}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRepost(post._id)}
                      className={`transition flex items-center gap-1 cursor-pointer ${
                        isReposted ? 'text-emerald-400 font-semibold' : 'hover:text-emerald-400'
                      }`}
                    >
                      <span>🔁</span> <span>{post.repostsCount ?? post.reposts?.length ?? 0}</span>
                    </button>
                    <span className="text-zinc-500 hidden sm:flex items-center gap-1">
                      <span>👁️</span> <span>{post.viewsCount ?? 1}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-3 sm:gap-4">
                    <button
                      type="button"
                      onClick={() => handleBookmark(post._id)}
                      className={`transition cursor-pointer ${
                        isBookmarked ? 'text-amber-400' : 'hover:text-zinc-200'
                      }`}
                      aria-label="Bookmark"
                    >
                      {isBookmarked ? '🔖' : '🏷️'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Right Column / Widgets */}
      <aside className="lg:col-span-4 flex flex-col gap-4 sm:gap-6 min-w-0 w-full">
        {/* Zeno Spaces Card */}
        {activeSpace && (
          <div className="bg-zinc-900/50 border border-white/5 rounded-xl sm:rounded-2xl p-4 sm:p-5 shadow-lg backdrop-blur-md min-w-0 w-full">
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">Zeno Spaces</h3>
              </div>
              <span className="text-[10px] font-semibold text-rose-400 px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/20">
                {activeSpace.status || 'ACTIVE'}
              </span>
            </div>

            <div className="bg-zinc-800/40 border border-white/5 rounded-xl p-3.5 sm:p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-wider font-semibold text-indigo-400">
                  {activeSpace.category || 'Design & Engineering'}
                </span>
                <span className="text-xs text-zinc-400 flex items-center gap-1">
                  🎧 {activeSpace.listenersCount || 428} listening
                </span>
              </div>

              <h4 className="text-sm font-semibold text-white leading-snug">
                {activeSpace.title}
              </h4>

              <div className="flex items-center justify-between pt-2">
                <div className="flex -space-x-2">
                  <div className="w-6 h-6 rounded-full bg-indigo-500 border-2 border-zinc-900" />
                  <div className="w-6 h-6 rounded-full bg-purple-500 border-2 border-zinc-900" />
                  <div className="w-6 h-6 rounded-full bg-pink-500 border-2 border-zinc-900" />
                </div>

                <Link
                  to="/explore"
                  className="px-3.5 py-1.5 rounded-full bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 text-xs font-semibold transition cursor-pointer"
                >
                  Tune In 🎧
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Trends For You */}
        <div className="bg-zinc-900/50 border border-white/5 rounded-xl sm:rounded-2xl p-4 sm:p-5 shadow-lg backdrop-blur-md min-w-0 w-full">
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Trends for You</h3>
            <span className="text-zinc-500 hover:text-zinc-300 cursor-pointer">⚙️</span>
          </div>

          <div className="flex flex-col gap-3.5 sm:gap-4">
            {displayTrends.map((item) => (
              <div
                key={item.tag}
                onClick={() => navigate(`/search?q=${encodeURIComponent(item.tag)}`)}
                className="flex items-start justify-between cursor-pointer group"
              >
                <div>
                  <span className="text-[11px] text-zinc-500">{item.category || 'Trending'}</span>
                  <p className="text-sm font-semibold text-zinc-200 group-hover:text-indigo-400 transition">
                    {item.tag}
                  </p>
                  <span className="text-[11px] text-zinc-500">{item.count}</span>
                </div>
                <span className="text-zinc-600 hover:text-zinc-400 text-xs">•••</span>
              </div>
            ))}
          </div>

          <Link
            to="/explore"
            className="w-full mt-3 sm:mt-4 pt-3 border-t border-white/5 text-xs text-indigo-400 hover:text-indigo-300 font-medium text-center transition cursor-pointer block"
          >
            Show more trends
          </Link>
        </div>

        {/* Who To Follow */}
        {whoToFollow.length > 0 && (
          <div className="bg-zinc-900/50 border border-white/5 rounded-xl sm:rounded-2xl p-4 sm:p-5 shadow-lg backdrop-blur-md min-w-0 w-full">
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Who to Follow</h3>
              <span className="text-zinc-500 hover:text-zinc-300 text-xs cursor-pointer">🔄</span>
            </div>

            <div className="flex flex-col gap-3">
              {whoToFollow.map((person) => {
                const isFollowed = followedUsers[person.username] || followedUsers[person._id];
                return (
                  <div key={person.username || person._id} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={person.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120'}
                        alt={person.fullName}
                        className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">{person.fullName}</p>
                        <p className="text-[11px] text-zinc-500 truncate">@{person.username}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleFollow(person.username || person._id)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition shrink-0 cursor-pointer ${
                        isFollowed
                          ? 'bg-zinc-800 text-zinc-300'
                          : 'bg-white text-zinc-950 hover:bg-zinc-200'
                      }`}
                    >
                      {isFollowed ? 'Following' : 'Follow'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </aside>

      {/* Story Viewer Modal */}
      {activeMomentStory && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setActiveMomentStory(null)}
        >
          <div
            className="relative w-full max-w-sm sm:max-w-md h-[560px] sm:h-[640px] bg-zinc-950 rounded-3xl overflow-hidden border border-white/10 shadow-2xl flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Progress & Header Bar */}
            <div className="absolute top-0 inset-x-0 p-4 bg-gradient-to-b from-black/80 via-black/40 to-transparent z-20 flex flex-col gap-3">
              {/* Progress bar */}
              <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden">
                <div className="h-full bg-white rounded-full w-full" />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <img
                    src={activeMomentStory.avatar}
                    alt={activeMomentStory.name}
                    className="w-9 h-9 rounded-full object-cover ring-2 ring-indigo-500"
                  />
                  <div>
                    <span className="text-xs font-semibold text-white">
                      {activeMomentStory.fullName || activeMomentStory.name}
                    </span>
                    <span className="text-[10px] text-zinc-400 block">
                      @{activeMomentStory.username || 'creator'} • 24h Moment
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveMomentStory(null)}
                  className="w-8 h-8 rounded-full bg-black/50 hover:bg-black/80 text-white flex items-center justify-center text-xs cursor-pointer border border-white/10"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Media Image */}
            <div className="w-full h-full relative">
              <img
                src={
                  activeMomentStory.moments?.[0]?.mediaUrl ||
                  activeMomentStory.avatar ||
                  'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1000'
                }
                alt="Moment Story"
                className="w-full h-full object-cover"
              />
            </div>

            {/* Bottom Caption & Reply Bar */}
            <div className="absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-black/95 via-black/60 to-transparent z-20 flex flex-col gap-2.5">
              {activeMomentStory.moments?.[0]?.caption && (
                <p className="text-xs sm:text-sm text-zinc-100 font-medium leading-relaxed">
                  {activeMomentStory.moments[0].caption}
                </p>
              )}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder={`Reply to ${activeMomentStory.name}...`}
                  className="flex-1 bg-white/10 border border-white/15 rounded-full px-3.5 py-2 text-xs text-white placeholder-zinc-400 focus:outline-hidden focus:border-indigo-400 backdrop-blur-md"
                />
                <button
                  type="button"
                  onClick={() => setActiveMomentStory(null)}
                  className="px-3.5 py-2 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md cursor-pointer"
                >
                  Send
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Moment Modal */}
      {isCreatingMoment && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setIsCreatingMoment(false)}
        >
          <form
            onSubmit={handlePostMomentSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-zinc-900 border border-white/10 rounded-2xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-white tracking-tight">
                  Share a Moment
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                  24H
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsCreatingMoment(false)}
                className="text-zinc-500 hover:text-white text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Image or Media URL
              </label>
              <input
                type="text"
                required
                value={momentMediaUrl}
                onChange={(e) => setMomentMediaUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-hidden focus:border-indigo-500"
              />
            </div>

            {/* Quick Preset Image Selectors */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-zinc-500">Presets:</span>
              {[
                { label: 'Obsidian', url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1000' },
                { label: 'Spatial', url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=1000' },
                { label: 'Cyber', url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=1000' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setMomentMediaUrl(preset.url)}
                  className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-[10px] text-zinc-300 border border-white/5 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Caption (optional)
              </label>
              <textarea
                value={momentCaption}
                onChange={(e) => setMomentCaption(e.target.value)}
                rows={2}
                maxLength={280}
                placeholder="What's happening right now?"
                className="w-full bg-zinc-950 border border-white/10 rounded-xl p-3 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-hidden focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/5">
              <button
                type="button"
                onClick={() => setIsCreatingMoment(false)}
                className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isUploadingMoment || !momentMediaUrl.trim()}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-xs font-semibold text-white shadow-lg shadow-indigo-600/30 transition cursor-pointer flex items-center gap-1.5"
              >
                {isUploadingMoment ? 'Publishing...' : 'Share Moment ⚡'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Home;
