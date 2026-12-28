"use client";

import { useFormatter } from "next-intl";

import type { DATE, DAY, MOMENT } from "@/lib/date-formats";
import { DATE_TIME } from "@/lib/date-formats";
import Dash from "./dash";

// A date from the API, or a dash when there is none
export default function DateText({
  value,
  options = DATE_TIME,
}: {
  value: string | null | undefined;
  options?: typeof DATE | typeof DATE_TIME | typeof MOMENT | typeof DAY;
}) {
  const format = useFormatter();
  if (!value) return <Dash />;
  return <>{format.dateTime(new Date(value), options)}</>;
}
