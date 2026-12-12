import { configureStore } from '@reduxjs/toolkit';
import userReducer from '../features/user/userSlice.js';
import postReducer from '../features/post/postSlice.js';
import exploreReducer from '../features/explore/exploreSlice.js';
import searchReducer from '../features/search/searchSlice.js';
import notificationReducer from '../features/notification/notificationSlice.js';
import messageReducer from '../features/message/messageSlice.js';

export const store = configureStore({
  reducer: {
    user: userReducer,
    posts: postReducer,
    explore: exploreReducer,
    search: searchReducer,
    notifications: notificationReducer,
    messages: messageReducer,
  },
  devTools: import.meta.env.DEV,
});

export default store;
