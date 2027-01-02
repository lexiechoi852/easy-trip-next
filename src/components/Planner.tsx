"use client";

import React, { useState } from "react";
import { useAppSelector } from "@/store/hooks";
import { tripDay } from "@/utils/dateUtils";
import Calendar from "./Calendar";
import SaveError from "./SaveError";
import ScheduleItemContainer from "./ScheduleItemContainer";
import ScheduleModal, { Place } from "./ScheduleModal";

export default function Planner() {
  const { currentTrip } = useAppSelector((state) => state.trip);
  const [place, setPlace] = useState<Place | null>(null);
  const [savedDay, setSavedDay] = useState("");

  return (
    <div className="flex flex-col gap-2 px-2 md:flex-row md:px-0">
      <ScheduleItemContainer onChoose={setPlace} />
      <Calendar day={savedDay} onChoose={setPlace} />
      {place && currentTrip ? (
        <ScheduleModal
          trip={currentTrip}
          place={place}
          suggestedDay={savedDay || tripDay(currentTrip.startDate)}
          onSaved={setSavedDay}
          onClose={() => setPlace(null)}
        />
      ) : (
        <SaveError />
      )}
    </div>
  );
}
