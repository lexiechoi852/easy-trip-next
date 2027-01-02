"use client";

import React, { useEffect, useMemo, useRef } from "react";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getAllTripItems, updateTripItem } from "@/store/tripThunk";
import { fromCalendarTime, toCalendarTime, tripDay } from "@/utils/dateUtils";
import useIsMobile from "@/utils/useIsMobile";
import { Place } from "./ScheduleModal";

const FIRST_VISIT_MS = 2 * 60 * 60 * 1000;

interface CalendarProps {
  /** The day to show. Empty for the first day of the trip. */
  day: string;
  onChoose: (place: Place) => void;
}

export default function Calendar({ day, onChoose }: CalendarProps) {
  const dispatch = useAppDispatch();
  const isMobile = useIsMobile();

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

  const calendarRef = useRef<FullCalendar>(null);

  useEffect(() => {
    if (day) calendarRef.current?.getApi().gotoDate(day);
  }, [day]);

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
    const { id, title, start, end } = calendarEvents.find(
      (event) => event.id === info.event.id,
    )!;
    onChoose({ id: Number(id), name: title, visit: { start, end } });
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
    const { jsEvent } = eventInfo;
    // A touch keeps its position in a list of fingers.
    const point = jsEvent.changedTouches?.[0] ?? jsEvent;
    if (
      isInsideCalendar({ x: point.pageX, y: point.pageY }, calendarRef.current!)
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
    <div className="h-full w-full min-w-0 rounded-lg border p-2 max-md:[&_.fc-toolbar-title]:text-lg">
      <p className="mb-2 text-sm text-gray-600">Times are in Toronto time.</p>
      <FullCalendar
        plugins={[timeGridPlugin, interactionPlugin]}
        key={isMobile ? "day" : "week"}
        ref={calendarRef}
        eventDurationEditable
        initialView={isMobile ? "timeGridDay" : "timeGridWeek"}
        height={isMobile ? "70vh" : undefined}
        timeZone="UTC"
        now={now}
        initialDate={
          day || (currentTrip ? tripDay(currentTrip.startDate) : now())
        }
        allDaySlot={false}
        events={events}
        eventDrop={handleEventChange}
        drop={handleExternalEventDrop}
        eventClick={handleEventClick}
        eventInteractive
        eventResize={handleEventChange}
        eventDragStop={handleEventDrag}
        businessHours={{ daysOfWeek: [0, 1, 2, 3, 4, 5, 6] }}
        editable
        droppable
      />
    </div>
  );
}
