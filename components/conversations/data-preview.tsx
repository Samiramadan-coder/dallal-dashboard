"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { EyeIcon, MessagesSquareIcon, StoreIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import type {
  ConversationParticipant,
  ConversationRow,
} from "@/types/conversations";
import type { Pagination } from "@/types/shared";
import { RESET_PAGE } from "@/components/common/data-table/search-params";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import { CountryCell, DateCell } from "@/components/subscriptions/cells";
import ConversationDrawer from "./details-drawer";
import {
  ConversationsSearch,
  ConversationsTabs,
  useConversationsParams,
} from "./filters";

const side = (row: ConversationRow, role: ConversationParticipant["role"]) =>
  row.participants.find((participant) => participant.role === role);

const storeOf = (row: ConversationRow) =>
  row.participants.find((participant) => participant.type === "store");

export default function DataPreview({
  conversations,
  meta,
  filtered,
  toolbar,
  canSanction,
}: {
  conversations: ConversationRow[];
  meta: Pagination;
  // Some filter is on: the empty state offers to clear them
  filtered: boolean;
  // The filters, rendered by the page
  toolbar: ReactNode;
  // users.sanction: Warn / Suspend / Ban from the drawer
  canSanction: boolean;
}) {
  const t = useTranslations("Conversations");
  const format = useFormatter();
  const [{ thread }, setParams] = useConversationsParams();

  // Kept after closing, so the drawer can animate out with its content
  const [shownThread, setShownThread] = useState(thread);
  if (thread !== null && thread !== shownThread) setShownThread(thread);

  // The open chat lives in the URL, so other pages can link to it. shallow:
  // the rows don't depend on it
  const open = (id: number | null) =>
    void setParams({ thread: id }, { shallow: true });

  const columns = useMemo<ColumnDef<ConversationRow>[]>(() => {
    const participant = (
      role: ConversationParticipant["role"],
    ): ColumnDef<ConversationRow> => ({
      id: role,
      header: t(`table.${role}`),
      cell: ({ row }) => {
        const person = side(row.original, role);
        if (!person) return <span className="text-muted-foreground">—</span>;
        return (
          <span className="flex flex-col gap-0.5">
            <span className="text-foreground">{person.name}</span>
            <span className="text-[11px] text-muted-foreground">
              {t(`types.${person.type}`)} · #{person.id}
            </span>
          </span>
        );
      },
    });

    // A count that asks for attention when it isn't zero
    const count = (
      id: "flagged" | "reports",
      value: (row: ConversationRow) => number,
    ): ColumnDef<ConversationRow> => ({
      id,
      header: t(`table.${id}`),
      cell: ({ row }) => {
        const n = value(row.original);
        return n > 0 ? (
          <span className="font-semibold text-destructive tabular-nums">
            {format.number(n)}
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        );
      },
    });

    return [
      {
        id: "subject",
        header: t("table.subject"),
        enableHiding: false,
        meta: { className: "min-w-52 max-w-72" },
        cell: ({ row }) => {
          const { subject } = row.original;
          return (
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate font-semibold text-foreground">
                {subject?.title ?? `#${row.original.id}`}
              </span>
              {subject && (
                <span className="text-[11px] text-muted-foreground">
                  {t(`subjects.${subject.type}`)} · #{subject.id}
                </span>
              )}
            </span>
          );
        },
      },
      participant("buyer"),
      participant("seller"),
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
        id: "deal",
        header: t("table.deal"),
        cell: ({ row }) =>
          row.original.deal ? (
            <StatusBadge
              status={row.original.deal.status}
              label={row.original.deal.status_label}
            />
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        id: "messages",
        header: t("table.messages"),
        cell: ({ row }) => (
          <span className="tabular-nums">
            {format.number(row.original.messages_count)}
          </span>
        ),
      },
      count("flagged", (row) => row.flagged_count),
      count("reports", (row) => row.reports_count),
      {
        id: "last",
        header: t("table.last"),
        cell: ({ row }) => <DateCell value={row.original.last_message_at} />,
      },
    ];
  }, [t, format]);

  const rowActions: DataTableRowAction<ConversationRow>[] = [
    {
      label: t("open"),
      icon: EyeIcon,
      onSelect: (row) => open(row.id),
    },
    {
      label: t("storeConversations"),
      icon: StoreIcon,
      hidden: (row) => !storeOf(row),
      onSelect: (row) =>
        void setParams({ store: storeOf(row)?.id ?? null, ...RESET_PAGE }),
    },
  ];

  return (
    <>
      <DataTable
        data={conversations}
        meta={meta}
        // The API's page size is fixed
        pageSizeOptions={[meta.per_page]}
        columns={columns}
        getRowId={(row) => String(row.id)}
        search={<ConversationsSearch />}
        tabs={<ConversationsTabs />}
        toolbar={toolbar}
        rowActions={rowActions}
        onRowClick={(row) => open(row.id)}
        emptyState={
          filtered ? (
            <EmptyState variant="filtered" />
          ) : (
            <EmptyState icon={MessagesSquareIcon} title={t("empty")} />
          )
        }
      />

      {shownThread !== null && (
        <ConversationDrawer
          key={shownThread}
          id={shownThread}
          open={thread !== null}
          onOpenChange={(next) => !next && open(null)}
          canSanction={canSanction}
        />
      )}
    </>
  );
}
