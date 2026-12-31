import {
  UnknownAction,
  combineReducers,
  configureStore,
  isAnyOf,
} from "@reduxjs/toolkit";
import attractionReducer from "./attractionSlice";
import tripReducer from "./tripSlice";
import userReducer from "./userSlice";
import { logout } from "./userThunk";

const appReducer = combineReducers({
  attraction: attractionReducer,
  trip: tripReducer,
  user: userReducer,
});

export type RootState = ReturnType<typeof appReducer>;

const hasLoggedOut = isAnyOf(logout.fulfilled, logout.rejected);

// Clears everything, so the next person on this device cannot see the last one's trips.
const rootReducer = (state: RootState | undefined, action: UnknownAction) =>
  appReducer(hasLoggedOut(action) ? undefined : state, action);

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ["trip/getDirection"],
        ignoredPaths: [/trip.tripDirections/g],
        ignoredActionPaths: [/payload.routes/g, /payload.request/g],
      },
    }),
});

export type AppDispatch = typeof store.dispatch;
