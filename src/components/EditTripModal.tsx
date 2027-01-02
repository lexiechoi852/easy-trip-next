"use client";

import React, { useState } from "react";
import { Modal } from "flowbite-react";
import { useAppDispatch } from "@/store/hooks";
import {
  findPlacesOutside,
  updateTrip,
  updateTripItem,
} from "@/store/tripThunk";
import { Trip, TripItem } from "@/types/trip";
import convertDate, { tripDay } from "@/utils/dateUtils";

interface EditTripModalProps {
  trip: Trip;
  onClose: () => void;
}

const inputClass =
  "mt-1 block w-full rounded-lg border border-gray-300 bg-gray-50 p-2.5 text-sm text-gray-900 focus:border-blue-500 focus:ring-blue-500";

export default function EditTripModal({ trip, onClose }: EditTripModalProps) {
  const dispatch = useAppDispatch();
  const [name, setName] = useState(trip.name);
  const [startDay, setStartDay] = useState(tripDay(trip.startDate));
  const [endDay, setEndDay] = useState(tripDay(trip.endDate));
  const [outside, setOutside] = useState<TripItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    // Places first. If one fails, the dates stay as they were and saving again finishes the job.
    for (const { id } of outside) {
      await dispatch(updateTripItem({ id, start: null, end: null })).unwrap();
    }
    await dispatch(
      updateTrip({
        id: trip.id,
        name,
        startDate: convertDate(startDay),
        endDate: convertDate(endDay),
      }),
    ).unwrap();
    onClose();
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    try {
      const haveDatesChanged =
        startDay !== tripDay(trip.startDate) ||
        endDay !== tripDay(trip.endDate);
      if (haveDatesChanged && outside.length === 0) {
        const places = await dispatch(
          findPlacesOutside({ tripId: trip.id, startDay, endDay }),
        ).unwrap();
        if (places.length > 0) {
          setOutside(places);
          return;
        }
      }
      await save();
    } catch (err) {
      setOutside([]);
      setError(
        typeof err === "string"
          ? err
          : "Something went wrong. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const isWarning = outside.length > 0;

  return (
    <Modal show size="md" onClose={onClose}>
      <Modal.Header>
        {isWarning ? "Some places are outside the new dates" : "Edit trip"}
      </Modal.Header>
      <Modal.Body>
        <form className="space-y-4 text-gray-700" onSubmit={handleSubmit}>
          {isWarning ? (
            <>
              <p>
                These places will lose their times and go back to your saved
                list, so you can schedule them again:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                {outside.map(({ id, start, attraction }) => (
                  <li key={id}>
                    {attraction.name}, {tripDay(start, "d MMM")}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <label className="block">
                Name
                <input
                  className={inputClass}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={255}
                  required
                />
              </label>
              <div className="flex flex-col gap-4 sm:flex-row">
                <label className="block sm:w-1/2">
                  First day
                  <input
                    type="date"
                    className={inputClass}
                    value={startDay}
                    onChange={(event) => setStartDay(event.target.value)}
                    required
                  />
                </label>
                <label className="block sm:w-1/2">
                  Last day
                  <input
                    type="date"
                    className={inputClass}
                    value={endDay}
                    min={startDay}
                    onChange={(event) => setEndDay(event.target.value)}
                    required
                  />
                </label>
              </div>
            </>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 font-medium">
            <button
              type="button"
              className="rounded-lg border px-4 py-2 text-gray-900 hover:bg-gray-100"
              onClick={isWarning ? () => setOutside([]) : onClose}
            >
              {isWarning ? "Back" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {isWarning ? "Move them and save" : "Save"}
            </button>
          </div>
        </form>
      </Modal.Body>
    </Modal>
  );
}
