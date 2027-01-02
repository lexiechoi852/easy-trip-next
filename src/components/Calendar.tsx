"use client";

import React, { useEffect, useMemo, useRef } from "react";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getAllTripItems, updateTripItem } from "@/store/tripThunk";
import { fromCalendarTime, toCalendarTime, tripDay } from "@/utils/dateUtils";
import SaveError from "./SaveError";

const FIRST_VISIT_MS = 2 * 60 * 60 * 1000;

export default function Calendar() {
  const dispatch = useAppDispatch();

  const { calendarEvents, currentTrip } = useAppSelector((state) => state.trip);

  useEffect(() => {
    if (currentTrip) {
      dispatch(getAllTripItems(currentTrip.id));
    }
  }, [dispatch, currentTrip]);

  // A new list on every render would make the calendar redraw and undo a drag in progress.
  const events = useMemo(
    () =>
      calendarEvents.map((event) => ({
        ...event,
        start: toCalendarTime(event.start),
        end: toCalendarTime(event.end),
      })),
    [calendarEvents],
  );
  const now = () => toCalendarTime(new Date().toISOString());

  const calendarRef = useRef(null);

  const handleEventChange = async (eventInfo: any) => {
    const result = await dispatch(
      updateTripItem({
        id: Number(eventInfo.event.id),
        start: fromCalendarTime(eventInfo.event.start),
        end: fromCalendarTime(eventInfo.event.end),
      }),
    );
    if (updateTripItem.rejected.match(result)) eventInfo.revert();
  };

  const handleExternalEventDrop = (dropInfo: any) => {
    dispatch(
      updateTripItem({
        id: Number(dropInfo.draggedEl.dataset.itemId),
        start: fromCalendarTime(dropInfo.date),
        end: fromCalendarTime(
          new Date(dropInfo.date.getTime() + FIRST_VISIT_MS),
        ),
      }),
    );
  };

  const handleEventClick = (info: any) => {
    console.log(info, "handleEventClick info");
  };

  const isInsideCalendar = (point: { x: number; y: number }, element: any) => {
    const rect = element.elRef.current.getBoundingClientRect();
    const top = rect.top + window.scrollY;
    const bottom = rect.bottom + window.scrollY;
    const left = rect.left + window.scrollX;
    const right = rect.right + window.scrollX;

    return (
      point.x >= left && point.x <= right && point.y >= top && point.y <= bottom
    );
  };

  const handleEventDrag = async (eventInfo: any) => {
    if (!calendarRef.current) return;
    if (
      isInsideCalendar(
        { x: eventInfo.jsEvent.pageX, y: eventInfo.jsEvent.pageY },
        calendarRef.current!,
      )
    )
      return;
    const { event } = eventInfo;
    event.setProp("display", "none");
    const result = await dispatch(
      updateTripItem({ id: Number(event.id), start: null, end: null }),
    );
    if (updateTripItem.rejected.match(result)) event.setProp("display", "auto");
  };

  return (
    <div className="h-full w-full rounded-lg border p-2">
      <SaveError />
      <p className="mb-2 text-sm text-gray-600">Times are in Toronto time.</p>
      <FullCalendar
        plugins={[timeGridPlugin, interactionPlugin]}
        ref={calendarRef}
        eventDurationEditable
        initialView="timeGridWeek"
        timeZone="UTC"
        now={now}
        initialDate={currentTrip ? tripDay(currentTrip.startDate) : now()}
        allDaySlot={false}
        events={events}
        eventDrop={handleEventChange}
        drop={handleExternalEventDrop}
        eventClick={handleEventClick}
        eventResize={handleEventChange}
        eventDragStop={handleEventDrag}
        businessHours={{ daysOfWeek: [0, 1, 2, 3, 4, 5, 6] }}
        editable
        droppable
      />
    </div>
  );
}
