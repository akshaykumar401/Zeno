import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useAuth } from '../../hooks/CustomLoginHook.jsx';
import {
  performSearch,
  addHistoryItem,
  removeHistoryItem,
  clearHistory,
} from '../../features/search/searchSlice.js';
import { toggleFollow } from '../../features/explore/exploreSlice.js';
import { toggleLikePost } from '../../features/post/postSlice.js';
import {
  SearchIcon,
  SparklesIcon,
  HeartIcon,
  CheckBadgeIcon,
  CloseIcon,
} from '../../components/ui/Icons.jsx';

const Search = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { getToken } = useAuth();

  const urlQuery = searchParams.get('q') || '';
  const [searchTerm, setSearchTerm] = useState(urlQuery);
  const [activeScope, setActiveScope] = useState('Top');

  const { results, history, isLoading } = useSelector((state) => state.search);
  const { followedUsers = {} } = useSelector((state) => state.explore);
  const { profile } = useSelector((state) => state.user);

  useEffect(() => {
    if (urlQuery) {
      dispatch(performSearch({ query: urlQuery, scope: activeScope }));
      dispatch(addHistoryItem(urlQuery));
    }
  }, [urlQuery, activeScope, dispatch]);

  const handleSearchSubmit = (e) => {
    e?.preventDefault();
    if (searchTerm.trim()) {
      setSearchParams({ q: searchTerm.trim() });
      dispatch(performSearch({ query: searchTerm.trim(), scope: activeScope }));
      dispatch(addHistoryItem(searchTerm.trim()));
    }
  };

  const handleSelectHistory = (item) => {
    setSearchTerm(item);
    setSearchParams({ q: item });
    dispatch(performSearch({ query: item, scope: activeScope }));
  };

  const handleToggleFollow = async (handle) => {
    try {
      const token = await getToken();
      if (!token) return navigate('/login');
      dispatch(toggleFollow({ token, targetId: handle.replace('@', '') }));
    } catch (err) {
      console.error('Error toggling follow:', err);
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

  const creators = results?.creators || [];
  const posts = results?.posts || [];

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col gap-6 min-w-0">
      {/* Prominent Search Header */}
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <span>Explore & Search</span>
            <span className="p-1 rounded-md bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
              <SearchIcon className="w-4 h-4" />
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
            Query creators, trending tags, spatial discussions, and media.
          </p>
        </div>

        {/* Big Search Bar */}
        <form onSubmit={handleSearchSubmit} className="relative flex items-center">
          <SearchIcon className="w-5 h-5 absolute left-4 text-zinc-500 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search tags, topics, creators, or keywords..."
            className="w-full bg-zinc-900/90 text-sm sm:text-base text-zinc-100 placeholder-zinc-500 pl-12 pr-12 py-3.5 rounded-2xl border border-white/10 focus:outline-hidden focus:border-indigo-500/60 shadow-xl"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSearchParams({});
              }}
              className="absolute right-4 p-1 rounded-full text-zinc-500 hover:text-white transition cursor-pointer"
              aria-label="Clear search"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          )}
        </form>

        {/* Recent Searches Pills */}
        {history.length > 0 && !searchTerm && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-zinc-500 flex items-center gap-1">
              <SparklesIcon className="w-3.5 h-3.5 text-indigo-400" /> Recent:
            </span>
            {history.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-800/70 text-xs text-zinc-300 border border-white/5 hover:bg-zinc-800 cursor-pointer transition"
                onClick={() => handleSelectHistory(item)}
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    dispatch(removeHistoryItem(item));
                  }}
                  className="text-zinc-500 hover:text-zinc-200 cursor-pointer"
                >
                  ✕
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={() => dispatch(clearHistory())}
              className="text-xs text-zinc-500 hover:text-zinc-300 cursor-pointer ml-1"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Search Scopes */}
        <div className="flex items-center gap-2 border-b border-white/5 pb-2 overflow-x-auto scrollbar-none">
          {['Top', 'Latest', 'People', 'Media', 'Tags'].map((scope) => (
            <button
              key={scope}
              type="button"
              onClick={() => {
                setActiveScope(scope);
                if (searchTerm.trim()) {
                  dispatch(performSearch({ query: searchTerm.trim(), scope }));
                }
              }}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                activeScope === scope
                  ? 'bg-zinc-800 text-white border border-white/10 shadow-xs'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {scope}
            </button>
          ))}
        </div>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center p-8 text-zinc-500 text-xs gap-2">
          <span className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <span>Searching workspace...</span>
        </div>
      )}

      {/* People Matches */}
      {creators.length > 0 && (
        <section className="flex flex-col gap-3 min-w-0">
          <h2 className="text-xs font-bold text-white uppercase tracking-wider">
            Matching Creators
          </h2>

          <div className="flex flex-col gap-2.5">
            {creators.map((creator) => {
              const handleKey = (creator.username || creator.handle || '').replace('@', '');
              const isFollowed = followedUsers[handleKey];
              return (
                <div
                  key={creator._id || handleKey}
                  className="p-3.5 sm:p-4 rounded-xl bg-zinc-900/40 border border-white/5 flex items-center justify-between gap-3 backdrop-blur-md shadow-md"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={creator.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100'}
                      alt={creator.fullName || creator.name}
                      className="w-10 h-10 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs sm:text-sm font-semibold text-white truncate">
                          {creator.fullName || creator.name}
                        </span>
                        <CheckBadgeIcon className="w-3.5 h-3.5" />
                      </div>
                      <p className="text-[11px] text-zinc-500 truncate">@{creator.username}</p>
                      <p className="text-xs text-zinc-300 line-clamp-1 mt-0.5">{creator.bio}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleFollow(handleKey)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition cursor-pointer ${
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
        </section>
      )}

      {/* Post Results */}
      {posts.length > 0 && (
        <section className="flex flex-col gap-3 min-w-0">
          <h2 className="text-xs font-bold text-white uppercase tracking-wider">
            Posts ({posts.length})
          </h2>

          <div className="flex flex-col gap-4">
            {posts.map((post) => {
              const author = post.author || {};
              const isLiked = profile?._id && Array.isArray(post.likes) && post.likes.includes(profile._id);

              return (
                <article
                  key={post._id}
                  className="p-4 sm:p-5 rounded-2xl bg-zinc-900/40 border border-white/5 flex flex-col gap-3 shadow-xl backdrop-blur-md"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={author.avatar || 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100'}
                      alt={author.fullName || 'Author'}
                      className="w-9 h-9 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs sm:text-sm font-semibold text-white truncate">
                          {author.fullName || author.username || 'Creator'}
                        </span>
                        <CheckBadgeIcon className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-[11px] text-zinc-500">
                        @{author.username} • {new Date(post.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                    {post.content}
                  </p>

                  {post.media && post.media.length > 0 && (
                    <div className="rounded-xl overflow-hidden border border-white/5">
                      <img
                        src={post.media[0].url}
                        alt=""
                        className="w-full h-44 sm:h-64 object-cover"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-white/5 text-xs text-zinc-400">
                    <div className="flex items-center gap-6">
                      <button
                        type="button"
                        onClick={() => handleLike(post._id)}
                        className={`transition flex items-center gap-1.5 cursor-pointer ${
                          isLiked ? 'text-rose-400 font-semibold' : 'hover:text-rose-400'
                        }`}
                      >
                        <HeartIcon className="w-4 h-4" />{' '}
                        <span>{post.likesCount ?? post.likes?.length ?? 0}</span>
                      </button>
                      <span className="flex items-center gap-1.5 text-zinc-400">
                        💬 {post.commentsCount ?? 0}
                      </span>
                    </div>
                    <span
                      onClick={() => navigate(`/`)}
                      className="text-zinc-500 hover:text-zinc-300 cursor-pointer"
                    >
                      View thread →
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {!isLoading && searchTerm && creators.length === 0 && posts.length === 0 && (
        <div className="p-8 text-center text-zinc-500 text-xs">
          No matching creators or posts found for &quot;{searchTerm}&quot;. Try querying another topic or hashtag.
        </div>
      )}
    </div>
  );
};

export default Search;
