import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useAuth } from '../../hooks/CustomLoginHook.jsx';
import {
  fetchUserProfile,
  updateUserProfile,
  resetUpdateSuccess,
  clearUserError,
} from '../../features/user/userSlice.js';
import { fetchUserPosts } from '../../features/post/postSlice.js';
import {
  CheckBadgeIcon,
  HeartIcon,
  RepeatIcon,
  BookmarkIcon,
} from '../../components/ui/Icons.jsx';

const Profile = () => {
  const { user, getToken, signOut } = useAuth();
  const dispatch = useDispatch();

  const {
    profile,
    isLoading,
    isUpdating,
    updateSuccess,
    error: profileError,
  } = useSelector((state) => state.user);
  const { userPosts = [] } = useSelector((state) => state.posts);

  const [activeTab, setActiveTab] = useState('Posts');
  const [isEditing, setIsEditing] = useState(false);

  // Editable form state
  const [formData, setFormData] = useState({
    fullName: '',
    username: '',
    bio: '',
    location: '',
    website: '',
  });

  const handleToggleEdit = () => {
    if (!isEditing) {
      setFormData({
        fullName: profile?.fullName || user?.fullName || '',
        username: profile?.username || user?.username || (user?.primaryEmailAddress?.emailAddress?.split('@')[0] || ''),
        bio: profile?.bio || 'Design Technologist & Founding Engineer. Building spatial obsidian luminance interfaces at Zeno.',
        location: profile?.location || 'San Francisco, CA',
        website: profile?.website || 'zeno.design',
      });
      setIsEditing(true);
    } else {
      setIsEditing(false);
    }
  };

  // Clear success notification after 3.5s
  useEffect(() => {
    if (updateSuccess) {
      const timer = setTimeout(() => {
        dispatch(resetUpdateSuccess());
        setIsEditing(false);
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [updateSuccess, dispatch]);

  // Fetch real user posts from backend
  useEffect(() => {
    const handle = profile?.username || user?.username || (user?.primaryEmailAddress?.emailAddress?.split('@')[0]);
    if (handle) {
      dispatch(fetchUserPosts(handle));
    }
  }, [profile?.username, user, dispatch]);

  const handleManualRefresh = async () => {
    try {
      const token = await getToken();
      if (token) {
        dispatch(fetchUserProfile(token));
      }
    } catch (err) {
      console.warn('Could not refresh profile:', err?.message);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const token = await getToken();
      if (token) {
        dispatch(
          updateUserProfile({
            token,
            profileData: {
              fullName: formData.fullName,
              username: formData.username,
              bio: formData.bio,
              location: formData.location,
              website: formData.website,
            },
          })
        );
      }
    } catch (err) {
      console.error('Error saving profile:', err);
    }
  };

  const displayName = profile?.fullName || user?.fullName || formData.fullName || 'Zeno Creator';
  const displayHandle = profile?.username
    ? `@${profile.username}`
    : user?.primaryEmailAddress?.emailAddress
    ? `@${user.primaryEmailAddress.emailAddress.split('@')[0]}`
    : '@zeno_creator';

  const displayBio = profile?.bio ?? formData.bio;
  const displayLocation = profile?.location ?? formData.location;
  const displayWebsite = profile?.website ?? formData.website;
  const displayAvatar = profile?.avatar || user?.imageUrl;

  const followersCount = profile?.followersCount ?? 18600;
  const followingCount = profile?.followingCount ?? 1420;
  const postsCount = profile?.postsCount ?? 342;

  const formatCount = (num) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    }
    return num;
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-6 min-w-0">
      {/* Feedback Alerts */}
      {profileError && (
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
          <div className="flex items-center gap-2">
            <span>⚠️</span>
            <span>{typeof profileError === 'string' ? profileError : 'Failed to update profile'}</span>
          </div>
          <button
            type="button"
            onClick={() => dispatch(clearUserError())}
            className="text-rose-400 hover:text-rose-200 cursor-pointer font-bold px-1"
          >
            ✕
          </button>
        </div>
      )}

      {updateSuccess && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs animate-fade-in">
          <span>✓</span>
          <span>Profile synced & updated successfully in Redux and database!</span>
        </div>
      )}

      {/* Profile Card Container */}
      <div className="bg-zinc-900/50 border border-white/5 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-md min-w-0">
        {/* Panoramic Gradient Cover Banner */}
        <div className="h-36 sm:h-52 w-full bg-gradient-to-r from-indigo-900 via-purple-900 to-zinc-900 relative">
          <div className="absolute inset-0 bg-radial from-indigo-500/20 via-transparent to-black/60 pointer-events-none" />
          <div className="absolute top-4 right-4 flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-md text-[10px] font-semibold text-zinc-300 border border-white/10 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              PRO CREATOR
            </span>
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isLoading}
              title="Refresh from backend"
              className="px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-md text-[10px] font-semibold text-zinc-300 border border-white/10 hover:text-white hover:bg-zinc-800 transition cursor-pointer flex items-center gap-1 disabled:opacity-50"
            >
              <span className={isLoading ? 'animate-spin' : ''}>🔄</span>
              {isLoading ? 'Syncing...' : 'Sync'}
            </button>
          </div>
        </div>

        {/* Identity & Actions Bar */}
        <div className="px-4 sm:px-6 pb-6 pt-0 relative flex flex-col gap-4">
          <div className="flex items-end justify-between -mt-12 sm:-mt-16 mb-2 flex-wrap gap-3">
            {/* Avatar */}
            <div className="relative">
              {displayAvatar ? (
                <img
                  src={displayAvatar}
                  alt={displayName}
                  className="w-24 h-24 sm:w-32 sm:h-32 rounded-full object-cover ring-4 ring-[#0B0C10] shadow-2xl bg-zinc-800"
                />
              ) : (
                <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-gradient-to-tr from-indigo-600 via-purple-600 to-indigo-700 flex items-center justify-center text-white text-3xl font-bold ring-4 ring-[#0B0C10] shadow-2xl">
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="absolute bottom-2 right-2 w-4 h-4 rounded-full bg-emerald-500 ring-4 ring-[#0B0C10]" />
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2.5 pt-4">
              <button
                type="button"
                onClick={handleToggleEdit}
                className={`px-4 py-2 rounded-full text-xs font-semibold border transition cursor-pointer flex items-center gap-1.5 ${
                  isEditing
                    ? 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-400/30'
                    : 'bg-zinc-800 hover:bg-zinc-700 text-white border-white/10'
                }`}
              >
                {isEditing ? 'Cancel Edit' : 'Edit Profile'}
              </button>

              <button
                type="button"
                onClick={() => signOut()}
                className="px-4 py-2 rounded-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-semibold border border-rose-500/20 transition cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>

          {/* Name & Handle */}
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">{displayName}</h1>
              <CheckBadgeIcon className="w-5 h-5 text-indigo-400" />
            </div>
            <p className="text-xs sm:text-sm text-zinc-500 font-medium">{displayHandle}</p>
          </div>

          {/* Edit Form Modal/Drawer or Inline Fields */}
          {isEditing ? (
            <form onSubmit={handleSaveProfile} className="flex flex-col gap-3.5 p-4 rounded-xl bg-zinc-950/70 border border-indigo-500/30 backdrop-blur-sm animate-fade-in">
              <div className="text-xs font-semibold text-indigo-300 flex items-center gap-1.5 mb-1">
                <span>✏️</span>
                <span>Edit Profile Information (Syncs with Redux & Backend)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-zinc-400 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="Your Name"
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-zinc-100 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-400 mb-1">Username Handle</label>
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })}
                    placeholder="username"
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-zinc-100 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-400 mb-1">Bio</label>
                <textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  rows={2}
                  maxLength={500}
                  placeholder="Tell the world about yourself..."
                  className="w-full bg-zinc-900 border border-white/10 rounded-lg p-3 text-xs text-zinc-100 focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-zinc-400 mb-1">Location</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="e.g. San Francisco, CA"
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-zinc-100 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-400 mb-1">Website URL</label>
                  <input
                    type="text"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    placeholder="e.g. zeno.design"
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-zinc-100 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30 transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isUpdating ? (
                    <>
                      <span className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                      Saving to Redux...
                    </>
                  ) : (
                    'Save Profile'
                  )}
                </button>
              </div>
            </form>
          ) : (
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-2xl">
              {displayBio}
            </p>
          )}

          {/* Metadata details */}
          <div className="flex items-center gap-x-5 gap-y-2 flex-wrap text-xs text-zinc-400">
            {displayLocation && (
              <span className="flex items-center gap-1.5">
                <span>📍</span> {displayLocation}
              </span>
            )}
            {displayWebsite && (
              <span className="flex items-center gap-1.5">
                <span>🔗</span>{' '}
                <a
                  href={displayWebsite.startsWith('http') ? displayWebsite : `https://${displayWebsite}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-400 hover:underline"
                >
                  {displayWebsite.replace(/^https?:\/\//, '')}
                </a>
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <span>📅</span> Joined {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'March 2026'}
            </span>
          </div>

          {/* Stats Bar */}
          <div className="flex items-center gap-6 pt-2 border-t border-white/5 text-xs">
            <span className="text-zinc-400">
              <strong className="text-white font-bold font-mono">{formatCount(followingCount)}</strong> Following
            </span>
            <span className="text-zinc-400">
              <strong className="text-white font-bold font-mono">{formatCount(followersCount)}</strong> Followers
            </span>
            <span className="text-zinc-400">
              <strong className="text-white font-bold font-mono">{formatCount(postsCount)}</strong> Posts
            </span>
          </div>
        </div>

        {/* Profile Tabs */}
        <div className="flex items-center border-t border-white/5 px-4 sm:px-6 divide-x divide-transparent">
          {['Posts', 'Replies', 'Highlights', 'Likes'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`py-3 px-4 text-xs font-semibold border-b-2 transition cursor-pointer ${
                activeTab === tab
                  ? 'border-indigo-500 text-white'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Profile Content Feed */}
      <div className="flex flex-col gap-4 min-w-0">
        {userPosts.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-10 sm:p-14 text-center rounded-2xl bg-zinc-900/30 border border-white/5 backdrop-blur-md">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-xl text-indigo-400 mb-3 shadow-lg shadow-indigo-500/10">
              📝
            </div>
            <h3 className="text-sm sm:text-base font-semibold text-white">No posts published yet</h3>
            <p className="text-xs text-zinc-400 mt-1 max-w-sm leading-relaxed">
              When you publish thoughts, updates, or design specs to Zeno, they will appear right here on your profile.
            </p>
          </div>
        ) : (
          userPosts.map((post) => (
            <article
              key={post._id}
              className="p-4 sm:p-5 rounded-2xl bg-zinc-900/50 border border-white/5 flex flex-col gap-3.5 shadow-xl backdrop-blur-md"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm shrink-0 overflow-hidden">
                  {displayAvatar ? (
                    <img src={displayAvatar} alt={displayName} className="w-full h-full object-cover" />
                  ) : (
                    displayName.charAt(0)
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-white">{displayName}</span>
                    <CheckBadgeIcon className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs text-zinc-500">
                    {displayHandle} • {new Date(post.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                {post.content}
              </p>

              {post.media && post.media.length > 0 && (
                <div className="rounded-xl overflow-hidden border border-white/5">
                  <img src={post.media[0].url} alt="" className="w-full h-48 sm:h-64 object-cover" />
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-white/5 text-xs text-zinc-400">
                <div className="flex items-center gap-6">
                  <span className="flex items-center gap-1.5 hover:text-rose-400 cursor-pointer">
                    <HeartIcon className="w-4 h-4" /> {post.likesCount ?? post.likes?.length ?? 0}
                  </span>
                  <span className="flex items-center gap-1.5 hover:text-indigo-400 cursor-pointer">
                    <RepeatIcon className="w-4 h-4" /> {post.repostsCount ?? post.reposts?.length ?? 0}
                  </span>
                  <span className="flex items-center gap-1.5 hover:text-indigo-400 cursor-pointer">
                    💬 {post.commentsCount ?? 0}
                  </span>
                </div>
                <BookmarkIcon className="w-4 h-4 hover:text-white cursor-pointer" />
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
};

export default Profile;
