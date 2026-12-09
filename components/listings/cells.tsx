"use client";

import { useFormatter, useNow, useTranslations } from "next-intl";

import type { ReviewReason } from "@/types/listings";
import StatusBadge from "@/components/reusable/status-badge";

// Why a listing is in the review queue: one chip per trigger (new store,
// price drop, banned word…), labelled by the API
export function ReviewReasons({ reasons }: { reasons: ReviewReason[] }) {
  if (!reasons?.length) {
    return <span className="text-muted-foreground">—</span>;
  }

  return (
    <span className="flex flex-wrap gap-1">
      {reasons.map((reason) => (
        <StatusBadge key={reason.key} status="pending" label={reason.label} />
      ))}
    </span>
  );
}

// How long a listing has waited for review, counted from when the seller
// published it: "5 h", "3 days"
export function WaitingTime({ since }: { since: string | null }) {
  const format = useFormatter();
  // Ticks every minute, so the queue ages while the page is open
  const now = useNow({ updateInterval: 60_000 });
  const t = useTranslations("Listings");

  if (!since) return <span className="text-muted-foreground">—</span>;

  const hours = Math.max(
    0,
    Math.floor((now.getTime() - new Date(since).getTime()) / 3_600_000),
  );

  return (
    <span
      title={format.dateTime(new Date(since), DATE_TIME)}
      className="tabular-nums"
    >
      {hours < 1
        ? t("justNow")
        : hours >= 48
          ? format.number(Math.floor(hours / 24), {
              style: "unit",
              unit: "day",
              unitDisplay: "long",
            })
          : format.number(hours, {
              style: "unit",
              unit: "hour",
              unitDisplay: "short",
            })}
    </span>
  );
}

const DATE_TIME = {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
} as const;
