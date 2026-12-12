import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

const getHeaders = (token) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
};

export const fetchConversations = createAsyncThunk(
  'messages/fetchConversations',
  async (token, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/messages/conversations`, {
        headers: getHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to fetch conversations');
      return data.data;
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error fetching conversations');
    }
  }
);

export const fetchMessages = createAsyncThunk(
  'messages/fetchMessages',
  async ({ token, conversationId }, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/messages/${conversationId}`, {
        headers: getHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to fetch messages');
      return { conversationId, messages: data.data };
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error fetching messages');
    }
  }
);

export const sendMessage = createAsyncThunk(
  'messages/sendMessage',
  async ({ token, messageData }, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/messages`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(messageData),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to send message');
      return data.data;
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error sending message');
    }
  }
);

export const fetchMyFollowing = createAsyncThunk(
  'messages/fetchMyFollowing',
  async (token, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/follows/my/following`, {
        headers: getHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to fetch following creators');
      return data.data;
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error fetching following creators');
    }
  }
);

const initialState = {
  conversations: [],
  activeConversation: null,
  messages: [],
  myFollowing: [],
  isLoading: false,
  isSending: false,
  isFollowingLoading: false,
  error: null,
};

const messageSlice = createSlice({
  name: 'messages',
  initialState,
  reducers: {
    setActiveConversation: (state, action) => {
      state.activeConversation = action.payload;
    },
    appendOptimisticMessage: (state, action) => {
      state.messages.push(action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConversations.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.isLoading = false;
        state.conversations = action.payload || [];
        if (!state.activeConversation && state.conversations.length > 0) {
          state.activeConversation = state.conversations[0];
        }
      })
      .addCase(fetchConversations.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || 'Failed to fetch conversations';
      })

      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.messages = action.payload?.messages || [];
      })

      .addCase(sendMessage.pending, (state) => {
        state.isSending = true;
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.isSending = false;
        if (action.payload) {
          // Check if message already exists
          const existingIdx = state.messages.findIndex(
            (m) => m._id === action.payload._id || (m.optimistic && m.text === action.payload.text)
          );
          if (existingIdx > -1) {
            state.messages[existingIdx] = action.payload;
          } else {
            state.messages.push(action.payload);
          }

          // Update active conversation preview and ensure conversation ID is recorded
          if (state.activeConversation) {
            state.activeConversation.lastMessage = action.payload.text;
            if (!state.activeConversation._id && action.payload.conversation) {
              state.activeConversation._id = action.payload.conversation;
              state.activeConversation.id = action.payload.conversation;
            }
          }
        }
      })
      .addCase(sendMessage.rejected, (state, action) => {
        state.isSending = false;
        state.error = action.payload || 'Failed to send message';
      })

      .addCase(fetchMyFollowing.pending, (state) => {
        state.isFollowingLoading = true;
      })
      .addCase(fetchMyFollowing.fulfilled, (state, action) => {
        state.isFollowingLoading = false;
        state.myFollowing = action.payload || [];
      })
      .addCase(fetchMyFollowing.rejected, (state) => {
        state.isFollowingLoading = false;
        state.myFollowing = [];
      });
  },
});

export const { setActiveConversation, appendOptimisticMessage } = messageSlice.actions;
export default messageSlice.reducer;
