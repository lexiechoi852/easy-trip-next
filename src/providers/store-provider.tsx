"use client";

import React, { useEffect } from "react";
import { Provider } from "react-redux";
import { OPEN_TRIP_KEY } from "@/store/tripThunk";
import { restoreSession } from "@/store/userThunk";
import { store } from "../store/index";

export default function StoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    store.dispatch(restoreSession());
    return store.subscribe(() => {
      const { currentTrip } = store.getState().trip;
      if (currentTrip) {
        sessionStorage.setItem(OPEN_TRIP_KEY, String(currentTrip.id));
      }
    });
  }, []);

  return <Provider store={store}>{children}</Provider>;
}
