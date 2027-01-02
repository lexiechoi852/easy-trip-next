import { createServer, type IncomingHttpHeaders } from "node:http";
import { json } from "node:stream/consumers";
import type { Page } from "@playwright/test";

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
  description: `About ${name}. ${"It has a long story. ".repeat(20)}`,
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
    // The first answer arrives last, as it can with the real service.
    async route({ origin }) {
      const fromMuseum = origin.startsWith("43.6677");
      if (fromMuseum) await new Promise((done) => setTimeout(done, 300));
      const text = fromMuseum ? "12 mins" : "25 mins";
      return { routes: [{ legs: [{ duration: { text } }] }] };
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

export const API_PORT = 3101;

/** Serves the backend on its own port, and the map script and photos in the browser. */
export default async function fakeApi(page: Page) {
  const trips: Record<string, unknown>[] = [];
  let saved: Item[] = [];
  let scheduled: Item[] = [];
  let logouts = 0;
  let loginHeaders: IncomingHttpHeaders = {};
  let nextId = 100;
  let isTokenValid = true;
  let failingCall = "";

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

  const server = createServer(async (request, response) => {
    const { method, headers } = request;
    const path = request.url!.replace("/api", "");
    const call = `${method} ${path}`;
    const id = Number(path.split("/").pop());
    const body = (["POST", "PATCH"].includes(method!) &&
      headers["content-type"]?.includes("json") &&
      (await json(request))) as any;
    const reply = (data: unknown, status = 200) => {
      response.writeHead(status, { "Content-Type": "application/json" });
      response.end(JSON.stringify(data));
    };

    if (call === "POST /login") {
      loginHeaders = headers;
      return body.password === "correct-password"
        ? reply({ user, accessToken: TOKEN, message: "ok", success: true })
        : reply({ message: "The provided credentials are incorrect." }, 422);
    }
    if (!isTokenValid || headers.authorization !== `Bearer ${TOKEN}`) {
      return reply({ message: "Unauthenticated." }, 401);
    }

    if (call === failingCall) {
      return reply({ message: "The server had a problem." }, 500);
    }

    if (call === "POST /logout") {
      logouts += 1;
      return reply({ message: "Logged out successfully" });
    }
    if (call === "GET /user") return reply(user);
    if (call === "GET /attractions") return reply({ data: attractions });
    if (call === `GET /trips/user/${user.id}`) return reply({ data: trips });
    if (call === "POST /trips") {
      nextId += 1;
      const trip = { ...body, id: nextId };
      trips.push(trip);
      return reply({ data: trip }, 201);
    }

    if (path === `/trips/${id}`) {
      const index = trips.findIndex((trip) => trip.id === id);
      if (method === "DELETE") {
        scheduled = scheduled.filter(({ tripId }) => tripId !== id);
        return reply({ data: trips.splice(index, 1)[0] });
      }
      trips[index] = { ...trips[index], ...body };
      return reply({ data: trips[index] });
    }

    if (path.startsWith("/schedule-items")) {
      if (method === "GET") {
        const items = saved.filter(({ tripId }) => tripId === id);
        return reply({ data: items.map(savedResource) });
      }
      if (method === "POST") {
        nextId += 1;
        const item = { ...body, id: nextId };
        saved.push(item);
        return reply({ data: savedResource(item) }, 201);
      }
      const removed = saved.find((item) => item.id === id)!;
      saved = saved.filter((item) => item.id !== id);
      return reply({ data: savedResource(removed) });
    }

    if (path.startsWith("/trip-items")) {
      if (method === "GET") {
        const items = scheduled.filter(({ tripId }) => tripId === id);
        return reply({ data: items.map(scheduledResource) });
      }
      if (method === "POST") {
        nextId += 1;
        const item = { ...body, id: nextId };
        scheduled.push(item);
        return reply({ data: scheduledResource(item) }, 201);
      }
      if (method === "PATCH") {
        const old = [...scheduled, ...saved].find((item) => item.id === id)!;
        const item = { ...old, ...body };
        scheduled = scheduled.filter((item) => item !== old);
        saved = saved.filter((item) => item !== old);
        (item.start ? scheduled : saved).push(item);
        return reply({ data: scheduledResource(item) });
      }
      const removed = scheduled.find((item) => item.id === id)!;
      scheduled = scheduled.filter((item) => item.id !== id);
      return reply({ data: scheduledResource(removed) });
    }

    return reply({ message: `Unexpected call: ${call}` }, 500);
  });
  const stop = () =>
    new Promise((resolve) => {
      server.close(resolve);
      server.closeAllConnections();
    });
  await new Promise<void>((resolve) => server.listen(API_PORT, resolve));
  page.once("close", stop);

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
    stop,
    endLogin: () => {
      isTokenValid = false;
    },
    fail: (call: string) => {
      failingCall = call;
    },
    addTrip: (name: string, startDate: string, endDate: string) => {
      nextId += 1;
      trips.push({ id: nextId, name, city: "toronto", startDate, endDate });
      return nextId;
    },
    addScheduled: (tripId: number, attractionId: number, start: string) => {
      nextId += 1;
      scheduled.push({ id: nextId, tripId, attractionId, start, end: start });
    },
    addSaved: (tripId: number, attractionId: number) => {
      nextId += 1;
      saved.push({ id: nextId, tripId, attractionId });
      return nextId;
    },
    trips,
    logouts: () => logouts,
    loginHeaders: () => loginHeaders,
    scheduledItems: () => scheduled,
    savedItems: () => saved,
  };
}
