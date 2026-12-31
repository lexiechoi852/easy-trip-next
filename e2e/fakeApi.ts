import type { Page, Route } from "@playwright/test";

interface Item {
  id: number;
  tripId: number;
  attractionId: number;
  start?: string;
  end?: string;
}

const attraction = (
  id: number,
  name: string,
  latitude: number,
  longitude: number,
) => ({
  id,
  name,
  description: `About ${name}`,
  postalCode: "M5V3L9",
  address: "1 Test Street",
  placeId: `place-${id}`,
  latitude,
  longitude,
  image: `https://upload.wikimedia.org/wikipedia/commons/a/ab/${id}.jpg`,
  url: "https://example.test",
  countryCode: "1",
  telephone: "4165550100",
  city: "Toronto",
  openingHours: [],
});

export const attractions = [
  attraction(1, "Royal Ontario Museum", 43.6677, -79.3948),
  attraction(2, "CN Tower", 43.6426, -79.3871),
];

const user = { id: 7, name: "Sam", email: "sam@example.test" };
const TOKEN = "test-token";

const pixel = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

// Stands in for the parts of the Google Maps script that the app calls.
const googleMapsScript = `
  class Overlay {
    constructor(options) { this.options = options; }
    setMap() {} setOptions() {} setPosition() {} setLabel() {} setIcon() {}
    setDirections() {} setCenter() {} setZoom() {} setMapTypeId() {}
    addListener() { return { remove() {} }; }
  }
  class DirectionsService {
    route() {
      return Promise.resolve({
        routes: [{ legs: [{ duration: { text: "12 mins" } }] }],
      });
    }
  }
  window.google = { maps: {
    Map: Overlay, Marker: Overlay, DirectionsRenderer: Overlay, OverlayView: Overlay,
    Size: class {}, LatLng: class {}, DirectionsService,
    MapTypeId: { ROADMAP: "roadmap" }, TravelMode: { DRIVING: "DRIVING" },
    event: { removeListener() {}, clearInstanceListeners() {} },
  } };
  const callback = new URL(document.currentScript.src).searchParams.get("callback");
  if (callback) window[callback]();
`;

/** Serves the backend, map script and photos from memory. */
export default async function fakeApi(page: Page) {
  const trips: Record<string, unknown>[] = [];
  let saved: Item[] = [];
  let scheduled: Item[] = [];
  let logouts = 0;
  let nextId = 100;

  const savedResource = (item: Item) => {
    const place = attractions.find(({ id }) => id === item.attractionId)!;
    return {
      ...item,
      name: place.name,
      latitude: place.latitude,
      longitude: place.longitude,
    };
  };
  const scheduledResource = (item: Item) => ({
    id: item.id,
    start: item.start,
    end: item.end,
    overlap: false,
    attraction: attractions.find(({ id }) => id === item.attractionId),
  });

  const handle = async (route: Route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace("/api", "");
    const call = `${request.method()} ${path}`;
    const id = Number(path.split("/").pop());
    const reply = (data: unknown, status = 200) =>
      route.fulfill({ status, json: data });

    if (call === "POST /login") {
      const { password } = request.postDataJSON();
      return password === "correct-password"
        ? reply({ user, accessToken: TOKEN, message: "ok", success: true })
        : reply({ message: "The provided credentials are incorrect." }, 422);
    }
    if (request.headers().authorization !== `Bearer ${TOKEN}`) {
      return reply({ message: "Unauthenticated." }, 401);
    }

    if (call === "POST /logout") {
      logouts += 1;
      return reply({ message: "Logged out successfully" });
    }
    if (call === "GET /attractions") return reply({ data: attractions });
    if (call === `GET /trips/user/${user.id}`) return reply({ data: trips });
    if (call === "POST /trips") {
      nextId += 1;
      const trip = { ...request.postDataJSON(), id: nextId };
      trips.push(trip);
      return reply({ data: trip }, 201);
    }

    if (path.startsWith("/schedule-items")) {
      if (request.method() === "GET") {
        return reply({ data: saved.map(savedResource) });
      }
      if (request.method() === "POST") {
        nextId += 1;
        const item = { ...request.postDataJSON(), id: nextId };
        saved.push(item);
        return reply({ data: savedResource(item) }, 201);
      }
      const removed = saved.find((item) => item.id === id)!;
      saved = saved.filter((item) => item.id !== id);
      return reply({ data: savedResource(removed) });
    }

    if (path.startsWith("/trip-items")) {
      if (request.method() === "GET") {
        return reply({ data: scheduled.map(scheduledResource) });
      }
      if (request.method() === "POST") {
        nextId += 1;
        const item = { ...request.postDataJSON(), id: nextId };
        scheduled.push(item);
        return reply({ data: scheduledResource(item) }, 201);
      }
      const removed = scheduled.find((item) => item.id === id)!;
      scheduled = scheduled.filter((item) => item.id !== id);
      return reply({ data: scheduledResource(removed) });
    }

    return reply({ message: `Unexpected call: ${call}` }, 500);
  };

  await page.route("**/api/**", handle);
  await page.route("**/_next/image?**", (route) =>
    route.fulfill({ contentType: "image/png", body: pixel }),
  );
  await page.route("https://upload.wikimedia.org/**", (route) =>
    route.fulfill({ contentType: "image/png", body: pixel }),
  );
  await page.route("https://maps.googleapis.com/**", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: route.request().url().includes("/maps/api/js?")
        ? googleMapsScript
        : "",
    }),
  );

  return {
    trips,
    logouts: () => logouts,
    scheduledItems: () => scheduled,
    savedItems: () => saved,
  };
}
