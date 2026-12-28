// The date formats screens share, for next-intl's format.dateTime

export const DATE = {
  day: "numeric",
  month: "short",
  year: "numeric",
} as const;

export const DATE_TIME = {
  ...DATE,
  hour: "numeric",
  minute: "2-digit",
} as const;

// The same with a two-digit hour: "09:05"
export const MOMENT = { ...DATE, hour: "2-digit", minute: "2-digit" } as const;

// "2029-01-15" is a calendar day: formatted in UTC so it doesn't shift
export const DAY = { ...DATE, timeZone: "UTC" } as const;
