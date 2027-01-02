"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getAllScheduleItems } from "@/store/tripThunk";
import SelectedAttraction from "./SelectedAttraction";

export default function SelectedContainer() {
  const dispatch = useAppDispatch();

  const { currentTrip, scheduleItems } = useAppSelector((state) => state.trip);

  useEffect(() => {
    if (currentTrip) {
      dispatch(getAllScheduleItems(currentTrip.id));
    }
  }, [dispatch, currentTrip]);

  return (
    <>
      {scheduleItems.length > 0 && (
        <Link
          href="/calendar"
          className="fixed inset-x-4 bottom-4 z-10 rounded-lg bg-sky-700 p-3 text-center font-bold text-white shadow-lg md:hidden"
        >
          Plan your trip ({scheduleItems.length})
        </Link>
      )}
      <div className="hidden max-w-[350px] rounded-lg border shadow-lg md:block">
        <div className="text-center text-lg font-semibold text-gray-800">
          Selected Attractions
        </div>
        {scheduleItems && scheduleItems.length > 0 ? (
          <div>
            {scheduleItems.map((scheduleItem, index) => (
              <SelectedAttraction
                key={scheduleItem.id}
                attraction={scheduleItem}
                index={index}
              />
            ))}
            <Link
              href="/calendar"
              className="m-2 flex rounded-lg bg-sky-700 p-2 font-bold hover:bg-sky-500"
            >
              <svg
                className="mr-2 h-6 w-6 text-white"
                aria-hidden="true"
                xmlns="http://www.w3.org/2000/svg"
                fill="currentColor"
                viewBox="0 0 18 20"
              >
                <path d="m17.914 18.594-8-18a1 1 0 0 0-1.828 0l-8 18a1 1 0 0 0 1.157 1.376L8 18.281V9a1 1 0 0 1 2 0v9.281l6.758 1.689a1 1 0 0 0 1.156-1.376Z" />
              </svg>
              <div className="text-white">Plan your trip NOW</div>
            </Link>
          </div>
        ) : (
          <div className="relative m-2 flex items-center rounded border border-red-400 bg-red-100 px-4 py-3 text-red-700">
            <svg
              className="mr-2 h-6 w-6 text-red-700"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 20 16"
            >
              <path
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M10 8v4m0 0-2-2m2 2 2-2M3 5v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V5H3ZM2 1h16a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1Z"
              />
            </svg>
            <span className="block sm:inline">No Items</span>
          </div>
        )}
      </div>
    </>
  );
}
