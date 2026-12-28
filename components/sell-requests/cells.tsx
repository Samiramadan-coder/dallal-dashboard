"use client";

import { useTranslations } from "next-intl";

import { humanize } from "@/lib/utils";
import type { SellRequestFlag } from "@/types/sell-requests";
import { dynamicMessages } from "@/lib/dynamic-messages";
import StatusBadge from "@/components/reusable/status-badge";
import Dash from "@/components/reusable/dash";

// One chip per sign of a hidden merchant
export function Flags({ flags }: { flags: SellRequestFlag[] }) {
  const t = dynamicMessages(useTranslations("SellRequests.flags"));

  if (!flags?.length) {
    return <Dash />;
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
