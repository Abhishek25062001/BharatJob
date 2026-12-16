// Helpers for building demo dates relative to "now", so the demo data
// always looks fresh no matter when the app is opened.

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export const hoursAgo = (h: number) => new Date(Date.now() - h * HOUR).toISOString();
export const daysAgo = (d: number) => new Date(Date.now() - d * DAY).toISOString();
export const minutesAgo = (m: number) => new Date(Date.now() - m * 60 * 1000).toISOString();

/** A date `d` days from today at the given local hour/minute. */
export const daysFromNowAt = (d: number, hour: number, minute = 0) => {
  const date = new Date(Date.now() + d * DAY);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
};
