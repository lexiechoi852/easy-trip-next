import { LoginSuccessResponse, User } from "@/types/user";
import { createAsyncThunk } from "@reduxjs/toolkit";
import axios, { AxiosError } from "axios";
import { setCurrentTrip } from "./tripSlice";
import { getAllScheduleItems, getAllTripItems, getAllTrips } from "./tripThunk";
import type { AppDispatch, RootState } from "./index";

const API_BASE_URL = "/api";

interface CreateUserAttributes {
  email: string;
  name: string;
  password: string;
}

interface LoginAttributes {
  email: string;
  password: string;
}

export const signUp = createAsyncThunk<
  User,
  CreateUserAttributes,
  { rejectValue: string }
>("user/signUp", async (user, thunkAPI) => {
  try {
    const res = await axios.post(`${API_BASE_URL}/signup`, user);
    return res.data.data;
  } catch (err) {
    if (err instanceof AxiosError) {
      const message =
        (err.response && err.response.data && err.response.data.message) ||
        err.message ||
        err.toString();
      return thunkAPI.rejectWithValue(message);
    }
    throw err;
  }
});

export const login = createAsyncThunk<
  LoginSuccessResponse,
  LoginAttributes,
  { rejectValue: string }
>("user/login", async (data, thunkAPI) => {
  try {
    const res = await axios.post(`${API_BASE_URL}/login`, data);
    return res.data;
  } catch (err) {
    if (err instanceof AxiosError) {
      const message =
        (err.response && err.response.data && err.response.data.message) ||
        err.message ||
        err.toString();
      return thunkAPI.rejectWithValue(message);
    }
    throw err;
  }
});

export const logout = createAsyncThunk<
  { message: string },
  void,
  { rejectValue: string }
>("user/logout", async (_, thunkAPI) => {
  try {
    const res = await axios.post(`${API_BASE_URL}/logout`, null);
    return res.data;
  } catch (err) {
    if (err instanceof AxiosError) {
      const message =
        (err.response && err.response.data && err.response.data.message) ||
        err.message ||
        err.toString();
      return thunkAPI.rejectWithValue(message);
    }
    throw err;
  }
});

// Remembers the open trip in this tab, so a refresh can bring it back.
export const OPEN_TRIP_KEY = "openTripId";

export const restoreSession = createAsyncThunk<
  User,
  void,
  { state: RootState; dispatch: AppDispatch }
>("user/restoreSession", async (_, { dispatch, getState }) => {
  const { data: user } = await axios.get<User>(`${API_BASE_URL}/user`);

  const tripId = Number(sessionStorage.getItem(OPEN_TRIP_KEY));
  if (tripId) {
    await Promise.all([
      dispatch(getAllTrips(user.id)),
      dispatch(getAllTripItems(tripId)),
      dispatch(getAllScheduleItems(tripId)),
    ]);
    const trip = getState().trip.trips.find(({ id }) => id === tripId);
    if (trip) dispatch(setCurrentTrip(trip));
  }
  return user;
});
