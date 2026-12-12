import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

const getHeaders = (token) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
};

export const fetchTrending = createAsyncThunk(
  'explore/fetchTrending',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/explore/trending`);
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to fetch trending');
      return data.data;
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error fetching trending');
    }
  }
);

export const fetchFeaturedCreators = createAsyncThunk(
  'explore/fetchFeaturedCreators',
  async (token, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/explore/creators`, {
        headers: getHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to fetch creators');
      return data.data;
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error fetching creators');
    }
  }
);

export const fetchLiveSpaces = createAsyncThunk(
  'explore/fetchLiveSpaces',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/explore/spaces`);
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to fetch spaces');
      return data.data;
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error fetching spaces');
    }
  }
);

export const fetchExplorePosts = createAsyncThunk(
  'explore/fetchExplorePosts',
  async ({ token, category = 'All', tag = '', page = 1 } = {}, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams();
      if (category) params.append('category', category);
      if (tag) params.append('tag', tag);
      params.append('page', page);

      const res = await fetch(`${API_BASE}/api/v1/explore/posts?${params.toString()}`, {
        headers: getHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to fetch explore posts');
      return data.data;
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error fetching explore posts');
    }
  }
);

export const fetchHotDiscussions = createAsyncThunk(
  'explore/fetchHotDiscussions',
  async (token, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/explore/hot-discussions`, {
        headers: getHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to fetch hot discussions');
      return data.data;
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error fetching hot discussions');
    }
  }
);

export const fetchMoments = createAsyncThunk(
  'explore/fetchMoments',
  async (token, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/moments`, {
        headers: getHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to fetch moments');
      return data.data;
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error fetching moments');
    }
  }
);

export const createMoment = createAsyncThunk(
  'explore/createMoment',
  async ({ token, momentData }, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/moments`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(momentData),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to post moment');
      return data.data;
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error posting moment');
    }
  }
);

export const viewMoment = createAsyncThunk(
  'explore/viewMoment',
  async ({ token, id }, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/moments/${id}/view`, {
        method: 'POST',
        headers: getHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to record view');
      return data.data;
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error recording view');
    }
  }
);

export const fetchWhoToFollow = createAsyncThunk(
  'explore/fetchWhoToFollow',
  async (token, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/follows/who-to-follow`, {
        headers: getHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to fetch suggestions');
      return data.data;
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error fetching who to follow');
    }
  }
);

export const toggleFollow = createAsyncThunk(
  'explore/toggleFollow',
  async ({ token, targetId }, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/follows/${targetId}`, {
        method: 'POST',
        headers: getHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to follow/unfollow');
      return { targetId, ...data.data };
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error toggling follow');
    }
  }
);

const initialState = {
  trending: [],
  creators: [],
  spaces: [],
  moments: [],
  explorePosts: [],
  hotDiscussion: null,
  whoToFollow: [],
  followedUsers: {},
  isLoading: false,
  isPostsLoading: false,
  error: null,
};

const exploreSlice = createSlice({
  name: 'explore',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // fetchTrending
      .addCase(fetchTrending.fulfilled, (state, action) => {
        state.trending = action.payload || [];
      })
      // fetchFeaturedCreators
      .addCase(fetchFeaturedCreators.fulfilled, (state, action) => {
        state.creators = action.payload || [];
        (action.payload || []).forEach((c) => {
          const handleKey = (c.handle || c.username || '').replace('@', '');
          if (c.isFollowing !== undefined) {
            state.followedUsers[handleKey] = c.isFollowing;
          }
        });
      })
      // fetchLiveSpaces
      .addCase(fetchLiveSpaces.fulfilled, (state, action) => {
        state.spaces = action.payload || [];
      })
      // fetchExplorePosts
      .addCase(fetchExplorePosts.pending, (state) => {
        state.isPostsLoading = true;
      })
      .addCase(fetchExplorePosts.fulfilled, (state, action) => {
        state.isPostsLoading = false;
        state.explorePosts = action.payload?.posts || [];
      })
      .addCase(fetchExplorePosts.rejected, (state) => {
        state.isPostsLoading = false;
        state.explorePosts = [];
      })
      // fetchHotDiscussions
      .addCase(fetchHotDiscussions.fulfilled, (state, action) => {
        state.hotDiscussion = action.payload || null;
      })
      // fetchMoments
      .addCase(fetchMoments.fulfilled, (state, action) => {
        state.moments = action.payload || [];
      })
      // fetchWhoToFollow
      .addCase(fetchWhoToFollow.fulfilled, (state, action) => {
        state.whoToFollow = action.payload || [];
      })
      // toggleFollow
      .addCase(toggleFollow.fulfilled, (state, action) => {
        const { targetId, isFollowing } = action.payload;
        state.followedUsers[targetId] = isFollowing;

        const targetCreator = state.creators.find(
          (c) =>
            (c.username || '').toLowerCase() === targetId.toLowerCase() ||
            c._id === targetId ||
            (c.handle || '').replace('@', '').toLowerCase() === targetId.toLowerCase()
        );
        if (targetCreator) {
          targetCreator.isFollowing = isFollowing;
          targetCreator.followersCount = Math.max(
            0,
            (targetCreator.followersCount || 0) + (isFollowing ? 1 : -1)
          );
          targetCreator.followers = `${targetCreator.followersCount} followers`;
        }
      });
  },
});

export default exploreSlice.reducer;
