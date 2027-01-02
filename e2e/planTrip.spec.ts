import { expect, test, type Page } from "@playwright/test";
import fakeApi, { attractions } from "./fakeApi";

const logIn = async (page: Page, password: string) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Email").fill("sam@example.test");
  await page.getByLabel("Password").fill(password);
  await page
    .locator("form")
    .getByRole("button", { name: "Login" })
    .first()
    .click();
};

const chooseDates = async (page: Page) => {
  await page.getByPlaceholder("YYYY-MM-DD").click();
  await page.getByRole("button", { name: "11", exact: true }).first().click();
  await page.getByRole("button", { name: "13", exact: true }).first().click();
};

const dragToCalendar = async (
  page: Page,
  name: string,
  date: string,
  time: string,
) => {
  const source = page.locator("#external-events").getByTitle(name);
  const row = page.locator(`td.fc-timegrid-slot-lane[data-time="${time}"]`);
  await row.scrollIntoViewIfNeeded();
  const from = (await source.boundingBox())!;
  const column = (await page
    .locator(`td.fc-timegrid-col[data-date="${date}"]`)
    .boundingBox())!;
  const slot = (await row.boundingBox())!;

  await page.mouse.move(from.x + 20, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + 60, from.y + 40, { steps: 5 });
  await page.mouse.move(column.x + column.width / 2, slot.y + 3, { steps: 15 });
  await page.mouse.up();
};

test("plans a trip from login to itinerary", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.setFixedTime(new Date("2027-01-04T12:00:00-05:00"));
  const api = await fakeApi(page);

  await logIn(page, "correct-password");
  await expect(page).toHaveURL("/trips");

  await chooseDates(page);
  await page.getByRole("button", { name: "Start planning" }).click();
  await expect(page).toHaveURL("/attractions");
  await expect.poll(() => api.trips).toHaveLength(1);
  expect(api.trips[0]).toMatchObject({
    city: "toronto",
    startDate: "2027-01-11T05:00:00.000Z",
    endDate: "2027-01-13T05:00:00.000Z",
  });

  const added = page.getByRole("button", {
    name: "Remove Attraction",
    exact: true,
  });
  await page.getByRole("button", { name: "Add Attraction" }).first().click();
  await expect(added).toHaveCount(1);
  await page.getByRole("button", { name: "Add Attraction" }).click();
  await expect(added).toHaveCount(2);
  await page.getByRole("link", { name: "Plan your trip NOW" }).click();

  await expect(page).toHaveURL("/calendar");
  await dragToCalendar(page, "Royal Ontario Museum", "2027-01-11", "10:00:00");
  await expect(
    page.locator("#external-events").getByTitle("Royal"),
  ).toBeHidden();
  await dragToCalendar(page, "CN Tower", "2027-01-11", "14:00:00");
  await expect
    .poll(() => api.scheduledItems().map(({ start, end }) => [start, end]))
    .toEqual([
      ["2027-01-11T15:00:00.000Z", "2027-01-11T17:00:00.000Z"],
      ["2027-01-11T19:00:00.000Z", "2027-01-11T21:00:00.000Z"],
    ]);
  await expect(page.locator(".fc-timegrid-event")).toHaveCount(2);

  await page.getByRole("link", { name: "Check out the itinerary" }).click();
  await expect(page).toHaveURL("/itinerary");
  await expect(page.getByRole("heading", { level: 5 })).toHaveText([
    "Royal Ontario Museum",
    "CN Tower",
  ]);
  await expect(page.getByText("Monday, January 11th, 2027")).toBeVisible();
  await expect(page.getByText("12 mins")).toBeVisible();

  expect(api.savedItems()).toHaveLength(0);
  expect(errors).toEqual([]);
});

test("explains a wrong password", async ({ page }) => {
  await fakeApi(page);
  await logIn(page, "wrong-password");

  await expect(
    page.getByText("The provided credentials are incorrect."),
  ).toBeVisible();
  await expect(page).toHaveURL("/");
});

