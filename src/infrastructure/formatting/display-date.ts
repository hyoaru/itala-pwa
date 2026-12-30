// Display dates follow the browser's local calendar day so an entry recorded at
// an early-morning local time is not shown on the previous UTC day.
// Formatters are created per call so a changed runtime timezone is respected.

const format = (date: Date, options: Intl.DateTimeFormatOptions): string =>
  new Intl.DateTimeFormat("en-US", options).format(date);

export const formatShortDate = (date: Date): string =>
  format(date, { month: "short", day: "numeric" });

export const formatLongDate = (date: Date): string =>
  format(date, { month: "long", day: "numeric" });

export const formatMonthLabel = (date: Date): string =>
  format(date, { month: "long", year: "numeric" });

export const formatMonthName = (date: Date): string =>
  format(date, { month: "long" });
