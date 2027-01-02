import {
  PayloadAction,
  createSelector,
  createSlice,
  isPending,
  isRejected,
} from "@reduxjs/toolkit";
import { CalendarEvent, ScheduleItem, Trip, TripItem } from "@/types/trip";
import {
  addScheduleItem,
  createTrip,
  deleteTrip,
  getAllScheduleItems,
  getAllTripItems,
  getAllTrips,
  getDirection,
  removeScheduleItem,
  updateTrip,
  updateTripItem,
} from "./tripThunk";

export interface TripState {
  trips: Trip[];
  currentTrip: Trip | null;
  scheduleItems: ScheduleItem[];
  calendarEvents: CalendarEvent[];
  /** By route. Null while Google works it out. */
  directions: Record<string, google.maps.DirectionsResult | null>;
  isLoading: boolean;
  isError: boolean;
  errorMessage: string;
  saveError: string;
}

const initialState: TripState = {
  trips: [],
  currentTrip: null,
  scheduleItems: [],
  calendarEvents: [],
  directions: {},
  isLoading: false,
  isError: false,
  errorMessage: "",
  saveError: "",
};

const toCalendarEvent = ({
  id,
  start,
  end,
  attraction,
}: TripItem): CalendarEvent => ({
  id: id.toString(),
  title: attraction.name,
  description: attraction.description,
  image: attraction.image,
  start,
  end,
  latitude: attraction.latitude,
  longitude: attraction.longitude,
  overlap: false,
});

const toSavedPlace = ({ id, attraction }: TripItem): ScheduleItem => ({
  id,
  attractionId: attraction.id,
  name: attraction.name,
  latitude: attraction.latitude,
  longitude: attraction.longitude,
});

const byStartDate = (a: Trip, b: Trip) =>
  new Date(a.startDate).getTime() - new Date(b.startDate).getTime();

/** Forgets the last trip's places, so they never show under the new trip. */
const openTrip = (state: TripState, trip: Trip) => {
  if (state.currentTrip && state.currentTrip.id !== trip.id) {
    state.calendarEvents = [];
    state.scheduleItems = [];
  }
  state.currentTrip = trip;
};

export const tripSlice = createSlice({
  name: "trip",
  initialState,
  reducers: {
    setCurrentTrip: (state, action: PayloadAction<Trip>) => {
      openTrip(state, action.payload);
    },
    clearSaveError: (state) => {
      state.saveError = "";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createTrip.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(createTrip.fulfilled, (state, action: PayloadAction<Trip>) => {
        state.trips = [...state.trips, action.payload];
        openTrip(state, action.payload);
        state.isLoading = false;
      })
      .addCase(createTrip.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;

        if (action.payload) {
          state.errorMessage = action.payload;
        }
      })
      .addCase(updateTrip.fulfilled, (state, action) => {
        const trip = action.payload;
        state.trips = state.trips
          .map((old) => (old.id === trip.id ? trip : old))
          .sort(byStartDate);
        if (state.currentTrip?.id === trip.id) state.currentTrip = trip;
      })
      .addCase(deleteTrip.fulfilled, (state, { meta }) => {
        const trips = state.trips.filter(({ id }) => id !== meta.arg);
        return state.currentTrip?.id === meta.arg
          ? { ...initialState, trips }
          : { ...state, trips };
      })
      .addCase(getAllTrips.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(
        getAllTrips.fulfilled,
        (state, action: PayloadAction<Trip[]>) => {
          state.trips = action.payload.sort(byStartDate);
          state.isLoading = false;
        },
      )
      .addCase(getAllTrips.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;

        if (action.payload) {
          state.errorMessage = action.payload;
        }
      })
      .addCase(getAllScheduleItems.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(
        getAllScheduleItems.fulfilled,
        (state, action: PayloadAction<ScheduleItem[]>) => {
          state.scheduleItems = action.payload;
          state.isLoading = false;
        },
      )
      .addCase(getAllScheduleItems.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;

        if (action.payload) {
          state.errorMessage = action.payload;
        }
      })
      .addCase(addScheduleItem.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(
        addScheduleItem.fulfilled,
        (state, action: PayloadAction<ScheduleItem>) => {
          state.scheduleItems = [...state.scheduleItems, action.payload];
          state.isLoading = false;
        },
      )
      .addCase(addScheduleItem.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;

        if (action.payload) {
          state.errorMessage = action.payload;
        }
      })
      .addCase(removeScheduleItem.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(
        removeScheduleItem.fulfilled,
        (state, action: PayloadAction<ScheduleItem>) => {
          state.scheduleItems = state.scheduleItems.filter(
            (scheduleItem) => action.payload.id !== scheduleItem.id,
          );
          state.isLoading = false;
        },
      )
      .addCase(removeScheduleItem.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;

        if (action.payload) {
          state.errorMessage = action.payload;
        }
      })
      .addCase(getAllTripItems.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(
        getAllTripItems.fulfilled,
        (state, action: PayloadAction<TripItem[]>) => {
          state.calendarEvents = action.payload.map(toCalendarEvent);
          state.isLoading = false;
        },
      )
      .addCase(getAllTripItems.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;

        if (action.payload) {
          state.errorMessage = action.payload;
        }
      })
      .addCase(updateTripItem.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(
        updateTripItem.fulfilled,
        (state, action: PayloadAction<TripItem>) => {
          const item = action.payload;
          const isOpen = [...state.calendarEvents, ...state.scheduleItems].some(
            ({ id }) => Number(id) === item.id,
          );
          state.isLoading = false;
          if (!isOpen) return;

          state.calendarEvents = state.calendarEvents.filter(
            ({ id }) => Number(id) !== item.id,
          );
          state.scheduleItems = state.scheduleItems.filter(
            ({ id }) => id !== item.id,
          );
          if (item.start) {
            state.calendarEvents.push(toCalendarEvent(item));
          } else {
            state.scheduleItems.push(toSavedPlace(item));
          }
        },
      )
      .addCase(updateTripItem.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;

        if (action.payload) {
          state.errorMessage = action.payload;
        }
      })
      .addCase(getDirection.pending, (state, { meta }) => {
        state.directions[meta.arg] = null;
      })
      .addCase(getDirection.fulfilled, (state, { meta, payload }) => {
        state.directions[meta.arg] = payload;
      })
      .addCase(getDirection.rejected, (state, { meta }) => {
        delete state.directions[meta.arg];
      })
      .addMatcher(
        isPending(addScheduleItem, removeScheduleItem, updateTripItem),
        (state) => {
          state.saveError = "";
        },
      )
      .addMatcher(
        isRejected(addScheduleItem, removeScheduleItem, updateTripItem),
        (state, action) => {
          state.saveError = String(action.payload ?? "Please try again.");
        },
      );
  },
});

export const { setCurrentTrip, clearSaveError } = tripSlice.actions;

export const selectStops = createSelector(
  (state: { trip: TripState }) => state.trip.calendarEvents,
  (events) =>
    [...events].sort(
      (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime(),
    ),
);

export default tripSlice.reducer;