test("shows attraction details", async ({ page }) => {
  await fakeApi(page);
  await logIn(page, "correct-password");
  await expect(page.getByPlaceholder("YYYY-MM-DD")).toBeVisible();
  await page.getByRole("link", { name: "Attractions" }).click();

  await page.getByRole("button", { name: "Read More" }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("1 Test Street");
  await expect(page.locator(":has(> [role=dialog])")).toHaveCSS(
    "background-color",
    /rgba\(.+, 0\.5\)/,
  );
});

test("credits Wikipedia and hides missing details of imported places", async ({
  page,
}) => {
  await fakeApi(page);
  const article = "https://en.wikipedia.org/wiki/Distillery_District";
  await page.route("**/api/attractions", (route) =>
    route.fulfill({
      json: {
        data: [
          {
            ...attractions[0],
            address: "",
            url: null,
            openingHours: [],
            sourceUrl: article,
          },
        ],
      },
    }),
  );
  await logIn(page, "correct-password");
  await expect(page.getByPlaceholder("YYYY-MM-DD")).toBeVisible();
  await page.getByRole("link", { name: "Attractions" }).click();
  await page.getByRole("button", { name: "Read More" }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("link", { name: "Wikipedia" })).toHaveAttribute(
    "href",
    article,
  );
  await expect(dialog).not.toContainText("Address");
  await expect(dialog).not.toContainText("Website");
  await expect(dialog).not.toContainText("Opening Hours");
});

test("sends visitors who are not logged in to the login page", async ({
  page,
}) => {
  await fakeApi(page);
  await page.goto("/calendar");
  await expect(page).toHaveURL("/");
});

test("shows phones the same notice as computers", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fakeApi(page);
  await page.goto("/");

  const notice = page.getByRole("dialog");
  await expect(notice).toHaveCount(1);
  await expect(notice).toContainText(
    "the first login can take a few extra seconds",
  );
  await expect(notice).not.toContainText("desktop");
  await notice.getByRole("button", { name: "Continue" }).click();
  await expect(notice).toHaveCount(0);
});

test("loads attractions when the trips page is skipped", async ({ page }) => {
  await fakeApi(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.route("**/trips?_rsc=*", () => {});
  await page.getByLabel("Email").fill("sam@example.test");
  await page.getByLabel("Password").fill("correct-password");
  const loggedIn = page.waitForResponse("**/api/login");
  await page.keyboard.press("Enter");
  await loggedIn;
  await page.getByRole("link", { name: "Attractions" }).click();

  await expect(page).toHaveURL("/attractions");
  await expect(page.getByRole("heading", { name: "CN Tower" })).toBeVisible();
});

test("loads photos from Wikimedia at a size it allows", async ({ page }) => {
  await fakeApi(page);
  await logIn(page, "correct-password");
  await page.getByRole("link", { name: "Attractions" }).click();

  const photo = page.getByRole("img", { name: "CN Tower" });
  await expect(photo).toHaveJSProperty("naturalWidth", 1);
  await expect(photo).toHaveJSProperty(
    "currentSrc",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/2.jpg/330px-2.jpg",
  );
});

test("credits Wikimedia photos on the cards", async ({ page }) => {
  await fakeApi(page);
  await logIn(page, "correct-password");
  await page.getByRole("link", { name: "Attractions" }).click();

  await expect(
    page.getByRole("link", { name: "Photo credit for CN Tower" }),
  ).toHaveAttribute("href", "https://commons.wikimedia.org/wiki/File:2.jpg");
});

test("uses the image server when Wikimedia refuses a photo", async ({
  page,
}) => {
  await fakeApi(page);
  await page.route("https://upload.wikimedia.org/**", (route) =>
    route.fulfill({ status: 429 }),
  );
  await logIn(page, "correct-password");
  await page.getByRole("link", { name: "Attractions" }).click();

  const photo = page.getByRole("img", { name: "CN Tower" });
  await expect(photo).toHaveJSProperty("naturalWidth", 1);
  await expect(photo).toHaveAttribute("src", /_next\/image.+960px-2\.jpg/);
});

test("shows a placeholder when a photo cannot load at all", async ({
  page,
}) => {
  await fakeApi(page);
  for (const url of ["https://upload.wikimedia.org/**", "**/_next/image?**"]) {
    await page.route(url, (route) => route.fulfill({ status: 429 }));
  }
  await logIn(page, "correct-password");
  await page.getByRole("link", { name: "Attractions" }).click();

  await expect(
    page.locator("div[role=img][aria-label='CN Tower']"),
  ).toBeVisible();
  await expect(page.locator("img[alt='CN Tower']")).toHaveCount(0);
});

test("logs out and forgets the last person's trips", async ({ page }) => {
  const api = await fakeApi(page);
  await logIn(page, "correct-password");
  await chooseDates(page);
  await page.getByRole("button", { name: "Start planning" }).click();
  await expect(page).toHaveURL("/attractions");

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("button", { name: "Log out" })).toHaveCount(0);
  expect(api.logouts()).toBe(1);

  api.trips.length = 0;
  await logIn(page, "correct-password");
  await expect(
    page.getByText("You haven’t created anything yet"),
  ).toBeVisible();
});

test("logs out on this device even when the API fails", async ({ page }) => {
  const api = await fakeApi(page);
  await logIn(page, "correct-password");
  await expect(page).toHaveURL("/trips");
  await api.stop();

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("button", { name: "Log out" })).toHaveCount(0);
  await page.goto("/trips");
  await expect(page).toHaveURL("/");
});

