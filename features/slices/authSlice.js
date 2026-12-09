import { createSlice } from "@reduxjs/toolkit";
const initialState = {
  isAuthenticated: false,
  user: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    handleSetAuthUser: (state, action) => {
      const user = action.payload?.user ?? null;
      state.user = user;
      state.isAuthenticated = Boolean(user?.id);
    },
    handleSetUserLogout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
    },
  },
});

export const { handleSetAuthUser, handleSetUserLogout } = authSlice.actions;
export default authSlice.reducer;
