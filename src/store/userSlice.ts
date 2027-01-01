import { PayloadAction, createSlice } from "@reduxjs/toolkit";
import { LoginSuccessResponse, User } from "@/types/user";
import { login, logout, restoreSession, signUp } from "./userThunk";

export interface UserState {
  user: User | null;
  isRestoring: boolean;
  isLoading: boolean;
  isError: boolean;
  message: string;
  errorMessage: string;
}

const initialState: UserState = {
  user: null,
  isRestoring: true,
  isLoading: false,
  isError: false,
  message: "",
  errorMessage: "",
};

export const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(signUp.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(signUp.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(signUp.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;

        if (action.payload) {
          state.errorMessage = action.payload;
        }
      })
      .addCase(login.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(
        login.fulfilled,
        (state, action: PayloadAction<LoginSuccessResponse>) => {
          state.user = action.payload.user;
          state.isRestoring = false;
          state.message = action.payload.message;
          state.isLoading = false;
        },
      )
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;

        if (action.payload) {
          state.errorMessage = action.payload;
        }
      })
      .addCase(logout.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(logout.fulfilled, (state) => {
        state.isRestoring = false;
      })
      .addCase(logout.rejected, (state) => {
        state.isLoading = false;
      })
      .addCase(
        restoreSession.fulfilled,
        (state, action: PayloadAction<User>) => {
          state.user = action.payload;
          state.isRestoring = false;
        },
      )
      .addCase(restoreSession.rejected, (state) => {
        state.isRestoring = false;
      });
  },
});
export default userSlice.reducer;