test("says so when logging out is not possible", async ({ page }) => {
  await fakeApi(page);
  await logIn(page, "correct-password");
  await page.route("**/api/logout", (route) => route.abort());

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByText("You are still logged in")).toBeVisible();
  await page.unroute("**/api/logout");
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL("/");
});

test("keeps the login and the open trip after a refresh", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.setFixedTime(new Date("2027-01-04T12:00:00-05:00"));
  const api = await fakeApi(page);
  await logIn(page, "correct-password");
  await chooseDates(page);
  await page.getByRole("button", { name: "Start planning" }).click();
  await expect.poll(() => api.trips).toHaveLength(1);
  await page.getByRole("button", { name: "Add Attraction" }).first().click();
  await expect(
    page.getByRole("button", { name: "Remove Attraction", exact: true }),
  ).toHaveCount(1);
  await page.getByRole("button", { name: "Add Attraction" }).click();
  await expect.poll(() => api.savedItems()).toHaveLength(2);

  await page.reload();
  await expect(page).toHaveURL("/attractions");
  await page.getByRole("link", { name: "Plan your trip NOW" }).click();
  await expect(page).toHaveURL("/calendar");

  await page.reload();
  await dragToCalendar(page, "Royal Ontario Museum", "2027-01-11", "10:00:00");
  await expect(page.locator(".fc-timegrid-event")).toHaveCount(1);
  await dragToCalendar(page, "CN Tower", "2027-01-11", "14:00:00");
  await expect(page.locator(".fc-timegrid-event")).toHaveCount(2);
  await expect.poll(() => api.savedItems()).toHaveLength(0);

  await page.goto("/itinerary");
  await expect(page.getByRole("heading", { level: 5 })).toHaveText([
    "Royal Ontario Museum",
    "CN Tower",
  ]);
  await expect(page.getByText("12 mins")).toBeVisible();
  expect(errors).toEqual([]);
});

test("keeps the login token away from page code", async ({ page, context }) => {
  await fakeApi(page);
  await page.goto("/");
  const loggedIn = page.waitForResponse("**/api/login");
  await logIn(page, "correct-password");
  expect(await (await loggedIn).text()).not.toContain("test-token");

  const [cookie] = await context.cookies();
  expect(cookie).toMatchObject({
    name: "__Host-session",
    httpOnly: true,
    secure: true,
    sameSite: "Strict",
  });
  const days = (cookie.expires - Date.now() / 1000) / 86_400;
  expect(days).toBeCloseTo(7, 1);
});

test("asks for a login again once the API ends it", async ({
  page,
  context,
}) => {
  const api = await fakeApi(page);
  await logIn(page, "correct-password");
  await expect(page).toHaveURL("/trips");
  api.endLogin();

  await page.reload();
  await expect(page).toHaveURL("/");
  expect(await context.cookies()).toEqual([]);
});

test("tells the API which visitor is logging in", async ({ page, request }) => {
  const api = await fakeApi(page);
  const response = await request.post("/api/login", {
    headers: {
      "X-Forwarded-For": "203.0.113.1",
      "X-Visitor-Ip": "198.51.100.7",
      "X-Website-Secret": "guess",
    },
    data: { email: "sam@example.test", password: "correct-password" },
  });

  expect(api.loginHeaders()).toMatchObject({
    "x-visitor-ip": "203.0.113.1",
    "x-website-secret": "test-secret",
  });
  expect(JSON.stringify(response.headers())).not.toContain("test-secret");
});

test("finds the visitor behind Cloudflare but ignores a faked address", async ({
  page,
  request,
}) => {
  const api = await fakeApi(page);
  const visitorFor = async (connected: string, claimed: string) => {
    await request.post("/api/login", {
      headers: { "X-Forwarded-For": connected, "CF-Connecting-IP": claimed },
      data: { email: "sam@example.test", password: "correct-password" },
    });
    return api.loginHeaders()["x-visitor-ip"];
  };

  expect(await visitorFor("172.64.80.1", "203.0.113.1")).toBe("203.0.113.1");
  expect(await visitorFor("2606:4700::1", "2001:db8::1")).toBe("2001:db8::1");
  expect(await visitorFor("198.51.100.7", "203.0.113.1")).toBe("198.51.100.7");
});

test("refuses requests from other sites", async ({ request }) => {
  const response = await request.post("/api/login", {
    headers: { "Sec-Fetch-Site": "cross-site" },
    data: { email: "sam@example.test", password: "correct-password" },
  });
  expect(response.status()).toBe(403);
});

test("names every page in the browser tab", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Easy Trip");
  await page.goto("/missing-page");
  await expect(page).toHaveTitle(/Easy Trip/);
});

