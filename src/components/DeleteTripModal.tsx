"use client";

import React, { useState } from "react";
import { Modal } from "flowbite-react";
import { useAppDispatch } from "@/store/hooks";
import { deleteTrip } from "@/store/tripThunk";
import { Trip } from "@/types/trip";

interface DeleteTripModalProps {
  trip: Trip;
  onClose: () => void;
}

export default function DeleteTripModal({
  trip,
  onClose,
}: DeleteTripModalProps) {
  const dispatch = useAppDispatch();
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  const handleDelete = async () => {
    setIsDeleting(true);
    const result = await dispatch(deleteTrip(trip.id));
    if (deleteTrip.fulfilled.match(result)) {
      onClose();
      return;
    }
    setError(result.payload ?? "Something went wrong. Please try again.");
    setIsDeleting(false);
  };

  return (
    <Modal show size="md" onClose={onClose}>
      <Modal.Header>Delete this trip?</Modal.Header>
      <Modal.Body className="space-y-4">
        <p className="break-words text-gray-700">
          “{trip.name}” and all its places will be deleted. You can’t undo this.
        </p>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 font-medium">
          <button
            type="button"
            className="rounded-lg border px-4 py-2 text-gray-900 hover:bg-gray-100"
            onClick={onClose}
          >
            Keep trip
          </button>
          <button
            type="button"
            disabled={isDeleting}
            className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-50"
            onClick={handleDelete}
          >
            Delete trip
          </button>
        </div>
      </Modal.Body>
    </Modal>
  );
}
