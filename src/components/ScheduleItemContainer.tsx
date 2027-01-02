"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { Draggable } from "@fullcalendar/interaction";
import { useAppSelector } from "@/store/hooks";
import ScheduleItem from "./ScheduleItem";
import { Place } from "./ScheduleModal";
import PaperPlaneIcon from "./icons/PaperPlaneIcon";

interface ScheduleItemContainerProps {
  onChoose: (place: Place) => void;
}

export default function ScheduleItemContainer({
  onChoose,
}: ScheduleItemContainerProps) {
  const createDraggleItems = () => {
    const draggableEl: HTMLElement | null =
      document.getElementById("external-events");

    if (draggableEl) {
      new Draggable(draggableEl, {
        itemSelector: ".fc-event",
      });
    }
  };

  useEffect(() => {
    createDraggleItems();
  }, []);

  const { scheduleItems, calendarEvents } = useAppSelector(
    (state) => state.trip,
  );

  return (
    <div
      className="shrink-0 rounded-lg md:w-[260px] border shadow-lg"
      id="external-events"
    >
      <div className="text-center text-lg font-semibold text-gray-800">
        Unplanned Attractions
      </div>
      {scheduleItems && scheduleItems.length > 0 ? (
        <div>
          <p className="px-2 text-center text-sm text-gray-600">
            <span className="md:hidden">
              Tap a place to choose its day and time.
            </span>
            <span className="hidden md:inline">
              Drag a place onto the calendar, or click it to choose a time.
            </span>
          </p>
          {scheduleItems.map((scheduleItem) => (
            <ScheduleItem
              key={scheduleItem.id}
              attraction={scheduleItem}
              onChoose={onChoose}
            />
          ))}
        </div>
      ) : (
        <div>
          {calendarEvents && calendarEvents.length > 0 ? (
            <Link
              href="/itinerary"
              className="m-2 flex rounded-lg bg-sky-700 p-2 font-bold hover:bg-sky-500"
            >
              <PaperPlaneIcon />
              <div className="text-white">Check out the itinerary</div>
            </Link>
          ) : (
            <Link
              href="/attractions"
              className="m-2 flex rounded-lg bg-sky-700 p-2 font-bold hover:bg-sky-500"
            >
              <PaperPlaneIcon />
              <div className="text-white">
                Find Attractions you want to visit
              </div>
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