test("refuses to process images from unknown sites", async ({ request }) => {
  const response = await request.get("/_next/image", {
    params: { url: "https://example.com/photo.jpg", w: 256, q: 75 },
  });
  expect(response.status()).toBe(400);
});

const openCalendar = async (page: Page) => {
  await page.clock.setFixedTime(new Date("2027-01-04T12:00:00-05:00"));
  const api = await fakeApi(page);
  const trip = api.addTrip(
    "Family visit",
    "2027-01-11T05:00:00.000Z",
    "2027-01-13T05:00:00.000Z",
  );
  const item = api.addSaved(trip, 1);
  await logIn(page, "correct-password");
  await page.getByText("Family visit", { exact: true }).click();
  await expect(page).toHaveURL("/attractions");
  await page.getByRole("link", { name: "Plan your trip NOW" }).click();
  await expect(page).toHaveURL("/calendar");
  return { api, item };
};

const dragEvent = async (page: Page, x: number, y: number) => {
  const event = (await page.locator(".fc-timegrid-event").boundingBox())!;
  const from = { x: event.x + event.width / 2, y: event.y + 15 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + x / 2, from.y + y / 2, { steps: 5 });
  await page.mouse.move(from.x + x, from.y + y, { steps: 10 });
  await page.mouse.up();
};

const dragOffCalendar = async (page: Page) => {
  const event = (await page.locator(".fc-timegrid-event").boundingBox())!;
  const list = (await page.locator("#external-events").boundingBox())!;
  await dragEvent(page, list.x + 60 - event.x - event.width / 2, 20);
};

test("returns a place to the saved list when dragged off the calendar", async ({
  page,
}) => {
  const { api, item } = await openCalendar(page);
  const saved = page.locator("#external-events .fc-event");
  const scheduled = page.locator(".fc-timegrid-event");
  await dragToCalendar(page, "Royal Ontario Museum", "2027-01-11", "10:00:00");
  await expect(scheduled).toHaveCount(1);
  await expect(saved).toHaveCount(0);

  await dragOffCalendar(page);
  await expect(scheduled).toHaveCount(0);
  await expect(saved).toHaveText(["Royal Ontario Museum"]);
  expect(api.savedItems()).toMatchObject([{ id: item, attractionId: 1 }]);
  expect(api.scheduledItems()).toHaveLength(0);

  await page.reload();
  await expect(saved).toHaveCount(1);
  await dragToCalendar(page, "Royal Ontario Museum", "2027-01-12", "14:00:00");
  await expect(saved).toHaveCount(0);
  await expect(scheduled).toHaveCount(1);
  expect(api.scheduledItems()).toMatchObject([
    { id: item, start: "2027-01-12T19:00:00.000Z" },
  ]);
  expect(api.savedItems()).toHaveLength(0);
});

test("undoes calendar changes that cannot be saved, and says so", async ({
  page,
}) => {
  const { api, item } = await openCalendar(page);
  const saved = page.locator("#external-events .fc-event");
  const scheduled = page.locator(".fc-timegrid-event");
  const message = page.getByText("That change was not saved");

  api.fail(`PATCH /trip-items/${item}`);
  await dragToCalendar(page, "Royal Ontario Museum", "2027-01-11", "10:00:00");
  await expect(message).toBeVisible();
  await expect(saved).toHaveCount(1);
  await expect(scheduled).toHaveCount(0);

  api.fail("");
  await dragToCalendar(page, "Royal Ontario Museum", "2027-01-11", "10:00:00");
  await expect(saved).toHaveCount(0);
  await expect(scheduled).toHaveCount(1);
  await expect(message).toHaveCount(0);

  api.fail(`PATCH /trip-items/${item}`);
  await expect(scheduled).toContainText("10:00 - 12:00");
  await dragEvent(page, 0, 90);
  await expect(message).toBeVisible();
  await expect(scheduled).toContainText("10:00 - 12:00");

  await page.getByRole("button", { name: "Close message" }).click();
  await expect(message).toHaveCount(0);
  await dragOffCalendar(page);
  await expect(message).toBeVisible();
  await expect(scheduled).toBeVisible();
  await expect(saved).toHaveCount(0);
  expect(api.scheduledItems()).toHaveLength(1);

  await page.getByRole("link", { name: "Attractions", exact: true }).click();
  await expect(page).toHaveURL("/attractions");
  await expect(message).toHaveCount(0);
  api.fail("POST /schedule-items");
  await page.getByRole("button", { name: "Add Attraction" }).first().click();
  await expect(message).toBeVisible();
});

