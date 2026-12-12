import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

const getHeaders = (token) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
};

export const fetchFeedPosts = createAsyncThunk(
  'posts/fetchFeedPosts',
  async ({ token, tab = 'For You', tag = '', page = 1 } = {}, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams();
      if (tab) params.append('tab', tab);
      if (tag) params.append('tag', tag);
      params.append('page', page);

      const res = await fetch(`${API_BASE}/api/v1/posts?${params.toString()}`, {
        headers: getHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to fetch posts');
      return data.data;
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error fetching feed');
    }
  }
);

export const createPost = createAsyncThunk(
  'posts/createPost',
  async ({ token, postData }, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/posts`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(postData),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to create post');
      return data.data;
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error publishing post');
    }
  }
);

export const toggleLikePost = createAsyncThunk(
  'posts/toggleLikePost',
  async ({ token, postId, currentUserId }, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/posts/${postId}/like`, {
        method: 'POST',
        headers: getHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to like post');
      return { postId, ...data.data, currentUserId };
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error liking post');
    }
  }
);

export const toggleRepostPost = createAsyncThunk(
  'posts/toggleRepostPost',
  async ({ token, postId, currentUserId }, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/posts/${postId}/repost`, {
        method: 'POST',
        headers: getHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to repost');
      return { postId, ...data.data, currentUserId };
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error reposting');
    }
  }
);

export const toggleBookmarkPost = createAsyncThunk(
  'posts/toggleBookmarkPost',
  async ({ token, postId, currentUserId }, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/posts/${postId}/bookmark`, {
        method: 'POST',
        headers: getHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to bookmark');
      return { postId, ...data.data, currentUserId };
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error bookmarking');
    }
  }
);

export const votePoll = createAsyncThunk(
  'posts/votePoll',
  async ({ token, postId, optionIndex, currentUserId }, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/posts/${postId}/poll`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify({ optionIndex }),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to vote');
      return { postId, poll: data.data, currentUserId };
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error voting in poll');
    }
  }
);

export const fetchUserPosts = createAsyncThunk(
  'posts/fetchUserPosts',
  async (username, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/posts/user/${username}`);
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to fetch user posts');
      return data.data;
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error fetching user posts');
    }
  }
);

const initialState = {
  posts: [],
  userPosts: [],
  pagination: { total: 0, page: 1, pages: 1, hasMore: false },
  isLoading: false,
  isPublishing: false,
  publishSuccess: false,
  error: null,
};

const postSlice = createSlice({
  name: 'posts',
  initialState,
  reducers: {
    clearPostError: (state) => {
      state.error = null;
    },
    resetPublishSuccess: (state) => {
      state.publishSuccess = false;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchFeedPosts
      .addCase(fetchFeedPosts.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchFeedPosts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.posts = action.payload?.posts || [];
        state.pagination = action.payload?.pagination || state.pagination;
        state.error = null;
      })
      .addCase(fetchFeedPosts.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || 'Failed to fetch feed';
      })

      // createPost
      .addCase(createPost.pending, (state) => {
        state.isPublishing = true;
        state.publishSuccess = false;
        state.error = null;
      })
      .addCase(createPost.fulfilled, (state, action) => {
        state.isPublishing = false;
        state.publishSuccess = true;
        if (action.payload) {
          state.posts.unshift(action.payload);
        }
      })
      .addCase(createPost.rejected, (state, action) => {
        state.isPublishing = false;
        state.publishSuccess = false;
        state.error = action.payload || 'Failed to publish post';
      })

      // toggleLikePost
      .addCase(toggleLikePost.fulfilled, (state, action) => {
        const { postId, isLiked, likesCount, currentUserId } = action.payload;
        const post = state.posts.find((p) => p._id === postId);
        if (post) {
          if (!Array.isArray(post.likes)) post.likes = [];
          if (isLiked && currentUserId && !post.likes.includes(currentUserId)) {
            post.likes.push(currentUserId);
          } else if (!isLiked && currentUserId) {
            post.likes = post.likes.filter((id) => id !== currentUserId);
          }
          if (typeof likesCount === 'number') {
            post.likesCount = likesCount;
          }
        }
      })

      // toggleRepostPost
      .addCase(toggleRepostPost.fulfilled, (state, action) => {
        const { postId, isReposted, repostsCount, currentUserId } = action.payload;
        const post = state.posts.find((p) => p._id === postId);
        if (post) {
          if (!Array.isArray(post.reposts)) post.reposts = [];
          if (isReposted && currentUserId && !post.reposts.includes(currentUserId)) {
            post.reposts.push(currentUserId);
          } else if (!isReposted && currentUserId) {
            post.reposts = post.reposts.filter((id) => id !== currentUserId);
          }
          if (typeof repostsCount === 'number') {
            post.repostsCount = repostsCount;
          }
        }
      })

      // toggleBookmarkPost
      .addCase(toggleBookmarkPost.fulfilled, (state, action) => {
        const { postId, isBookmarked, currentUserId } = action.payload;
        const post = state.posts.find((p) => p._id === postId);
        if (post) {
          if (!Array.isArray(post.bookmarks)) post.bookmarks = [];
          if (isBookmarked && currentUserId && !post.bookmarks.includes(currentUserId)) {
            post.bookmarks.push(currentUserId);
          } else if (!isBookmarked && currentUserId) {
            post.bookmarks = post.bookmarks.filter((id) => id !== currentUserId);
          }
        }
      })

      // votePoll
      .addCase(votePoll.fulfilled, (state, action) => {
        const { postId, poll } = action.payload;
        const post = state.posts.find((p) => p._id === postId);
        if (post && poll) {
          post.poll = poll;
        }
      })

      // fetchUserPosts
      .addCase(fetchUserPosts.fulfilled, (state, action) => {
        state.userPosts = action.payload || [];
      });
  },
});

export const { clearPostError, resetPublishSuccess } = postSlice.actions;
export default postSlice.reducer;
