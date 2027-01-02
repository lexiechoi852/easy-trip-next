import { formatInTimeZone, zonedTimeToUtc } from "date-fns-tz";

// Trips start and end at midnight in Toronto, wherever the visitor is.
const TRIP_ZONE = "America/Toronto";

const convertDate = (date: string) => {
  const utcTime = zonedTimeToUtc(date, TRIP_ZONE);
  return utcTime.toISOString();
};

export const tripDay = (time: string, pattern = "yyyy-MM-dd") =>
  formatInTimeZone(new Date(time), TRIP_ZONE, pattern);

export default convertDate;