test("shows each travel time at its stop, for the open trip only", async ({
  page,
}) => {
  const api = await fakeApi(page);
  const dates = ["2027-01-11T05:00:00.000Z", "2027-01-13T05:00:00.000Z"];
  const family = api.addTrip("Family visit", dates[0], dates[1]);
  api.addScheduled(family, 1, "2027-01-11T19:00:00.000Z");
  api.addScheduled(family, 1, "2027-01-11T15:00:00.000Z");
  api.addScheduled(family, 2, "2027-01-11T17:00:00.000Z");
  const work = api.addTrip("Work visit", dates[0], dates[1]);
  api.addScheduled(work, 2, "2027-01-12T15:00:00.000Z");
  api.addScheduled(work, 1, "2027-01-12T17:00:00.000Z");
  const stops = page.getByRole("heading", { level: 5 });
  const times = page.getByText(/^\d+ mins$/);
  await logIn(page, "correct-password");

  await page.getByText("Family visit", { exact: true }).click();
  await page.getByRole("link", { name: "Itinerary" }).click();
  await expect(times).toHaveText(["12 mins", "25 mins"]);
  await expect(stops).toHaveText([
    "Royal Ontario Museum",
    "CN Tower",
    "Royal Ontario Museum",
  ]);

  await page.getByRole("link", { name: "Easy Trip" }).click();
  await page.getByText("Work visit", { exact: true }).click();
  await page.getByRole("link", { name: "Itinerary" }).click();
  await expect(stops).toHaveText(["CN Tower", "Royal Ontario Museum"]);
  await expect(times).toHaveText(["25 mins"]);
});

test("keeps itinerary photos a readable size", async ({ page }) => {
  const api = await fakeApi(page);
  const trip = api.addTrip(
    "Family visit",
    "2027-01-11T05:00:00.000Z",
    "2027-01-13T05:00:00.000Z",
  );
  api.addScheduled(trip, 2, "2027-01-11T15:00:00.000Z");
  await logIn(page, "correct-password");
  await page.getByText("Family visit", { exact: true }).click();
  await page.getByRole("link", { name: "Itinerary" }).click();

  const photo = page.getByRole("img", { name: "CN Tower" });
  await expect(photo).toBeVisible();
  expect((await photo.boundingBox())!.width).toBeGreaterThan(180);
});

test("renames a trip and shows its own name", async ({ page }) => {
  const api = await fakeApi(page);
  api.addTrip(
    "Trip to toronto",
    "2027-01-11 05:00:00+00",
    "2027-01-13 05:00:00+00",
  );
  await logIn(page, "correct-password");

  await page.getByRole("button", { name: "Edit Trip to Toronto" }).click();
  await page.getByLabel("Name").fill("Family visit");
  await page.getByRole("button", { name: "Save" }).click();

  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Family visit", { exact: true })).toBeVisible();
  await expect(page.getByText("11 Jan - 13 Jan 2027")).toBeVisible();
  expect(api.trips[0]).toMatchObject({
    name: "Family visit",
    startDate: "2027-01-11T05:00:00.000Z",
    endDate: "2027-01-13T05:00:00.000Z",
  });
});

test("warns before a shorter trip unschedules places", async ({ page }) => {
  const api = await fakeApi(page);
  const trip = api.addTrip(
    "Family visit",
    "2027-01-11T05:00:00.000Z",
    "2027-01-13T05:00:00.000Z",
  );
  // The first place is late on the new last day in Toronto, which is already the next day in UTC.
  api.addScheduled(trip, 1, "2027-01-13T04:30:00.000Z");
  api.addScheduled(trip, 2, "2027-01-13T15:00:00.000Z");
  await logIn(page, "correct-password");

  await page.getByRole("button", { name: "Edit Family visit" }).click();
  await page.getByLabel("Last day").fill("2027-01-12");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("listitem")).toHaveText(["CN Tower, 13 Jan"]);
  expect(api.scheduledItems()).toHaveLength(2);
  expect(api.trips[0].endDate).toBe("2027-01-13T05:00:00.000Z");

  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByLabel("Last day")).toHaveValue("2027-01-12");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("button", { name: "Move them and save" }).click();

  await expect(page.getByText("11 Jan - 12 Jan 2027")).toBeVisible();
  expect(api.scheduledItems().map((item) => item.attractionId)).toEqual([1]);
  expect(api.savedItems().map((item) => item.attractionId)).toEqual([2]);
});

test("shows both years for a trip over New Year", async ({ page }) => {
  const api = await fakeApi(page);
  api.addTrip(
    "New Year visit",
    "2026-12-30T05:00:00.000Z",
    "2027-01-02T05:00:00.000Z",
  );
  await logIn(page, "correct-password");

  await expect(page.getByText("30 Dec 2026 - 02 Jan 2027")).toBeVisible();
});

