import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

const getHeaders = (token) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
};

export const fetchNotifications = createAsyncThunk(
  'notifications/fetchNotifications',
  async ({ token, filter = 'All', page = 1 } = {}, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams();
      if (filter) params.append('filter', filter);
      params.append('page', page);

      const res = await fetch(`${API_BASE}/api/v1/notifications?${params.toString()}`, {
        headers: getHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to fetch notifications');
      return data.data;
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error fetching notifications');
    }
  }
);

export const markAllNotificationsRead = createAsyncThunk(
  'notifications/markAllNotificationsRead',
  async (token, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/notifications/read-all`, {
        method: 'PATCH',
        headers: getHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to mark read');
      return data.data;
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error marking all read');
    }
  }
);

export const markNotificationRead = createAsyncThunk(
  'notifications/markNotificationRead',
  async ({ token, id }, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/notifications/${id}/read`, {
        method: 'PATCH',
        headers: getHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to mark notification read');
      return { id, ...data.data };
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error marking read');
    }
  }
);

const initialState = {
  notifications: [],
  unreadCount: 0,
  pagination: { total: 0, page: 1, pages: 1 },
  isLoading: false,
  error: null,
};

const notificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.isLoading = false;
        state.notifications = action.payload?.notifications || [];
        state.unreadCount = action.payload?.unreadCount || 0;
        state.pagination = action.payload?.pagination || state.pagination;
        state.error = null;
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || 'Failed to fetch notifications';
      })

      .addCase(markAllNotificationsRead.fulfilled, (state) => {
        state.notifications.forEach((n) => {
          n.read = true;
        });
        state.unreadCount = 0;
      })

      .addCase(markNotificationRead.fulfilled, (state, action) => {
        const item = state.notifications.find((n) => n._id === action.payload?.id);
        if (item) {
          item.read = true;
        }
        state.unreadCount = Math.max(0, state.unreadCount - 1);
      });
  },
});

export default notificationSlice.reducer;
