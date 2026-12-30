"use client";

import React, { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import getAllAttractions from "@/store/attractionThunk";
import AttractionCard from "./AttractionCard";

export default function AttractionList() {
  const dispatch = useAppDispatch();
  const { attractions } = useAppSelector((state) => state.attraction);

  useEffect(() => {
    dispatch(getAllAttractions());
  }, [dispatch]);

  return (
    <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {attractions.length > 0 &&
        attractions.map((attraction) => (
          <AttractionCard key={attraction.id} attraction={attraction} />
        ))}
    </div>
  );
}