test("refuses a trip that ends before it starts", async ({ page }) => {
  const api = await fakeApi(page);
  const dates = ["2027-01-11T05:00:00.000Z", "2027-01-13T05:00:00.000Z"];
  api.addTrip("Family visit", dates[0], dates[1]);
  await logIn(page, "correct-password");

  await page.getByRole("button", { name: "Edit Family visit" }).click();
  await page.getByLabel("Last day").fill("2027-01-10");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator("input:invalid")).toHaveCount(1);
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(api.trips[0]).toMatchObject({
    startDate: dates[0],
    endDate: dates[1],
  });
});

test("says so when a trip cannot be changed or deleted", async ({ page }) => {
  const api = await fakeApi(page);
  const id = api.addTrip(
    "Family visit",
    "2027-01-11T05:00:00.000Z",
    "2027-01-13T05:00:00.000Z",
  );
  await logIn(page, "correct-password");

  api.fail(`PATCH /trips/${id}`);
  await page.getByRole("button", { name: "Edit Family visit" }).click();
  await page.getByLabel("Name").fill("Work visit");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(
    page.getByRole("alert").getByText("had a problem"),
  ).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("Work visit");
  api.fail("");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  api.fail(`DELETE /trips/${id}`);
  await page.getByRole("button", { name: "Delete Work visit" }).click();
  await page.getByRole("button", { name: "Delete trip" }).click();
  await expect(
    page.getByRole("alert").getByText("had a problem"),
  ).toBeVisible();
  expect(api.trips).toHaveLength(1);
});

test("deletes only the chosen trip, after asking", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const api = await fakeApi(page);
  const dates = ["2027-01-11T05:00:00.000Z", "2027-01-13T05:00:00.000Z"];
  const id = api.addTrip("Family visit", dates[0], dates[1]);
  api.addTrip("Work visit", dates[0], dates[1]);
  api.addScheduled(id, 1, "2027-01-11T15:00:00.000Z");
  await logIn(page, "correct-password");
  // Open the trip first, so deleting it must also clear it from the other pages.
  await page.getByText("Family visit", { exact: true }).click();
  await expect(page).toHaveURL("/attractions");
  await page.goto("/trips");

  await page.getByRole("button", { name: "Delete Family visit" }).click();
  await page.getByRole("button", { name: "Keep trip" }).click();
  expect(api.trips).toHaveLength(2);

  await page.getByRole("button", { name: "Delete Family visit" }).click();
  await page.getByRole("button", { name: "Delete trip" }).click();
  await expect(page.getByText("Family visit", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Work visit", { exact: true })).toBeVisible();
  expect(api.trips.map(({ name }) => name)).toEqual(["Work visit"]);

  await page.goto("/itinerary");
  await expect(page.getByText("There is nothing in the trip")).toBeVisible();
  await page.goto("/attractions");
  await page.getByRole("button", { name: "Add Attraction" }).first().click();
  await expect(page).toHaveURL("/trips");
  expect(errors).toEqual([]);
});

test.describe("in Vancouver", () => {
  test.use({ timezoneId: "America/Vancouver" });

  test("saves the chosen days in Toronto time", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2027-01-04T12:00:00-08:00"));
    const api = await fakeApi(page);
    await logIn(page, "correct-password");
    await chooseDates(page);
    await page.getByRole("button", { name: "Start planning" }).click();

    await expect.poll(() => api.trips).toHaveLength(1);
    expect(api.trips[0]).toMatchObject({
      startDate: "2027-01-11T05:00:00.000Z",
      endDate: "2027-01-13T05:00:00.000Z",
    });
  });

  test("shows and keeps Toronto days when editing", async ({ page }) => {
    const api = await fakeApi(page);
    const dates = ["2027-01-10T05:00:00.000Z", "2027-01-12T05:00:00.000Z"];
    api.addTrip("Family visit", dates[0], dates[1]);
    await logIn(page, "correct-password");
    await expect(page.getByText("10 Jan - 12 Jan 2027")).toBeVisible();

    await page.getByRole("button", { name: "Edit Family visit" }).click();
    await expect(page.getByLabel("First day")).toHaveValue("2027-01-10");
    await page.getByLabel("Name").fill("Work visit");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Work visit", { exact: true })).toBeVisible();
    expect(api.trips[0]).toMatchObject({
      startDate: dates[0],
      endDate: dates[1],
    });
  });
});

