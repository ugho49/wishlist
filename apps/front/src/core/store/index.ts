import { configureStore } from '@reduxjs/toolkit';

import { authSlice } from './features/authSlice';
import { userProfileSlice } from './features/userProfileSlice';

export const store = configureStore({
  reducer: {
    auth: authSlice.reducer,
    userProfile: userProfileSlice.reducer,
  },
});

// Infer the `RootState` and `AppDispatch` types from the store itself
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
