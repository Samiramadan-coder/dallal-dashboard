"use client";

import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import type { Report, ReportStatus } from "@/types/reports";
import StatusBadge from "@/components/reusable/status-badge";

// Each report status borrows the tone of a shared one: waiting, taken up,
// upheld (red) and dropped (muted)
const TONE: Record<ReportStatus, string> = {
  open: "pending",
  in_review: "under_review",
  confirmed: "rejected",
  dismissed: "closed",
};

export function ReportStatusBadge({
  report,
}: {
  report: Pick<Report, "status" | "status_label">;
}) {
  return (
    <StatusBadge status={TONE[report.status]} label={report.status_label} />
  );
}

export const isResolved = (report: Pick<Report, "status">) =>
  report.status === "confirmed" || report.status === "dismissed";

// How many reports against the account were upheld; red from the count that
// brings a warning
export function ConfirmedCount({ count }: { count: number }) {
  const t = useTranslations("Reports");

  return (
    <span
      className={cn(
        "text-[11px] tabular-nums",
        count >= 3 ? "font-semibold text-destructive" : "text-muted-foreground",
      )}
    >
      {t("confirmedCount", { count })}
    </span>
  );
}

// What the report is about, in one line
export const targetText = ({ target, target_user }: Report) =>
  target.title ||
  target.body ||
  target.name ||
  (target.type === "user" ? target_user?.name : null) ||
  (target.id === null ? target.type_label : `#${target.id}`);
