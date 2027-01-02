"use client";

import React, { useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { logout } from "@/store/userThunk";

export default function LogoutButton() {
  const { user, isLoading } = useAppSelector((state) => state.user);
  const dispatch = useAppDispatch();
  const [hasFailed, setHasFailed] = useState(false);

  if (!user) {
    return null;
  }

  const handleClick = async () => {
    const result = await dispatch(logout());
    setHasFailed(logout.rejected.match(result));
  };

  return (
    <>
      {hasFailed && (
        <span role="alert" className="text-sm text-red-600">
          You are still logged in. Check your connection and try again.
        </span>
      )}
      <button
        type="button"
        disabled={isLoading}
        onClick={handleClick}
        className="py-2 text-sm font-semibold leading-6 text-gray-900 hover:underline disabled:opacity-50"
      >
        Log out
      </button>
    </>
  );
}
