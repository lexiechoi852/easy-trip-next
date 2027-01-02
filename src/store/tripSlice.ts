import {
  PayloadAction,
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
  sortedTripEvents: CalendarEvent[];
  tripDirections: google.maps.DirectionsResult[];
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
  sortedTripEvents: [],
  tripDirections: [],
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

export const tripSlice = createSlice({
  name: "trip",
  initialState,
  reducers: {
    setCurrentTrip: (state, action: PayloadAction<Trip>) => {
      state.currentTrip = action.payload;
    },
    clearSaveError: (state) => {
      state.saveError = "";
    },
    sortTripEvents: (state) => {
      state.sortedTripEvents = state.calendarEvents.sort((a, b) => {
        return (new Date(a.start) as any) - (new Date(b.start) as any);
      });
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createTrip.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(createTrip.fulfilled, (state, action: PayloadAction<Trip>) => {
        state.trips = [...state.trips, action.payload];
        state.currentTrip = action.payload;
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
      .addCase(getDirection.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(
        getDirection.fulfilled,
        (state, action: PayloadAction<google.maps.DirectionsResult>) => {
          state.tripDirections = [...state.tripDirections, action.payload];
          state.isLoading = false;
        },
      )
      .addCase(getDirection.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;

        if (action.payload) {
          state.errorMessage = action.payload;
        }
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

export const { setCurrentTrip, clearSaveError, sortTripEvents } =
  tripSlice.actions;

export default tripSlice.reducer;
