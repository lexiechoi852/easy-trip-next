import { useLoadScript } from "@react-google-maps/api";

const libraries: "places"[] = ["places"];

export default function useGoogleMaps() {
  return useLoadScript({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY as string,
    libraries,
  });
}