for (const zone of ["America/Vancouver", "America/St_Johns", "Asia/Tokyo"]) {
  test.describe(`planning from ${zone}`, () => {
    test.use({ timezoneId: zone });

    test("schedules places in Toronto time", async ({ page }) => {
      const { api, item } = await openCalendar(page);
      const scheduled = page.locator(".fc-timegrid-event");
      const saved = page.locator("#external-events .fc-event");
      await expect(page.getByText("Times are in Toronto time")).toBeVisible();
      await dragToCalendar(
        page,
        "Royal Ontario Museum",
        "2027-01-11",
        "10:00:00",
      );
      await expect(saved).toHaveCount(0);
      await expect(scheduled).toContainText("10:00 - 12:00");
      expect(api.scheduledItems()).toMatchObject([
        {
          id: item,
          start: "2027-01-11T15:00:00.000Z",
          end: "2027-01-11T17:00:00.000Z",
        },
      ]);

      await page.reload();
      await expect(scheduled).toContainText("10:00 - 12:00");
      const row = page.locator(
        'td.fc-timegrid-slot-lane[data-time="10:00:00"]',
      );
      const height = (await row.boundingBox())!.height;
      await dragEvent(page, 0, height * 2);
      await expect
        .poll(() => api.scheduledItems()[0].start)
        .toBe("2027-01-11T16:00:00.000Z");
      await expect(scheduled).toContainText("11:00 - 1:00");
    });

    test("uses Toronto days", async ({ page }) => {
      // Still 11 January in Toronto, but already the 12th further east.
      await page.clock.setFixedTime(new Date("2027-01-11T23:45:00-05:00"));
      const api = await fakeApi(page);
      const trip = api.addTrip(
        "Family visit",
        "2027-01-11T05:00:00.000Z",
        "2027-01-13T05:00:00.000Z",
      );
      api.addScheduled(trip, 1, "2027-01-12T04:30:00.000Z");
      api.addScheduled(trip, 2, "2027-01-12T05:30:00.000Z");
      await logIn(page, "correct-password");
      await page.getByText("Family visit", { exact: true }).click();

      await page.getByRole("link", { name: "Itinerary" }).click();
      await expect(page.getByText(/January \d+th, 2027/)).toHaveText([
        "Monday, January 11th, 2027",
        "Tuesday, January 12th, 2027",
      ]);
      await expect(page.getByText(/^\d+ mins$/)).toHaveCount(0);

      await page.getByRole("link", { name: "Calendar" }).click();
      await expect(page.locator("td.fc-day-today")).toHaveAttribute(
        "data-date",
        "2027-01-11",
      );
    });
  });
}

const fillSchedule = async (
  page: Page,
  day: string,
  time: string,
  length: string,
) => {
  const form = page.getByRole("dialog");
  await form.getByLabel("Day").fill(day);
  await form.getByLabel("Start time").fill(time);
  await form.getByLabel("How long").selectOption(length);
  await form.getByRole("button", { name: "Save" }).click();
};

test("schedules a place without dragging", async ({ page }) => {
  const { api, item } = await openCalendar(page);
  const form = page.getByRole("dialog");
  await page.getByRole("button", { name: "Royal Ontario Museum" }).click();

  api.fail(`PATCH /trip-items/${item}`);
  await fillSchedule(page, "2027-01-12", "22:30", "1 hour 30 min");
  await expect(form.getByRole("alert")).toContainText("was not saved");
  await expect(form.getByLabel("Start time")).toHaveValue("22:30");

  api.fail("");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toHaveCount(0);
  await expect(page.getByText("That change was not saved")).toHaveCount(0);
  expect(api.scheduledItems()).toMatchObject([
    {
      id: item,
      start: "2027-01-13T03:30:00.000Z",
      end: "2027-01-13T05:00:00.000Z",
    },
  ]);
});

test("keeps scheduled places inside the trip", async ({ page }) => {
  const { api } = await openCalendar(page);
  await page.getByRole("button", { name: "Royal Ontario Museum" }).click();
  await fillSchedule(page, "2027-01-14", "10:00", "2 hours");
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(api.scheduledItems()).toHaveLength(0);
});

