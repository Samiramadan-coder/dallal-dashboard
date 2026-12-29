"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  CircleCheckIcon,
  EyeIcon,
  LifeBuoyIcon,
  UserCheckIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { assignTicket } from "@/lib/actions/support";
import type { AuditLogAdminOption } from "@/types/audit-log";
import type { Pagination } from "@/types/shared";
import type { SupportTicket, SupportTicketRow } from "@/types/support";
import AssignDialog from "@/components/reusable/assign-dialog";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import EmptyState from "@/components/reusable/empty-state";
import { CountryCell, DateCell } from "@/components/subscriptions/cells";
import { isClosed, PriorityBadge, ReplyDue, TicketStatusBadge } from "./cells";
import CloseTicketDialog from "./close-dialog";
import SupportDetailsDrawer from "./details-drawer";
import type { SupportStatusTab } from "./search-params";
import { SupportStatusTabs } from "./filters";
import { useResultToast } from "@/components/reusable/use-result-toast";
import Dash from "@/components/reusable/dash";

export default function DataPreview({
  tickets,
  meta,
  status,
  filtered,
  toolbar,
  canReply,
  canLiftSanction = false,
  adminId,
  assignees,
}: {
  tickets: SupportTicketRow[];
  meta: Pagination;
  // The open tab: only the ones still waiting show when the reply is due
  status: SupportStatusTab;
  // Some filter is on: the empty state offers to clear them
  filtered: boolean;
  // The filters, rendered by the page
  toolbar: ReactNode;
  // support.reply: Reply / Assign / Close
  canReply: boolean;
  // users.sanction: a reply to an appeal may lift the sanction
  canLiftSanction?: boolean;
  // The signed-in admin
  adminId: number;
  assignees: AuditLogAdminOption[];
}) {
  const t = useTranslations("Support");
  const tCommon = useTranslations("Common");
  const showResult = useResultToast();

  // Kept after closing, so the drawer can animate out with its content
  const [viewing, setViewing] = useState<SupportTicketRow>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Bumped after an action: the open drawer reloads
  const [version, setVersion] = useState(0);
  const [assigning, setAssigning] = useState<SupportTicket>();
  const [closing, setClosing] = useState<SupportTicket>();

  const open = (ticket: SupportTicketRow) => {
    setViewing(ticket);
    setDrawerOpen(true);
  };

  const reload = () => setVersion((n) => n + 1);

  const queue = status === "open";

  const columns = useMemo<ColumnDef<SupportTicketRow>[]>(() => {
    const list: ColumnDef<SupportTicketRow>[] = [
      {
        id: "ticket",
        header: t("table.ticket"),
        enableHiding: false,
        meta: { className: "min-w-52 max-w-72" },
        cell: ({ row }) => (
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate font-semibold text-foreground">
              {row.original.subject}
            </span>
            <span className="font-mono text-[11px] text-muted-foreground">
              {row.original.reference}
            </span>
          </span>
        ),
      },
      {
        id: "user",
        header: t("table.user"),
        meta: { className: "min-w-40 max-w-56" },
        cell: ({ row }) => {
          const { user, store } = row.original;
          if (!user) return <Dash />;
          return (
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-foreground">{user.name}</span>
              <span className="truncate text-[11px] text-muted-foreground">
                {store?.name ?? user.email}
              </span>
            </span>
          );
        },
      },
      {
        id: "category",
        header: t("table.category"),
        cell: ({ row }) => row.original.category_label,
      },
      {
        id: "priority",
        header: t("table.priority"),
        cell: ({ row }) => <PriorityBadge ticket={row.original} />,
      },
      {
        id: "country",
        header: t("table.country"),
        cell: ({ row }) => (
          <CountryCell
            country={row.original.countryInfo}
            code={row.original.country}
          />
        ),
      },
      {
        id: "status",
        header: t("table.status"),
        cell: ({ row }) => <TicketStatusBadge ticket={row.original} />,
      },
      {
        id: "assigned",
        header: t("table.assigned"),
        cell: ({ row }) =>
          row.original.assigned_to?.name ?? (
            <span className="text-muted-foreground">{t("unassigned")}</span>
          ),
      },
      {
        id: "lastMessage",
        header: t("table.lastMessage"),
        cell: ({ row }) => <DateCell value={row.original.last_message_at} />,
      },
    ];

    if (queue) {
      list.push({
        id: "replyDue",
        header: t("table.replyDue"),
        cell: ({ row }) => <ReplyDue ticket={row.original} />,
      });
    }

    return list;
  }, [t, queue]);

  const rowActions = useMemo<DataTableRowAction<SupportTicketRow>[]>(() => {
    // One click, no dialog: a ticket taken by mistake can be assigned on
    async function take(ticket: SupportTicketRow) {
      const result = await assignTicket(ticket.id);
      if (!showResult(result, t("assign.success"))) return;
      setVersion((n) => n + 1);
    }

    const actions: DataTableRowAction<SupportTicketRow>[] = [
      {
        label: tCommon("drawer.open"),
        icon: EyeIcon,
        onSelect: (ticket) => {
          setViewing(ticket);
          setDrawerOpen(true);
        },
      },
    ];
    if (canReply) {
      actions.push(
        {
          label: t("assign.buttonMine"),
          icon: UserCheckIcon,
          separatorBefore: true,
          hidden: (row) => isClosed(row) || row.assigned_to?.id === adminId,
          onSelect: (ticket) => void take(ticket),
        },
        {
          label: t("close.button"),
          icon: CircleCheckIcon,
          hidden: isClosed,
          onSelect: setClosing,
        },
      );
    }
    return actions;
  }, [canReply, adminId, showResult, t, tCommon]);

  return (
    <>
      <DataTable
        data={tickets}
        meta={meta}
        columns={columns}
        getRowId={(ticket) => String(ticket.id)}
        tabs={<SupportStatusTabs />}
        toolbar={toolbar}
        rowActions={rowActions}
        onRowClick={open}
        emptyState={
          filtered ? (
            <EmptyState variant="filtered" />
          ) : (
            <EmptyState
              icon={LifeBuoyIcon}
              title={queue ? t("emptyQueue") : t("empty")}
            />
          )
        }
      />

      {viewing && (
        <SupportDetailsDrawer
          key={viewing.id}
          item={viewing}
          version={version}
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          canReply={canReply}
          canLiftSanction={canLiftSanction}
          onAssign={setAssigning}
          onClose={setClosing}
          onReplied={reload}
        />
      )}

      <AssignDialog
        namespace="Support.assign"
        id={assigning?.id}
        assign={assignTicket}
        adminId={adminId}
        assignees={assignees}
        onOpenChange={(next) => !next && setAssigning(undefined)}
        onDone={reload}
      />

      <CloseTicketDialog
        ticket={closing}
        onOpenChange={(next) => !next && setClosing(undefined)}
        onDone={reload}
      />
    </>
  );
}
