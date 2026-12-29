"use client";

import { useFormatter, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import StatusBadge from "@/components/reusable/status-badge";
import { slaState, type SlaKind, type SlaState } from "../sla";

// The badge's colour for each SLA state (constants/statuses tones)
const BADGE: Record<SlaState, string> = {
  within: "active",
  due: "pending",
  over: "rejected",
};

// How long a review has waited, against its SLA: "30 h · On time"
export default function WaitingTime({
  hours,
  kind,
}: {
  hours: number;
  kind: SlaKind;
}) {
  const format = useFormatter();
  const t = useTranslations("Verifications.sla");
  const state = slaState(hours, kind);

  return (
    <span className="flex flex-wrap items-center gap-2">
      <span
        className={cn(
          "tabular-nums",
          state === "over" && "font-semibold text-destructive",
        )}
      >
        {hours >= 48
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
      <StatusBadge status={BADGE[state]} label={t(state)} />
    </span>
  );
}
