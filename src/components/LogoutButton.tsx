"use client";

import React from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { logout } from "@/store/userThunk";

export default function LogoutButton() {
  const { accessToken, isLoading } = useAppSelector((state) => state.user);
  const dispatch = useAppDispatch();

  if (!accessToken) {
    return null;
  }

  return (
    <button
      type="button"
      disabled={isLoading}
      onClick={() => dispatch(logout())}
      className="text-sm font-semibold leading-6 text-gray-900 hover:underline disabled:opacity-50"
    >
      Log out
    </button>
  );
}
