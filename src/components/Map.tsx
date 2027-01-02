"use client";

import React, { useMemo } from "react";
import { GoogleMap, DirectionsRenderer, Marker } from "@react-google-maps/api";
import { useAppSelector } from "@/store/hooks";
import { selectStops } from "@/store/tripSlice";
import { routeKey } from "@/store/tripThunk";
import useGoogleMaps from "@/utils/useGoogleMaps";

export default function Map() {
  const { directions } = useAppSelector((state) => state.trip);
  const stops = useAppSelector(selectStops);
  const routes = Array.from(
    new Set(stops.slice(1).map((stop, i) => routeKey(stops[i], stop))),
  );

  const mapCenter = useMemo(() => ({ lat: 43.6532, lng: -79.3832 }), []);

  const { isLoaded } = useGoogleMaps();

  const mapOptions = useMemo<google.maps.MapOptions>(
    () => ({
      disableDefaultUI: true,
      clickableIcons: true,
      scrollwheel: true,
    }),
    [],
  );

  if (!isLoaded) {
    return (
      <div
        role="status"
        className="animate-pulse space-y-8 md:flex md:items-center md:space-x-8 md:space-y-0"
      >
        <div className="flex h-[40vh] w-full md:h-[calc(100vh-112px)] items-center justify-center rounded bg-gray-300 dark:bg-gray-700">
          <svg
            className="h-10 w-full text-gray-200 dark:text-gray-600"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            viewBox="0 0 20 18"
          >
            <path d="M18 0H2a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2Zm-5.5 4a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm4.376 10.481A1 1 0 0 1 16 15H4a1 1 0 0 1-.895-1.447l3.5-7A1 1 0 0 1 7.468 6a.965.965 0 0 1 .9.5l2.775 4.757 1.546-1.887a1 1 0 0 1 1.618.1l2.541 4a1 1 0 0 1 .028 1.011Z" />
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[40vh] md:h-[calc(100vh-112px)]">
      <GoogleMap
        options={mapOptions}
        zoom={12}
        center={mapCenter}
        mapTypeId={google.maps.MapTypeId.ROADMAP}
        mapContainerStyle={{ height: "100%" }}
      >
        {routes.map((key) => {
          const route = directions[key];
          return (
            route && (
              <DirectionsRenderer
                key={key}
                directions={route}
                options={{ suppressMarkers: true }}
              />
            )
          );
        })}
        {stops.length > 0 &&
          stops.map((event, index) => (
            <Marker
              key={event.id}
              position={{ lat: event.latitude, lng: event.longitude }}
              label={{
                className: "font-bold",
                color: "white",
                text: (index + 1).toString(),
              }}
              icon={{
                url: "/marker.svg",
                scaledSize: new google.maps.Size(30, 40),
              }}
            />
          ))}
      </GoogleMap>
    </div>
  );
}
