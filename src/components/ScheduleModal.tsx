"use client";

import React, { useState } from "react";
import { Modal } from "flowbite-react";
import { useAppDispatch } from "@/store/hooks";
import { updateTripItem } from "@/store/tripThunk";
import { Trip } from "@/types/trip";
import convertDate, { tripDay } from "@/utils/dateUtils";

export interface Place {
  id: number;
  name: string;
  /** Missing until the place is scheduled. */
  visit?: { start: string; end: string };
}

interface ScheduleModalProps {
  trip: Trip;
  place: Place;
  /** Suggested for a place that has no time yet. */
  suggestedDay: string;
  onSaved: (day: string) => void;
  onClose: () => void;
}

const MINUTE_MS = 60 * 1000;
const LENGTHS = [30, 60, 90, 120, 180, 240, 300, 360, 480];

const inputClass =
  "mt-1 block w-full rounded-lg border border-gray-300 bg-gray-50 p-2.5 text-base text-gray-900 focus:border-blue-500 focus:ring-blue-500";

const describeLength = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [
    hours > 0 && `${hours} ${hours === 1 ? "hour" : "hours"}`,
    (rest > 0 || hours === 0) && `${rest} min`,
  ]
    .filter(Boolean)
    .join(" ");
};

const lengthOf = ({ start, end }: { start: string; end: string }) =>
  Math.round((new Date(end).getTime() - new Date(start).getTime()) / MINUTE_MS);

/** Chooses when to visit a place, without dragging it. */
export default function ScheduleModal({
  trip,
  place: { id, name, visit },
  suggestedDay,
  onSaved,
  onClose,
}: ScheduleModalProps) {
  const dispatch = useAppDispatch();
  const [day, setDay] = useState(visit ? tripDay(visit.start) : suggestedDay);
  const [time, setTime] = useState(
    visit ? tripDay(visit.start, "HH:mm") : "10:00",
  );
  const [minutes, setMinutes] = useState(visit ? lengthOf(visit) : 120);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  // A visit that was resized on the calendar can have any length.
  const lengths = Array.from(new Set([...LENGTHS, minutes])).sort(
    (a, b) => a - b,
  );

  const save = async (start: string | null, end: string | null) => {
    setIsSaving(true);
    setError("");
    const result = await dispatch(updateTripItem({ id, start, end }));
    setIsSaving(false);
    if (updateTripItem.rejected.match(result)) {
      setError(result.payload ?? "Please try again.");
      return;
    }
    if (start) onSaved(day);
    onClose();
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const start = convertDate(`${day}T${time}`);
    const end = new Date(new Date(start).getTime() + minutes * MINUTE_MS);
    save(start, end.toISOString());
  };

  return (
    <Modal show size="md" onClose={onClose}>
      <Modal.Header>{name}</Modal.Header>
      <Modal.Body>
        <form className="space-y-4 text-gray-700" onSubmit={handleSubmit}>
          <label className="block">
            Day
            <input
              type="date"
              className={inputClass}
              value={day}
              min={tripDay(trip.startDate)}
              max={tripDay(trip.endDate)}
              onChange={(event) => setDay(event.target.value)}
              required
            />
          </label>
          <div className="flex gap-4">
            <label className="block w-1/2">
              Start time
              <input
                type="time"
                className={inputClass}
                value={time}
                onChange={(event) => setTime(event.target.value)}
                required
              />
            </label>
            <label className="block w-1/2">
              How long
              <select
                className={inputClass}
                value={minutes}
                onChange={(event) => setMinutes(Number(event.target.value))}
              >
                {lengths.map((length) => (
                  <option key={length} value={length}>
                    {describeLength(length)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="text-sm text-gray-600">
            Your trip is {tripDay(trip.startDate, "MMM d")} to{" "}
            {tripDay(trip.endDate, "MMM d")}. Times are in Toronto time.
          </p>
          {error && (
            <p role="alert" className="text-sm text-red-600">
              That change was not saved. {error}
            </p>
          )}
          <div className="flex justify-end gap-2 font-medium">
            {visit && (
              <button
                type="button"
                disabled={isSaving}
                className="mr-auto rounded-lg border px-4 py-2 text-red-700 hover:bg-red-50 disabled:opacity-50"
                onClick={() => save(null, null)}
              >
                Unschedule
              </button>
            )}
            <button
              type="button"
              className="rounded-lg border px-4 py-2 text-gray-900 hover:bg-gray-100"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-800 disabled:opacity-50"
            >
              Save
            </button>
          </div>
        </form>
      </Modal.Body>
    </Modal>
  );
}
