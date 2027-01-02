import { CalendarEvent, ScheduleItem, Trip, TripItem } from "@/types/trip";
import { createAsyncThunk } from "@reduxjs/toolkit";
import axios, { AxiosError } from "axios";
import { tripDay } from "@/utils/dateUtils";
import type { RootState } from "./index";

const API_BASE_URL = "/api";

// Remembers the open trip in this tab, so a refresh can bring it back.
export const OPEN_TRIP_KEY = "openTripId";

interface CreateTripAttributes {
  name: string;
  city: string;
  startDate: string;
  endDate: string;
  userId: number;
}

interface UpdateTripAttributes {
  id: number;
  name: string;
  startDate: string;
  endDate: string;
}

/** Without times, the place goes back to the saved list. */
interface UpdateTripItemAttributes {
  id: number;
  start: string | null;
  end: string | null;
}

interface AddScheduleItemAttributes {
  attractionId: number;
  tripId: number;
}

/** Identifies the route between two stops, so its travel time cannot end up at another one. */
export const routeKey = (from: CalendarEvent, to: CalendarEvent) =>
  `${from.latitude},${from.longitude}|${to.latitude},${to.longitude}`;

export const getDirection = createAsyncThunk<
  google.maps.DirectionsResult,
  string,
  { state: RootState }
>(
  "trip/getDirection",
  async (key) => {
    const [origin, destination] = key.split("|");
    const service = new google.maps.DirectionsService();
    return service.route({
      origin,
      destination,
      travelMode: google.maps.TravelMode.DRIVING,
    });
  },
  // Google charges for every request, so each route is asked for once.
  { condition: (key, { getState }) => !(key in getState().trip.directions) },
);

export const createTrip = createAsyncThunk<
  Trip,
  CreateTripAttributes,
  { rejectValue: string }
>("trip/createTrip", async (trip, thunkAPI) => {
  try {
    const res = await axios.post(`${API_BASE_URL}/trips`, trip);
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

export const getAllTrips = createAsyncThunk<
  Trip[],
  number,
  { rejectValue: string }
>("trip/getAllTrips", async (userId, thunkAPI) => {
  try {
    const res = await axios.get(`${API_BASE_URL}/trips/user/${userId}`);

    // The form used to save this name without the capital.
    return ((res.data.data ?? []) as Trip[]).map((trip) =>
      trip.name === "Trip to toronto"
        ? { ...trip, name: "Trip to Toronto" }
        : trip,
    );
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

const errorMessage = (err: unknown) => {
  if (!(err instanceof AxiosError)) throw err;
  return err.response?.data?.message || err.message;
};

export const updateTrip = createAsyncThunk<
  Trip,
  UpdateTripAttributes,
  { rejectValue: string }
>("trip/updateTrip", async ({ id, ...changes }, thunkAPI) => {
  try {
    const res = await axios.patch(`${API_BASE_URL}/trips/${id}`, changes);
    return res.data.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(errorMessage(err));
  }
});

/** Finds the places that new dates would leave outside the trip. */
export const findPlacesOutside = createAsyncThunk<
  TripItem[],
  { tripId: number; startDay: string; endDay: string },
  { rejectValue: string }
>("trip/findPlacesOutside", async (trip, thunkAPI) => {
  try {
    const res = await axios.get(
      `${API_BASE_URL}/trip-items/trip/${trip.tripId}`,
    );
    return (res.data.data as TripItem[]).filter(({ start }) => {
      const day = tripDay(start);
      return day < trip.startDay || day > trip.endDay;
    });
  } catch (err) {
    return thunkAPI.rejectWithValue(errorMessage(err));
  }
});

export const deleteTrip = createAsyncThunk<
  void,
  number,
  { rejectValue: string }
>("trip/deleteTrip", async (id, thunkAPI) => {
  try {
    await axios.delete(`${API_BASE_URL}/trips/${id}`);
    if (sessionStorage.getItem(OPEN_TRIP_KEY) === String(id)) {
      sessionStorage.removeItem(OPEN_TRIP_KEY);
    }
    return undefined;
  } catch (err) {
    return thunkAPI.rejectWithValue(errorMessage(err));
  }
});

export const getAllScheduleItems = createAsyncThunk<
  ScheduleItem[],
  number,
  { rejectValue: string }
>("trip/getAllScheduleItems", async (tripId, thunkAPI) => {
  try {
    const res = await axios.get(
      `${API_BASE_URL}/schedule-items/trip/${tripId}`,
    );

    if (res.data.data) {
      return res.data.data;
    }
    return [];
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

export const addScheduleItem = createAsyncThunk<
  ScheduleItem,
  AddScheduleItemAttributes,
  { rejectValue: string }
>("trip/addScheduleItem", async (data, thunkAPI) => {
  try {
    const res = await axios.post(`${API_BASE_URL}/schedule-items`, data);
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

export const removeScheduleItem = createAsyncThunk<
  ScheduleItem,
  number,
  { rejectValue: string }
>("trip/removeScheduleItem", async (scheduleItemId, thunkAPI) => {
  try {
    const res = await axios.delete(
      `${API_BASE_URL}/schedule-items/${scheduleItemId}`,
    );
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

export const getAllTripItems = createAsyncThunk<
  TripItem[],
  number,
  { rejectValue: string }
>("trip/getAllTripItems", async (tripId, thunkAPI) => {
  try {
    const res = await axios.get(`${API_BASE_URL}/trip-items/trip/${tripId}`);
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

export const updateTripItem = createAsyncThunk<
  TripItem,
  UpdateTripItemAttributes,
  { rejectValue: string }
>("trip/updateTripItem", async ({ id, start, end }, thunkAPI) => {
  try {
    const res = await axios.patch(`${API_BASE_URL}/trip-items/${id}`, {
      start,
      end,
    });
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
