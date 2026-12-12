import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export const performSearch = createAsyncThunk(
  'search/performSearch',
  async ({ query = '', scope = 'Top' } = {}, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams();
      if (query) params.append('q', query);
      if (scope) params.append('scope', scope);

      const res = await fetch(`${API_BASE}/api/v1/search?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.message || 'Search failed');
      return data.data;
    } catch (err) {
      return rejectWithValue(err?.message || 'Network error performing search');
    }
  }
);

const initialState = {
  results: {
    query: '',
    scope: 'Top',
    creators: [],
    posts: [],
  },
  history: ['#AIRevolution', 'obsidian dark spec', 'spatial audio stems', 'Marcus Vance'],
  isLoading: false,
  error: null,
};

const searchSlice = createSlice({
  name: 'search',
  initialState,
  reducers: {
    addHistoryItem: (state, action) => {
      const item = action.payload;
      if (item && !state.history.includes(item)) {
        state.history.unshift(item);
        if (state.history.length > 8) state.history.pop();
      }
    },
    removeHistoryItem: (state, action) => {
      state.history = state.history.filter((h) => h !== action.payload);
    },
    clearHistory: (state) => {
      state.history = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(performSearch.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(performSearch.fulfilled, (state, action) => {
        state.isLoading = false;
        state.results = action.payload || { creators: [], posts: [] };
        state.error = null;
      })
      .addCase(performSearch.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || 'Search failed';
      });
  },
});

export const { addHistoryItem, removeHistoryItem, clearHistory } = searchSlice.actions;
export default searchSlice.reducer;
