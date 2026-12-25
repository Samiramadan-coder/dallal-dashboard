"use client";

import { useMemo, useState, type ReactNode } from "react";
import Image from "next/image";
import type { ColumnDef } from "@tanstack/react-table";
import { EyeIcon, UsersIcon } from "lucide-react";
import { useFormatter, useLocale, useNow, useTranslations } from "next-intl";

import type { Locale, Pagination } from "@/types/shared";
import type { User, UserRow } from "@/types/users";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import UserDetailsDrawer from "./details-drawer";
import { UsersStatusTabs } from "./filters";
import UserActionDialog, { USER_ACTION_ICONS } from "./user-action-dialog";
import {
  canConvert,
  sanctionsFor,
  type Sanction,
  type UserAction,
} from "./sanctions";

export default function DataPreview({
  users,
  meta,
  filtered,
  search,
  toolbar,
  canSanction,
  canEdit,
}: {
  users: UserRow[];
  meta: Pagination;
  // Some filter is on: the empty state offers to clear them
  filtered: boolean;
  // The search box above the table; left out when the page can't search
  search?: ReactNode;
  // The filters, rendered by the page
  toolbar: ReactNode;
  // users.sanction: Warn / Suspend / Ban / Lift
  canSanction: boolean;
  // users.edit: Convert to merchant
  canEdit: boolean;
}) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  // Same "now" on the server and the client, so "2 hours ago" hydrates
  const now = useNow({ updateInterval: 60_000 });
  const t = useTranslations("Users");
  const tCommon = useTranslations("Common");

  // Kept after closing, so the drawer can animate out with its content
  const [viewing, setViewing] = useState<UserRow>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Bumped on every open: the drawer loads again, so reopening it after
  // an action never shows the old data
  const [opened, setOpened] = useState(0);

  // The user whose action dialog is open, from a row menu or the drawer
  const [acting, setActing] = useState<{
    action: UserAction;
    user: Pick<User, "id" | "name">;
  }>();

  const open = (user: UserRow) => {
    setViewing(user);
    setOpened((n) => n + 1);
    setDrawerOpen(true);
  };

  const columns = useMemo<ColumnDef<UserRow>[]>(
    () => [
      {
        id: "user",
        header: t("table.user"),
        enableHiding: false,
        meta: { className: "min-w-44" },
        cell: ({ row }) => (
          <span className="flex flex-col gap-0.5">
            <span className="font-semibold text-foreground">
              {row.original.name}
            </span>
            <span className="text-[11px] text-muted-foreground">
              #{row.original.id}
              {row.original.public_name && ` · ${row.original.public_name}`}
            </span>
          </span>
        ),
      },
      {
        id: "contact",
        header: t("table.contact"),
        cell: ({ row }) => (
          <span className="flex flex-col gap-0.5">
            {row.original.phone && (
              <span dir="ltr" className="text-start tabular-nums">
                {row.original.phone}
              </span>
            )}
            {row.original.email && (
              <span className="text-[11px] text-muted-foreground">
                {row.original.email}
              </span>
            )}
            {!row.original.phone && !row.original.email && (
              <span className="text-muted-foreground">—</span>
            )}
          </span>
        ),
      },
      {
        id: "country",
        header: t("table.country"),
        cell: ({ row }) => {
          const country = row.original.countryInfo;
          if (country) {
            return (
              <span
                title={country.name[locale]}
                className="flex items-center gap-1.5"
              >
                <Image
                  src={country.flag}
                  alt=""
                  width={20}
                  height={14}
                  className="h-3.5 w-5 rounded-xs object-cover"
                />
                {country.code}
              </span>
            );
          }
          return (
            row.original.primary_country ?? (
              <span className="text-muted-foreground">—</span>
            )
          );
        },
      },
      {
        id: "level",
        header: t("table.level"),
        cell: ({ row }) =>
          row.original.level_label ?? (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        id: "status",
        header: t("table.status"),
        cell: ({ row }) => (
          <span className="flex flex-col gap-0.5">
            <StatusBadge
              status={row.original.status}
              label={row.original.status_label}
            />
            {row.original.suspended_until && (
              <span className="text-[11px] text-muted-foreground">
                {t("until", {
                  date: format.dateTime(
                    new Date(row.original.suspended_until),
                    { day: "numeric", month: "short", year: "numeric" },
                  ),
                })}
              </span>
            )}
          </span>
        ),
      },
      {
        id: "last_login",
        header: t("table.lastLogin"),
        cell: ({ row }) =>
          row.original.last_login_at ? (
            <span className="tabular-nums">
              {format.relativeTime(new Date(row.original.last_login_at), now)}
            </span>
          ) : (
            <span className="text-muted-foreground">{t("never")}</span>
          ),
      },
      {
        id: "joined",
        header: t("table.joined"),
        cell: ({ row }) => (
          <span className="tabular-nums">
            {format.dateTime(new Date(row.original.joined_at), {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </span>
        ),
      },
    ],
    [t, format, locale, now],
  );

  const rowActions = useMemo<DataTableRowAction<UserRow>[]>(() => {
    const view: DataTableRowAction<UserRow> = {
      label: tCommon("drawer.open"),
      icon: EyeIcon,
      onSelect: (user) => {
        setViewing(user);
        setOpened((n) => n + 1);
        setDrawerOpen(true);
      },
    };
    const item = (
      action: UserAction,
      extra: Partial<DataTableRowAction<UserRow>> = {},
    ): DataTableRowAction<UserRow> => ({
      label: t(`${action}.button`),
      icon: USER_ACTION_ICONS[action],
      onSelect: (user) => setActing({ action, user }),
      ...extra,
    });
    // A sanction shows only where the status takes it
    const sanction = (
      action: Sanction,
      extra: Partial<DataTableRowAction<UserRow>> = {},
    ) =>
      item(action, {
        hidden: (row) => !sanctionsFor(row.status).includes(action),
        ...extra,
      });

    // users.view is enough to view as the user
    const actions = [view, item("viewAs")];
    if (canEdit) {
      actions.push(item("convert", { hidden: (row) => !canConvert(row) }));
    }
    if (canSanction) {
      actions.push(
        sanction("warn", { separatorBefore: true }),
        sanction("suspend", { variant: "destructive" }),
        sanction("ban", { variant: "destructive" }),
        sanction("lift", { separatorBefore: true }),
      );
    }
    return actions;
  }, [canSanction, canEdit, t, tCommon]);

  return (
    <>
      <DataTable
        data={users}
        meta={meta}
        columns={columns}
        getRowId={(user) => String(user.id)}
        tabs={<UsersStatusTabs />}
        search={search}
        toolbar={toolbar}
        rowActions={rowActions}
        onRowClick={open}
        defaultHidden={["joined"]}
        emptyState={
          filtered ? (
            <EmptyState variant="filtered" />
          ) : (
            <EmptyState icon={UsersIcon} title={t("empty")} />
          )
        }
      />

      {viewing && (
        <UserDetailsDrawer
          key={`${viewing.id}-${opened}`}
          user={viewing}
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          canSanction={canSanction}
          canEdit={canEdit}
          onAction={(action, user) => setActing({ action, user })}
        />
      )}

      <UserActionDialog
        action={acting?.action}
        user={acting?.user}
        onOpenChange={(next) => !next && setActing(undefined)}
        // The user changed: the drawer would show the old data
        onDone={() => setDrawerOpen(false)}
      />
    </>
  );
}
