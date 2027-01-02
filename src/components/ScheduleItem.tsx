import React from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { removeScheduleItem } from "@/store/tripThunk";
import { ScheduleItem } from "@/types/trip";
import { Place } from "./ScheduleModal";
import TrashBinIcon from "./icons/TrashBinIcon";

interface ScheduleItemProps {
  attraction: ScheduleItem;
  onChoose: (place: Place) => void;
}

export default function Schedule({ attraction, onChoose }: ScheduleItemProps) {
  const dispatch = useAppDispatch();

  const { scheduleItems } = useAppSelector((state) => state.trip);

  const removeAttraction = () => {
    const scheduleItem = scheduleItems.find(
      (scheduleItem) => scheduleItem.id === attraction.id,
    );

    if (scheduleItem) {
      dispatch(removeScheduleItem(scheduleItem.id));
    }
  };

  return (
    <div
      className="fc-event relative m-2 flex cursor-grab rounded-lg border bg-cyan-700 p-2"
      data-item-id={attraction.id}
      title={attraction.name}
    >
      <button
        type="button"
        className="grow text-left font-semibold text-white"
        onClick={() => onChoose({ id: attraction.id, name: attraction.name })}
      >
        {attraction.name}
      </button>
      <button
        type="button"
        className="ml-2"
        onClick={removeAttraction}
        aria-label="remove attraction"
      >
        <TrashBinIcon className="text-white" />
      </button>
    </div>
  );
}
