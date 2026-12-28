"use client";

import { useTranslations } from "next-intl";

import { getUser } from "@/lib/actions/users";
import type { User, UserRow } from "@/types/users";
import { Button } from "@/components/ui/button";
import DetailsDrawer from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import { useDetail } from "@/components/reusable/use-detail";
import { USER_ACTION_ICONS } from "./user-action-dialog";
import { canConvert, sanctionsFor, type UserAction } from "./sanctions";
import DrawerBody from "./drawer-body";

// One user: account, current sanction, verification, country moves,
// selling activity, phones, sanction history and other admin activity.
// Opened by the table (row click or ⋯ menu); the row's data shows in the
// header at once, the rest loads on open
export default function UserDetailsDrawer({
  user,
  open,
  onOpenChange,
  canSanction,
  canEdit,
  onAction,
}: {
  user: UserRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // users.sanction: Warn / Suspend / Ban / Lift
  canSanction: boolean;
  // users.edit: Convert to merchant
  canEdit: boolean;
  onAction: (action: UserAction, user: User) => void;
}) {
  const t = useTranslations("Users");
  const { status, detail, retry } = useDetail(getUser, [user.id]);

  const current = detail?.user ?? user;
  // View as user first (anyone here may), then convert, then sanctions
  const actions: UserAction[] = detail
    ? [
        "viewAs",
        ...(canEdit && canConvert(detail.user, detail.flags)
          ? (["convert"] as const)
          : []),
        ...(canSanction ? sanctionsFor(detail.user.status) : []),
      ]
    : [];

  return (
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
        actions.map((action) => {
          const Icon = USER_ACTION_ICONS[action];
          const destructive = ["warn", "suspend", "ban"].includes(action);
          return (
            <Button
              key={action}
              variant="outline"
              className={
                destructive
                  ? "text-destructive hover:text-destructive"
                  : undefined
              }
              onClick={() => onAction(action, detail.user)}
            >
              <Icon />
              {t(`${action}.button`)}
            </Button>
          );
        })
      }
    >
      {detail && <DrawerBody detail={detail} row={user} />}
    </DetailsDrawer>
  );
}
