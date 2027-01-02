import React from "react";
import SimpleMap from "@/components/SimpleMap";
import AttractionList from "@/components/AttractionList";
import SelectedContainer from "@/components/SelectedContainer";
import SaveError from "@/components/SaveError";
import ProtectedRoute from "@/components/ProtectedRoute";

export const metadata = {
  title: "Attractions",
  description: `Explore attractions in Toronto`,
};

export default async function Page() {
  return (
    <ProtectedRoute>
      <div className="flex flex-col">
        <SaveError />
        <SimpleMap />
        <div className="mx-auto mb-20 mt-4 grid grid-cols-1 gap-2 px-4 md:mb-8 md:grid-cols-4 md:px-0">
          <div>
            <SelectedContainer />
          </div>
          <div className="md:col-span-3">
            <AttractionList />
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
