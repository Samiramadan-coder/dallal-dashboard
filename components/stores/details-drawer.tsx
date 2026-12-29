"use client";

import { useState } from "react";
import { PencilIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { extendStoreTrial, getStore } from "@/lib/actions/stores";
import type { StoreRow } from "@/types/stores";
import { Button } from "@/components/ui/button";
import DetailsDrawer from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import ExtendTrialDialog from "@/components/subscriptions/extend-trial-dialog";
import { useDetail } from "@/components/reusable/use-detail";
import EditStoreDialog from "./edit-store-dialog";
import { STORE_ACTION_ICONS, type StoreAction } from "./store-action-dialog";
import DrawerBody from "./drawer-body";

// Unavailable / available for a store that is open or switched off; a
// suspended or closed store goes through suspend / unsuspend instead
export function availabilityAction(status: string): StoreAction | null {
  if (status === "active") return "unavailable";
  if (status === "unavailable") return "available";
  return null;
}

function ActionIconOf({ action }: { action: StoreAction }) {
  const Icon = STORE_ACTION_ICONS[action];
  return <Icon />;
}

export type Target = { id: number; name: string };

// One store: suspension, profile, owner, team, licence, subscription, trust,
// every branch (approve / reject for the pending ones), latest listings,
// reviews, reports and audit trail. Opened by the table; the row's data shows in the header at once, the rest loads on open
export default function StoreDetailsDrawer({
  store,
  open,
  onOpenChange,
  canSuspend,
  canEdit,
  canExtendTrial,
  canViewReports,
  startEditing = false,
  onAction,
}: {
  store: StoreRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // stores.suspend: Suspend / Unsuspend
  canSuspend: boolean;
  // stores.edit: public info, approve / reject branches, unavailable /
  // available
  canEdit: boolean;
  // subscriptions.edit: extend a free trial
  canExtendTrial: boolean;
  // reports.view: the reviews and reports sections
  canViewReports: boolean;
  // Opened from "Edit info" in the row menu
  startEditing?: boolean;
  onAction: (action: StoreAction, target: Target) => void;
}) {
  const t = useTranslations("Stores");
  const { status, detail, retry, reload } = useDetail(getStore, [store.id]);
  const [extending, setExtending] = useState(false);
  const [editing, setEditing] = useState(startEditing);

  const current = detail ?? store;
  const action: StoreAction =
    current.status === "suspended" ? "unsuspend" : "suspend";
  const ActionIcon = STORE_ACTION_ICONS[action];
  const availability = canEdit ? availabilityAction(current.status) : null;

  return (
    <>
      {detail && canExtendTrial && (
        <ExtendTrialDialog
          name={detail.name}
          open={extending}
          onOpenChange={setExtending}
          run={(days, reason) => extendStoreTrial(detail.id, days, reason)}
          onDone={reload}
        />
      )}
      {detail && canEdit && editing && (
        <EditStoreDialog
          detail={detail}
          onOpenChange={setEditing}
          onDone={reload}
        />
      )}
      <DetailsDrawer
        size="lg"
        trigger={null}
        open={open}
        onOpenChange={onOpenChange}
        title={current.name}
        description={<span className="font-mono">#{current.id}</span>}
        headerActions={
          <StatusBadge status={current.status} label={current.status_label} />
        }
        status={status}
        onRetry={retry}
        footer={
          detail &&
          (canSuspend || canEdit) && (
            <>
              {canEdit && (
                <Button variant="outline" onClick={() => setEditing(true)}>
                  <PencilIcon />
                  {t("edit.button")}
                </Button>
              )}
              {availability && (
                <Button
                  variant="outline"
                  onClick={() => onAction(availability, detail)}
                >
                  <ActionIconOf action={availability} />
                  {t(`${availability}.button`)}
                </Button>
              )}
              {canSuspend && (
                <Button
                  variant="outline"
                  className={
                    action === "suspend"
                      ? "text-destructive hover:text-destructive"
                      : undefined
                  }
                  onClick={() => onAction(action, detail)}
                >
                  <ActionIcon />
                  {t(`${action}.button`)}
                </Button>
              )}
            </>
          )
        }
      >
        {detail && (
          <DrawerBody
            detail={detail}
            row={store}
            canEdit={canEdit}
            canExtendTrial={canExtendTrial}
            canViewReports={canViewReports}
            onAction={onAction}
            onExtendTrial={() => setExtending(true)}
          />
        )}
      </DetailsDrawer>
    </>
  );
}