test.describe("on a phone", () => {
  test.use({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
    isMobile: true,
  });

  const expectToFit = async (page: Page) => {
    const width = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(width).toBe(375);
  };

  test("keeps Safari from zooming in, and the keyboard away from the dates", async ({
    page,
  }) => {
    await fakeApi(page);
    await logIn(page, "correct-password");
    await expect(page).toHaveURL("/trips");
    const dates = page.getByPlaceholder("YYYY-MM-DD");
    await expect(dates).toHaveCSS("font-size", "16px");
    await expect(dates).toHaveAttribute("readonly");
    await expect(page.locator("#city")).toHaveCSS("font-size", "16px");
  });

  test("plans a trip by tapping", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2027-01-04T12:00:00-05:00"));
    const api = await fakeApi(page);
    await logIn(page, "correct-password");
    await expect(page).toHaveURL("/trips");
    await expectToFit(page);
    await chooseDates(page);
    await expectToFit(page);
    await page.getByRole("button", { name: "Start planning" }).tap();

    await expect(page).toHaveURL("/attractions");
    await page.getByRole("button", { name: "Add Attraction" }).first().tap();
    await expect(
      page.getByRole("button", { name: "Remove Attraction" }),
    ).toHaveCount(1);
    await page.getByRole("button", { name: "Add Attraction" }).tap();
    const plan = page.getByRole("link", { name: "Plan your trip (2)" });
    await expect(plan).toBeInViewport();
    await expectToFit(page);
    await plan.tap();

    await expect(page).toHaveURL("/calendar");
    const scheduled = page.locator(".fc-timegrid-event");
    await page.getByRole("button", { name: "Royal Ontario Museum" }).tap();
    await fillSchedule(page, "2027-01-12", "10:00", "2 hours");
    await expect(scheduled).toContainText("Royal Ontario Museum");
    await expect(page.locator("td.fc-timegrid-col[data-date]")).toHaveAttribute(
      "data-date",
      "2027-01-12",
    );
    await expectToFit(page);
    await page.getByRole("button", { name: "CN Tower" }).tap();
    await expect(page.getByLabel("Day")).toHaveValue("2027-01-12");
    await fillSchedule(page, "2027-01-12", "14:00", "3 hours");
    await expect(scheduled).toHaveCount(2);

    await scheduled.filter({ hasText: "CN Tower" }).tap();
    await expect(page.getByLabel("Start time")).toHaveValue("14:00");
    await expect(page.getByLabel("How long")).toHaveValue("180");
    await fillSchedule(page, "2027-01-12", "15:00", "1 hour");
    await expect
      .poll(() => api.scheduledItems().map(({ start, end }) => [start, end]))
      .toEqual([
        ["2027-01-12T15:00:00.000Z", "2027-01-12T17:00:00.000Z"],
        ["2027-01-12T20:00:00.000Z", "2027-01-12T21:00:00.000Z"],
      ]);

    await page.getByRole("link", { name: "Itinerary", exact: true }).tap();
    await expect(page.getByRole("heading", { level: 5 })).toHaveText([
      "Royal Ontario Museum",
      "CN Tower",
    ]);
    await expect(page.getByText("12 mins")).toBeVisible();
    const photo = await page.getByAltText("CN Tower").boundingBox();
    expect(photo!.width).toBeGreaterThan(300);
    await expectToFit(page);

    await page.getByRole("link", { name: "Calendar" }).tap();
    await page.getByRole("button", { name: "Next day" }).tap();
    await scheduled.filter({ hasText: "CN Tower" }).tap();
    await page.getByRole("button", { name: "Unschedule" }).tap();
    await expect(page.getByRole("button", { name: "CN Tower" })).toBeVisible();
    await expect(scheduled).toHaveCount(1);
    expect(api.savedItems()).toHaveLength(1);
  });

  test("moves a place with a long press, without losing it", async ({
    page,
    context,
  }) => {
    await page.clock.setFixedTime(new Date("2027-01-04T12:00:00-05:00"));
    const api = await fakeApi(page);
    const trip = api.addTrip(
      "Family visit",
      "2027-01-11T05:00:00.000Z",
      "2027-01-13T05:00:00.000Z",
    );
    api.addScheduled(trip, 1, "2027-01-11T15:00:00.000Z");
    api.scheduledItems()[0].end = "2027-01-11T17:00:00.000Z";
    await logIn(page, "correct-password");
    await page.getByText("Family visit", { exact: true }).tap();
    await expect(page).toHaveURL("/attractions");
    await page.getByRole("link", { name: "Calendar" }).tap();
    const scheduled = page.locator(".fc-timegrid-event");
    await scheduled.scrollIntoViewIfNeeded();
    const box = (await scheduled.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + 15;

    const changes: unknown[] = [];
    page.on("request", (request) => {
      if (request.method() === "PATCH") changes.push(request.postDataJSON());
    });
    const touch = await context.newCDPSession(page);
    const send = (type: "touchStart" | "touchMove" | "touchEnd", at?: number) =>
      touch.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: at === undefined ? [] : [{ x, y: at }],
      });
    await send("touchStart", y);
    await expect(page.locator(".fc-event-selected")).not.toHaveCount(0);
    for (let moved = 10; moved <= 50; moved += 10) {
      await send("touchMove", y + moved);
    }
    await send("touchEnd");

    await expect
      .poll(() => api.scheduledItems().map(({ start }) => start))
      .toEqual(["2027-01-11T16:00:00.000Z"]);
    await expect(scheduled).toBeVisible();
    expect(changes).toEqual([
      {
        start: "2027-01-11T16:00:00.000Z",
        end: "2027-01-11T18:00:00.000Z",
      },
    ]);
  });
});
