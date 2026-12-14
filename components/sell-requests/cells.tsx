"use client";

import { useTranslations } from "next-intl";

import type { SellRequestFlag } from "@/types/sell-requests";
import { dynamicMessages } from "@/lib/dynamic-messages";
import StatusBadge from "@/components/reusable/status-badge";

// "new_piece" → "New piece", for a flag we have no label for yet
function humanize(key: string) {
  const text = key.replace(/[_-]+/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// One chip per sign of a hidden merchant
export function Flags({ flags }: { flags: SellRequestFlag[] }) {
  const t = dynamicMessages(useTranslations("SellRequests.flags"));

  if (!flags?.length) {
    return <span className="text-muted-foreground">—</span>;
  }

  return (
    <span className="flex flex-wrap gap-1">
      {flags.map((flag) => {
        const key = typeof flag === "string" ? flag : flag.key;
        const label =
          (typeof flag !== "string" && flag.label) ||
          (t.has(key) ? t(key) : humanize(key));
        return <StatusBadge key={key} status="pending" label={label} />;
      })}
    </span>
  );
}
