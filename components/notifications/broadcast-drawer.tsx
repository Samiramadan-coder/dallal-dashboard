"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";

import type { BroadcastRow } from "@/types/notifications";
import DetailsDrawer, {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";

// The counts the API may report, mapped to their labels
const STAT_LABELS: Record<string, string> = {
  recipients: "table.reach",
  processed: "details.processed",
  sent: "details.sent",
  failed: "details.failed",
  turned_off: "details.turnedOff",
  no_device: "details.noDevice",
  no_email: "details.noEmail",
  read: "details.read",
};

// Every number in `stats`, with the group (channel) it sits under
function counts(value: unknown, group = ""): [string, string, number][] {
  if (!value || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([key, item]) =>
    typeof item === "number"
      ? [[group, key, item] as [string, string, number]]
      : counts(item, key),
  );
}

export default function BroadcastDrawer({
  broadcast,
  onOpenChange,
}: {
  broadcast: BroadcastRow | undefined;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("Notifications");
  const format = useFormatter();

  // Kept after closing, so the drawer can animate out with its content
  const [shown, setShown] = useState(broadcast);
  if (broadcast && broadcast !== shown) setShown(broadcast);
  if (!shown) return null;

  const channel = (key: string) =>
    key === "push" || key === "in_app" || key === "email"
      ? t(`channels.${key}`)
      : "";
  const stats = counts(shown.stats);

  return (
    <DetailsDrawer
      size="lg"
      trigger={null}
      open={broadcast !== undefined}
      onOpenChange={onOpenChange}
      title={t("details.title")}
      description={<span className="font-mono">#{shown.id}</span>}
      headerActions={
        <StatusBadge status={shown.status} label={shown.status_label} />
      }
    >
      {(["ar", "en"] as const).map((lang) => (
        <Section key={lang} title={t(`details.${lang}`)}>
          <div
            dir={lang === "ar" ? "rtl" : "ltr"}
            className="flex flex-col gap-1 rounded-lg border border-border px-3 py-2.5"
          >
            <span className="text-[13px] font-semibold text-foreground">
              {shown.title[lang]}
            </span>
            <span className="text-xs whitespace-pre-line text-muted-foreground">
              {shown.body[lang]}
            </span>
          </div>
        </Section>
      ))}

      <Section title={t("details.audience")}>
        <DrawerDetails>
          <Detail label={t("table.country")}>{shown.country ?? "—"}</Detail>
          <Detail label={t("table.audience")}>
            {[shown.segment_label, shown.level_label ?? shown.plan]
              .filter(Boolean)
              .join(" · ")}
          </Detail>
          <Detail label={t("table.channels")}>
            {shown.channels.map((item) => item.label).join(" · ")}
          </Detail>
          {shown.link && (
            <Detail label={t("details.link")}>
              <span dir="ltr">{shown.link.url}</span>
            </Detail>
          )}
          {shown.scheduled_local && (
            <Detail label={t("details.scheduled")}>
              <span dir="ltr">{shown.scheduled_local}</span> · {shown.timezone}
            </Detail>
          )}
        </DrawerDetails>
      </Section>

      <Section title={t("details.results")}>
        {stats.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {t("details.notStarted")}
          </p>
        ) : (
          <DrawerDetails>
            {stats.map(([group, key, value]) => (
              <Detail
                key={`${group}.${key}`}
                label={[
                  channel(group),
                  STAT_LABELS[key]
                    ? t(STAT_LABELS[key] as "details.sent")
                    : key,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              >
                {format.number(value)}
              </Detail>
            ))}
          </DrawerDetails>
        )}
      </Section>
    </DetailsDrawer>
  );
}
