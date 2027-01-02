import { formatInTimeZone, zonedTimeToUtc } from "date-fns-tz";

// Trips use Toronto's days and times, wherever the visitor is.
const TRIP_ZONE = "America/Toronto";

const convertDate = (date: string) => {
  const utcTime = zonedTimeToUtc(date, TRIP_ZONE);
  return utcTime.toISOString();
};

export const tripDay = (time: string, pattern = "yyyy-MM-dd") =>
  formatInTimeZone(new Date(time), TRIP_ZONE, pattern);

/** Shows the year once, unless the trip runs into the next one. */
export const tripDates = (start: string, end: string) => {
  const sameYear = tripDay(start, "yyyy") === tripDay(end, "yyyy");
  const first = tripDay(start, sameYear ? "dd MMM" : "dd MMM yyyy");

  return `${first} - ${tripDay(end, "dd MMM yyyy")}`;
};

/**
 * The calendar cannot show another time zone by itself. It gets Toronto's clock times as if they
 * were UTC, and hands back dates in the same form.
 */
export const toCalendarTime = (time: string) =>
  tripDay(time, "yyyy-MM-dd'T'HH:mm:ss");

export const fromCalendarTime = (date: Date) =>
  convertDate(date.toISOString().slice(0, 19));

export default convertDate;
