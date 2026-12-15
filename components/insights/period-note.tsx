import { getFormatter, getTranslations } from "next-intl/server";

import type { DashboardRange } from "@/types/dashboard";

// "14 Nov – 13 Dec 2026 · Figures as of 13:11", under a dashboard.
// The range's days are calendar days, so they're read in UTC
export default async function PeriodNote({
  range,
  generatedAt,
}: {
  range?: DashboardRange;
  generatedAt: string;
}) {
  const [t, format] = await Promise.all([
    getTranslations("Insights"),
    getFormatter(),
  ]);

  const updated = t("updatedAt", {
    time: format.dateTime(new Date(generatedAt), {
      hour: "numeric",
      minute: "2-digit",
    }),
  });

  return (
    <p className="text-xs text-muted-foreground">
      {range && (
        <>
          {format.dateTimeRange(new Date(range.from), new Date(range.to), {
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "UTC",
          })}
          {" · "}
        </>
      )}
      {updated}
    </p>
  );
}
