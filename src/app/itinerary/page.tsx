import React from "react";
import TripList from "@/components/TripList";
import Map from "@/components/Map";
import ProtectedRoute from "@/components/ProtectedRoute";

export const metadata = {
  title: "Itinerary",
  description: `Visualize Schedule for your trip`,
};

export default function page() {
  return (
    <ProtectedRoute>
      <div className="flex flex-col md:flex-row">
        <div className="order-last px-4 md:order-none md:w-1/2 md:px-0">
          <TripList />
        </div>
        <div className="md:w-1/2">
          <Map />
        </div>
      </div>
    </ProtectedRoute>
  );
}
