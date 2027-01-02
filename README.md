# Easy Trip

Plan a trip to Toronto: pick your dates, choose attractions, drag them onto a calendar and get an itinerary with a map and driving times.

**Live site:** https://easy-trip.lexiechoi.com

This is the website. The API lives in [easy-trip-laravel](https://github.com/lexiechoi852/easy-trip-laravel).

![The calendar, with two places scheduled and one still to plan](.github/screenshots/calendar.png)

## What you can do

- Create an account and plan several trips, then rename, re-date or delete them.
- Browse attractions with opening hours and photos, and save the ones you like.
- Drag saved places onto the calendar, move them, or drag them off to unschedule them.
- See each day's stops in order, with the route and driving time between them.

Trips are for Toronto only for now, and all times are in Toronto time, wherever you are. The calendar needs a mouse, so it works best on a computer.

## Built with

- [Next.js 16](https://nextjs.org) and React 19, with TypeScript
- Redux Toolkit for state and Tailwind CSS for styling
- FullCalendar for the calendar and Google Maps for maps and driving times
- Playwright for browser tests

## Run it on your computer

You need [Node.js](https://nodejs.org) 24, [pnpm](https://pnpm.io) 11 and a running copy of the [API](https://github.com/lexiechoi852/easy-trip-laravel#run-it-on-your-computer).

```bash
pnpm install
cp .env.sample .env.local
pnpm dev
```

Set `NEXT_PUBLIC_API_URL` in `.env.local` before you start, then open http://localhost:3000.

| Setting                                                  | What it is for                                                                          |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`                                    | Required. Where the API runs, such as `http://localhost:8000/api`                       |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`                        | Maps and driving times. The key needs the Maps JavaScript API and the Directions API    |
| `WEBSITE_SECRET`                                         | Production only. Must match the API's, so that it can limit wrong passwords per visitor |
| `NEXT_PUBLIC_GOOGLE_ANALYTICS`                           | Optional. A Google Analytics ID                                                         |
| `NEXT_PUBLIC_DEMO_EMAIL` and `NEXT_PUBLIC_DEMO_PASSWORD` | Optional. A shared demo account for the login page                                      |

Anything that starts with `NEXT_PUBLIC_` is visible to every visitor. Never put a secret in one.

## Check your changes

| Command         | What it does                                                           |
| --------------- | ---------------------------------------------------------------------- |
| `pnpm test`     | Builds the site and runs the browser tests in Chrome                   |
| `pnpm test-all` | Checks formatting, lint and types, then builds. Does not run the tests |
| `pnpm format`   | Fixes formatting                                                       |

The browser tests use a stand-in API, so they need no backend or Google key. Google Chrome must be installed.

Formatting, lint, types and the build are checked before every commit. GitHub Actions checks the same things and runs the browser tests on every pull request and every push to `main`.

## How it works

**The browser never talks to the API directly.** It calls `/api` on this site, and [one server route](src/app/api/%5B...path%5D/route.ts) passes the request on. That route keeps the login token in a cookie that page code cannot read, and it refuses requests from other sites.

**Photos load straight from Wikimedia Commons.** Wikimedia limits requests per address, so sending them all through one server would hit that limit. The image server is the backup.

| Folder           | What is in it                          |
| ---------------- | -------------------------------------- |
| `src/app`        | Pages, and the server route to the API |
| `src/components` | Everything you see on the pages        |
| `src/store`      | State, and the calls to the API        |
| `src/utils`      | Dates, maps and visitor addresses      |
| `e2e`            | Browser tests and their stand-in API   |

## Deploy

Vercel deploys every push to `main`. The settings above live in the Vercel project, and a changed setting only applies after a new deployment.
