"use client";

import { ImageOffIcon, MapPinIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import type { StoreBranch } from "@/types/stores";
import { Button } from "@/components/ui/button";
import StatusBadge from "@/components/reusable/status-badge";
import { STORE_ACTION_ICONS, type StoreAction } from "./store-action-dialog";
import type { Target } from "./details-drawer";

// A new branch waiting for its storefront photo to be checked. The API
// sends pending_review; pending is the older name
export function isPendingBranch(status: string) {
  return status === "pending_review" || status === "pending";
}

// A branch: where it is, its storefront photo and, while pending,
// approve / reject
export function Branch({
  branch,
  storeName,
  canEdit,
  onAction,
}: {
  branch: StoreBranch;
  storeName: string;
  canEdit: boolean;
  onAction: (action: StoreAction, target: Target) => void;
}) {
  const t = useTranslations("Stores");
  // A branch the store didn't name goes by its city: "فرع دبي"
  const name =
    branch.name ||
    (branch.city
      ? t("details.branchIn", { city: branch.city.name })
      : storeName);
  const pending = isPendingBranch(branch.status);

  return (
    <li className="flex gap-3 rounded-lg border border-border p-3">
      {branch.exterior_photo_url ? (
        <a
          href={branch.exterior_photo_url}
          target="_blank"
          rel="noreferrer"
          title={t("details.openPhoto")}
          className="block size-20 shrink-0 overflow-hidden rounded-md border border-border bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- storefront photos may come from any storage host */}
          <img
            src={branch.exterior_photo_url}
            alt={t("details.exteriorPhoto")}
            className="size-full object-cover"
          />
        </a>
      ) : (
        <span
          title={t("details.noPhoto")}
          className="flex size-20 shrink-0 items-center justify-center rounded-md border border-dashed border-border text-muted-foreground"
        >
          <ImageOffIcon aria-hidden className="size-4" />
        </span>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
            {name}
            {branch.is_main && (
              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                {t("details.main")}
              </span>
            )}
          </span>
          <StatusBadge status={branch.status} label={branch.status_label} />
        </div>

        <span className="text-[12px] text-muted-foreground">
          {[branch.city?.name, branch.address].filter(Boolean).join(" · ") ||
            "—"}
        </span>

        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
          {branch.phone && (
            <span dir="ltr" className="text-muted-foreground tabular-nums">
              {branch.phone}
            </span>
          )}
          {branch.lat !== null && branch.lng !== null && (
            <a
              href={`https://www.google.com/maps?q=${branch.lat},${branch.lng}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-secondary underline-offset-2 hover:underline"
            >
              <MapPinIcon aria-hidden className="size-3" />
              {t("details.map")}
            </a>
          )}
        </span>

        {branch.status === "rejected" && branch.reason && (
          <p className="rounded-md bg-destructive/10 px-2 py-1.5 text-[12px] text-pretty text-foreground">
            {branch.reason}
          </p>
        )}

        {pending && canEdit && (
          <div className="flex gap-2 pt-1">
            <Button
              size="sm"
              variant="outline"
              onClick={() => onAction("approve", { id: branch.id, name })}
            >
              <STORE_ACTION_ICONS.approve />
              {t("approve.button")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-destructive hover:text-destructive"
              onClick={() => onAction("reject", { id: branch.id, name })}
            >
              <STORE_ACTION_ICONS.reject />
              {t("reject.button")}
            </Button>
          </div>
        )}
      </div>
    </li>
  );
}
