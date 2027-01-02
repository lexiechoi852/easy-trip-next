"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Trip } from "@/types/trip";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setCurrentTrip } from "@/store/tripSlice";
import { getAllTrips } from "@/store/tripThunk";
import getAllAttractions from "@/store/attractionThunk";
import { tripDay } from "@/utils/dateUtils";
import EditTripModal from "./EditTripModal";
import DeleteTripModal from "./DeleteTripModal";

export default function RecentTrips() {
  const dispatch = useAppDispatch();
  const router = useRouter();

  const { user } = useAppSelector((state) => state.user);
  const { trips } = useAppSelector((state) => state.trip);

  const [editing, setEditing] = useState<Trip | null>(null);
  const [deleting, setDeleting] = useState<Trip | null>(null);

  useEffect(() => {
    if (user) {
      dispatch(getAllTrips(user.id));
    }
    dispatch(getAllAttractions());
  }, [dispatch, user]);

  const selectTrip = (trip: Trip) => {
    dispatch(setCurrentTrip(trip));
    router.push("/attractions");
  };

  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-4xl font-medium text-gray-900">Recent Trips</h2>
      <div className="mx-auto flex w-full flex-wrap md:w-auto justify-start gap-4">
        {trips.length > 0 ? (
          trips.map((trip) => (
            <div
              key={trip.id}
              className="flex w-full max-w-md flex-col md:w-auto gap-2 md:max-w-xs lg:max-w-[250px] xl:max-w-xs"
            >
              <button
                type="button"
                className="group flex flex-col gap-2 text-left"
                onClick={() => selectTrip(trip)}
              >
                <div className="h-full w-full overflow-hidden rounded-lg">
                  <Image
                    src="/toronto.jpeg"
                    width={450}
                    height={450}
                    className="h-40 w-full object-cover transition-transform md:h-auto group-hover:scale-110"
                    alt="Picture of Toronto"
                  />
                </div>
                <div className="flex w-full items-start gap-2 text-gray-700">
                  <div className="line-clamp-2 min-w-0 break-words text-lg font-bold">
                    {trip.name}
                  </div>
                  <div className="ml-auto shrink-0 text-sm leading-7">
                    {tripDay(trip.startDate, "dd MMM")} -{" "}
                    {tripDay(trip.endDate, "dd MMM")}
                  </div>
                </div>
              </button>
              <div className="flex gap-2 text-sm font-medium">
                <button
                  type="button"
                  aria-label={`Edit ${trip.name}`}
                  className="rounded-lg border px-3 py-1.5 text-gray-900 hover:bg-gray-100"
                  onClick={() => setEditing(trip)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${trip.name}`}
                  className="rounded-lg border px-3 py-1.5 text-red-700 hover:bg-red-50"
                  onClick={() => setDeleting(trip)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="mt-4 leading-relaxed text-gray-900">
            You haven’t created anything yet. Choose your dates to plan a new
            trip.
          </div>
        )}
      </div>
      {editing && (
        <EditTripModal trip={editing} onClose={() => setEditing(null)} />
      )}
      {deleting && (
        <DeleteTripModal trip={deleting} onClose={() => setDeleting(null)} />
      )}
    </div>
  );
}
