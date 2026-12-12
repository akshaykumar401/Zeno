import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

/**
 * Helper to build auth headers
 */
const getAuthHeaders = (token) => {
  const headers = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
};

/**
 * Async Thunk: Fetch Current Authenticated User Profile
 * GET /api/v1/users/profile
 */
export const fetchUserProfile = createAsyncThunk(
  'user/fetchUserProfile',
  async (token, { rejectWithValue }) => {
    try {
      const response = await fetch(`${API_BASE}/api/v1/users/profile`, {
        method: 'GET',
        headers: getAuthHeaders(token),
      });

      const data = await response.json();
      if (!response.ok) {
        return rejectWithValue(data?.message || 'Failed to fetch user profile');
      }

      return data.data;
    } catch (error) {
      return rejectWithValue(error?.message || 'Network error fetching profile');
    }
  }
);

/**
 * Async Thunk: Update Current User Profile
 * PATCH /api/v1/users/profile
 */
export const updateUserProfile = createAsyncThunk(
  'user/updateUserProfile',
  async ({ token, profileData }, { rejectWithValue }) => {
    try {
      const response = await fetch(`${API_BASE}/api/v1/users/profile`, {
        method: 'PATCH',
        headers: getAuthHeaders(token),
        body: JSON.stringify(profileData),
      });

      const data = await response.json();
      if (!response.ok) {
        return rejectWithValue(data?.message || 'Failed to update profile');
      }

      return data.data;
    } catch (error) {
      return rejectWithValue(error?.message || 'Network error updating profile');
    }
  }
);

/**
 * Async Thunk: Sign In User / Sync with Backend
 * POST /api/v1/users/signin
 */
export const signInUser = createAsyncThunk(
  'user/signInUser',
  async ({ token, userData = {} }, { rejectWithValue }) => {
    try {
      const response = await fetch(`${API_BASE}/api/v1/users/signin`, {
        method: 'POST',
        headers: getAuthHeaders(token),
        body: JSON.stringify(userData),
      });

      const data = await response.json();
      if (!response.ok) {
        return rejectWithValue(data?.message || 'Failed to sign in user');
      }

      return data.data;
    } catch (error) {
      return rejectWithValue(error?.message || 'Network error signing in');
    }
  }
);

/**
 * Async Thunk: Sign Up User / Sync with Backend
 * POST /api/v1/users/signup
 */
export const signUpUser = createAsyncThunk(
  'user/signUpUser',
  async ({ token, userData = {} }, { rejectWithValue }) => {
    try {
      const response = await fetch(`${API_BASE}/api/v1/users/signup`, {
        method: 'POST',
        headers: getAuthHeaders(token),
        body: JSON.stringify(userData),
      });

      const data = await response.json();
      if (!response.ok) {
        return rejectWithValue(data?.message || 'Failed to sign up user');
      }

      return data.data;
    } catch (error) {
      return rejectWithValue(error?.message || 'Network error signing up');
    }
  }
);

/**
 * Async Thunk: Fetch Public Profile by Username
 * GET /api/v1/users/profile/:username
 */
export const fetchUserByUsername = createAsyncThunk(
  'user/fetchUserByUsername',
  async (username, { rejectWithValue }) => {
    try {
      const response = await fetch(`${API_BASE}/api/v1/users/profile/${username}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await response.json();
      if (!response.ok) {
        return rejectWithValue(data?.message || 'Profile not found');
      }

      return data.data;
    } catch (error) {
      return rejectWithValue(error?.message || 'Network error fetching profile');
    }
  }
);

const initialState = {
  profile: null,
  viewedProfile: null,
  isLoading: false,
  isUpdating: false,
  error: null,
  updateSuccess: false,
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    clearUserError: (state) => {
      state.error = null;
    },
    resetUpdateSuccess: (state) => {
      state.updateSuccess = false;
    },
    clearUserProfile: (state) => {
      state.profile = null;
      state.viewedProfile = null;
      state.isLoading = false;
      state.isUpdating = false;
      state.error = null;
      state.updateSuccess = false;
    },
    setLocalProfile: (state, action) => {
      if (state.profile) {
        state.profile = { ...state.profile, ...action.payload };
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchUserProfile
      .addCase(fetchUserProfile.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchUserProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.profile = action.payload;
        state.error = null;
      })
      .addCase(fetchUserProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || 'Failed to fetch user profile';
      })

      // updateUserProfile
      .addCase(updateUserProfile.pending, (state) => {
        state.isUpdating = true;
        state.error = null;
        state.updateSuccess = false;
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        state.isUpdating = false;
        state.profile = action.payload;
        state.updateSuccess = true;
        state.error = null;
      })
      .addCase(updateUserProfile.rejected, (state, action) => {
        state.isUpdating = false;
        state.error = action.payload || 'Failed to update profile';
        state.updateSuccess = false;
      })

      // signInUser
      .addCase(signInUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(signInUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.profile = action.payload;
        state.error = null;
      })
      .addCase(signInUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || 'Failed to sign in';
      })

      // signUpUser
      .addCase(signUpUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(signUpUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.profile = action.payload;
        state.error = null;
      })
      .addCase(signUpUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || 'Failed to sign up';
      })

      // fetchUserByUsername
      .addCase(fetchUserByUsername.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchUserByUsername.fulfilled, (state, action) => {
        state.isLoading = false;
        state.viewedProfile = action.payload;
        state.error = null;
      })
      .addCase(fetchUserByUsername.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || 'Failed to fetch profile';
      });
  },
});

export const {
  clearUserError,
  resetUpdateSuccess,
  clearUserProfile,
  setLocalProfile,
} = userSlice.actions;

export default userSlice.reducer;
