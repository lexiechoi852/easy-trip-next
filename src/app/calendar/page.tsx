import React from "react";
import Planner from "@/components/Planner";
import ProtectedRoute from "@/components/ProtectedRoute";

export const metadata = {
  title: "Calendar",
  description: `Plan your next trip here`,
};

export default function page() {
  return (
    <ProtectedRoute>
      <Planner />
    </ProtectedRoute>
  );
}
