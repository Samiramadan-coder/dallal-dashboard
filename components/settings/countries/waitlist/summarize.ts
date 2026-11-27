import type { WaitlistEntry } from "@/types/countries";

const DAY_MS = 24 * 60 * 60 * 1000;
const CHART_DAYS = 30;

export type WaitlistDay = {
  // "YYYY-MM-DD" in the country's time zone
  date: string;
  count: number;
  // Everyone on the list by the end of this day
  total: number;
};

export type WaitlistSummary = {
  total: number;
  lastWeek: number;
  stores: number;
  days: WaitlistDay[];
};

// The waitlist's numbers and its last 30 days, one entry per day (empty
// days included). Runs on the server, so every viewer sees the same days
export function summarizeWaitlist(
  entries: WaitlistEntry[],
  timeZone: string,
  now = Date.now(),
): WaitlistSummary {
  // en-CA formats as YYYY-MM-DD
  const dayOf = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const today = Date.parse(`${dayOf.format(now)}T00:00:00Z`);
  const keys = Array.from({ length: CHART_DAYS }, (_, i) =>
    new Date(today - (CHART_DAYS - 1 - i) * DAY_MS).toISOString().slice(0, 10),
  );

  const counts = new Map(keys.map((key) => [key, 0]));
  let before = 0;
  let lastWeek = 0;
  let stores = 0;

  for (const entry of entries) {
    const joined = Date.parse(entry.created_at);
    if (entry.type === "merchant") stores++;
    if (now - joined <= 7 * DAY_MS) lastWeek++;

    const key = dayOf.format(joined);
    const count = counts.get(key);
    if (count !== undefined) counts.set(key, count + 1);
    else if (key < keys[0]) before++;
  }

  let total = before;
  const days = keys.map((date) => {
    const count = counts.get(date) ?? 0;
    total += count;
    return { date, count, total };
  });

  return { total: entries.length, lastWeek, stores, days };
}
