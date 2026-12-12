import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/CustomLoginHook.jsx';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../features/notification/notificationSlice.js';
import { toggleFollow } from '../../features/explore/exploreSlice.js';
import {
  BellIcon,
  HeartIcon,
  RepeatIcon,
  SparklesIcon,
  CheckBadgeIcon,
} from '../../components/ui/Icons.jsx';

const Notification = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { getToken } = useAuth();

  const [filter, setFilter] = useState('All');
  const { notifications = [], isLoading } = useSelector((state) => state.notifications);
  const { followedUsers = {} } = useSelector((state) => state.explore);

  useEffect(() => {
    let isMounted = true;
    const loadNotifs = async () => {
      try {
        const token = await getToken();
        if (token && isMounted) {
          dispatch(fetchNotifications({ token, filter }));
        }
      } catch {
        // Unauthenticated
      }
    };
    loadNotifs();
    return () => {
      isMounted = false;
    };
  }, [dispatch, getToken, filter]);

  const handleMarkAllRead = async () => {
    try {
      const token = await getToken();
      if (token) {
        dispatch(markAllNotificationsRead(token));
      }
    } catch (err) {
      console.error('Error marking all notifications read:', err);
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.read && notif._id) {
      try {
        const token = await getToken();
        if (token) {
          dispatch(markNotificationRead({ token, id: notif._id }));
        }
      } catch (err) {
        console.error('Error marking read:', err);
      }
    }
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

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col gap-6 min-w-0">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <span>Notifications</span>
            <span className="p-1 rounded-md bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
              <BellIcon className="w-4 h-4" />
            </span>
          </h1>
        </div>

        <button
          type="button"
          onClick={handleMarkAllRead}
          className="text-xs text-indigo-400 hover:text-indigo-300 font-medium transition cursor-pointer"
        >
          Mark all as read
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-white/5 pb-2 overflow-x-auto scrollbar-none">
        {['All', 'Mentions', 'Likes', 'Verified'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
              filter === tab
                ? 'bg-zinc-800 text-white border border-white/10 shadow-xs'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {isLoading && notifications.length === 0 && (
        <div className="flex items-center justify-center p-8 text-zinc-500 text-xs gap-2">
          <span className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <span>Loading activity...</span>
        </div>
      )}

      {/* Notifications List */}
      <div className="flex flex-col gap-3 min-w-0">
        {notifications.map((n) => {
          const sender = n.sender || {};
          const senderName = sender.fullName || n.user || 'User';
          const senderHandle = sender.username ? `@${sender.username}` : n.handle || '';
          const senderAvatar = sender.avatar || n.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100';
          const handleKey = senderHandle.replace('@', '');
          const isFollowed = followedUsers[handleKey];

          return (
            <div
              key={n._id || n.id}
              onClick={() => handleNotificationClick(n)}
              className={`p-4 rounded-xl border transition-all duration-200 backdrop-blur-md flex items-start justify-between gap-3 cursor-pointer ${
                !n.read
                  ? 'bg-zinc-900/80 border-indigo-500/20 shadow-md'
                  : 'bg-zinc-900/40 border-white/5 hover:bg-zinc-900/60'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                {/* Type Badge Icon */}
                <div className="relative shrink-0 mt-0.5">
                  <img
                    src={senderAvatar}
                    alt={senderName}
                    className="w-10 h-10 rounded-full object-cover ring-1 ring-white/10"
                  />
                  <span
                    className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center ring-2 ring-[#0B0C10] ${
                      n.type === 'like'
                        ? 'bg-rose-500/90 text-white'
                        : n.type === 'repost'
                        ? 'bg-emerald-500/90 text-white'
                        : n.type === 'mention'
                        ? 'bg-indigo-500/90 text-white'
                        : n.type === 'space'
                        ? 'bg-amber-500/90 text-white'
                        : 'bg-purple-500/90 text-white'
                    }`}
                  >
                    {n.type === 'like' && <HeartIcon className="w-2.5 h-2.5" filled />}
                    {n.type === 'repost' && <RepeatIcon className="w-2.5 h-2.5" />}
                    {n.type === 'mention' && <span className="text-[10px] font-bold">@</span>}
                    {n.type === 'space' && <SparklesIcon className="w-2.5 h-2.5" />}
                    {n.type === 'follow' && <span className="text-[10px] font-bold">+</span>}
                  </span>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs sm:text-sm font-semibold text-white">{senderName}</span>
                    <CheckBadgeIcon className="w-3.5 h-3.5" />
                    <span className="text-[11px] text-zinc-500">{senderHandle}</span>
                    <span className="text-[11px] text-zinc-600">
                      • {n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (n.time || 'recent')}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-zinc-300 mt-1 leading-relaxed">
                    {n.content}
                  </p>
                </div>
              </div>

              {/* Action for follow notifications */}
              {n.type === 'follow' && handleKey && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleFollow(handleKey);
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 transition cursor-pointer ${
                    isFollowed
                      ? 'bg-zinc-800 text-zinc-300'
                      : 'bg-white text-zinc-950 hover:bg-zinc-200'
                  }`}
                >
                  {isFollowed ? 'Following' : 'Follow Back'}
                </button>
              )}

              {n.type === 'space' && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate('/explore');
                  }}
                  className="px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-semibold shrink-0 hover:bg-indigo-500/30 transition cursor-pointer"
                >
                  Tune In
                </button>
              )}

              {!n.read && (
                <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0 mt-2" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Notification;
