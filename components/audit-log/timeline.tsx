"use client";

import { ArrowRightIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import StatusBadge from "@/components/reusable/status-badge";
import { useAuditLabels } from "./use-audit-labels";

type Snapshot = Record<string, unknown> | null;

export type TimelineEntry = {
  id: number;
  action: string;
  admin: { name: string } | null;
  reason: string | null;
  before: Snapshot;
  after: Snapshot;
  // ISO 8601
  at: string;
};

const DATE = { day: "numeric", month: "short", year: "numeric" } as const;
const MOMENT = { ...DATE, hour: "2-digit", minute: "2-digit" } as const;

const text = (snapshot: Snapshot, key: string) => {
  const value = snapshot?.[key];
  return typeof value === "string" && value ? value : null;
};

// Newest first: what was done, by whom, when, why and the status change.
// One record's trail, shown in its drawer
export default function AuditTimeline({
  entries,
}: {
  entries: TimelineEntry[];
}) {
  const format = useFormatter();
  const t = useTranslations("AuditLog.timeline");
  const { actionLabel } = useAuditLabels();

  return (
    <ol className="flex flex-col gap-3">
      {entries.map((entry) => {
        const from = text(entry.before, "status");
        const to = text(entry.after, "status");
        const until = text(entry.after, "suspended_until");
        return (
          <li
            key={entry.id}
            className="flex flex-col gap-1.5 rounded-lg border border-border px-3 py-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-foreground">
                {actionLabel(entry.action)}
              </span>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {format.dateTime(new Date(entry.at), MOMENT)}
              </span>
            </div>

            {from && to && from !== to && (
              <span className="flex items-center gap-1.5">
                <StatusBadge status={from} />
                <ArrowRightIcon
                  aria-hidden
                  className="size-3 text-muted-foreground rtl:rotate-180"
                />
                <StatusBadge status={to} />
                {until && (
                  <span className="text-[11px] text-muted-foreground">
                    {t("untilDate", {
                      date: format.dateTime(new Date(until), DATE),
                    })}
                  </span>
                )}
              </span>
            )}

            {entry.reason && (
              <p className="text-[13px] leading-relaxed text-pretty text-foreground">
                {entry.reason}
              </p>
            )}

            <span className="text-[11px] text-muted-foreground">
              {t("by", { name: entry.admin?.name ?? t("system") })}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
