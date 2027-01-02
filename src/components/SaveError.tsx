"use client";

import React, { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearSaveError } from "@/store/tripSlice";

/** Says that the last change to a trip's places was not saved. */
export default function SaveError() {
  const dispatch = useAppDispatch();
  const { saveError } = useAppSelector((state) => state.trip);

  // A message from another page no longer helps here.
  useEffect(() => {
    dispatch(clearSaveError());
  }, [dispatch]);

  if (!saveError) return null;

  return (
    <div
      role="alert"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-start gap-4 rounded-lg border border-red-400 bg-red-100 px-4 py-3 text-red-700 shadow-lg"
    >
      <span>That change was not saved. {saveError}</span>
      <button
        type="button"
        aria-label="Close message"
        className="ml-auto font-bold"
        onClick={() => dispatch(clearSaveError())}
      >
        ✕
      </button>
    </div>
  );
}
