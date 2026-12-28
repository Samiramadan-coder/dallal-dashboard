"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  EyeIcon,
  HandshakeIcon,
  MessagesSquareIcon,
  StoreIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import type { DealParty, DealRow, DealType } from "@/types/deals";
import type { Pagination } from "@/types/shared";
import { RESET_PAGE } from "@/components/common/data-table/search-params";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import { CountryCell, DateCell } from "@/components/subscriptions/cells";
import DealDrawer from "./details-drawer";
import { DealsSearch, DealsTabs, useDealsParams } from "./filters";

// Offers and deals have separate ids, so the type is part of the key
const keyOf = (row: DealRow) => `${row.type}-${row.id}`;

const parseKey = (key: string | null) => {
  const match = key?.match(/^(offer|deal)-(\d+)$/);
  return match ? { type: match[1] as DealType, id: Number(match[2]) } : null;
};

const storeOf = (row: DealRow) =>
  [row.seller, row.buyer].find((party) => party?.type === "store");

export default function DataPreview({
  deals,
  meta,
  filtered,
  toolbar,
  canViewChat,
}: {
  deals: DealRow[];
  meta: Pagination;
  // Some filter is on: the empty state offers to clear them
  filtered: boolean;
  // The filters, rendered by the page
  toolbar: ReactNode;
  // conversations.view
  canViewChat: boolean;
}) {
  const t = useTranslations("Deals");
  const router = useRouter();
  const [{ open: openKey }, setParams] = useDealsParams();

  const current = parseKey(openKey);
  // Kept after closing, so the drawer can animate out with its content
  const [shown, setShown] = useState(openKey);
  if (current && openKey !== shown) setShown(openKey);
  const shownDeal = parseKey(shown);

  // The open row lives in the URL, so it can be shared. shallow: the rows
  // don't depend on it
  const open = (key: string | null) =>
    void setParams({ open: key }, { shallow: true });

  const columns = useMemo<ColumnDef<DealRow>[]>(() => {
    const party = (role: "buyer" | "seller"): ColumnDef<DealRow> => ({
      id: role,
      header: t(`table.${role}`),
      cell: ({ row }) => <Party party={row.original[role]} />,
    });

    return [
      {
        id: "subject",
        header: t("table.subject"),
        enableHiding: false,
        meta: { className: "min-w-52 max-w-72" },
        cell: ({ row }) => {
          const { listing, sell_request, type_label, id, source_label } =
            row.original;
          return (
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate font-semibold text-foreground">
                {listing?.title ?? sell_request?.category ?? source_label}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {type_label} #{id} · {source_label}
              </span>
            </span>
          );
        },
      },
      party("buyer"),
      party("seller"),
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
        id: "amount",
        header: t("table.amount"),
        cell: ({ row }) => {
          const { offer_amount, final_amount, price_lowered } = row.original;
          const amount = final_amount ?? offer_amount;
          if (!amount) {
            return <span className="text-muted-foreground">—</span>;
          }
          return (
            <span className="flex flex-col gap-0.5">
              <span className="text-foreground tabular-nums">
                {amount.formatted}
              </span>
              {price_lowered && offer_amount && (
                <span className="text-[11px] text-destructive tabular-nums">
                  {t("table.loweredFrom", { amount: offer_amount.formatted })}
                </span>
              )}
            </span>
          );
        },
      },
      {
        id: "status",
        header: t("table.status"),
        cell: ({ row }) => (
          <span className="flex flex-col items-start gap-0.5">
            <StatusBadge
              status={row.original.status}
              label={row.original.status_label}
            />
            {row.original.auto_closed && (
              <span className="text-[11px] text-muted-foreground">
                {t("table.auto")}
              </span>
            )}
          </span>
        ),
      },
      {
        id: "updated",
        header: t("table.updated"),
        cell: ({ row }) => <DateCell value={row.original.updated_at} />,
      },
    ];
  }, [t]);

  const rowActions: DataTableRowAction<DealRow>[] = [
    {
      label: t("open"),
      icon: EyeIcon,
      onSelect: (row) => open(keyOf(row)),
    },
    {
      label: t("openChat"),
      icon: MessagesSquareIcon,
      hidden: (row) => !canViewChat || row.chat_thread_id === null,
      onSelect: (row) =>
        router.push(`/conversations?thread=${row.chat_thread_id}`),
    },
    {
      label: t("storeDeals"),
      icon: StoreIcon,
      hidden: (row) => !storeOf(row),
      onSelect: (row) =>
        void setParams({ store: storeOf(row)?.id ?? null, ...RESET_PAGE }),
    },
  ];

  return (
    <>
      <DataTable
        data={deals}
        meta={meta}
        // The API's page size is fixed
        pageSizeOptions={[meta.per_page]}
        columns={columns}
        getRowId={keyOf}
        search={<DealsSearch />}
        tabs={<DealsTabs />}
        toolbar={toolbar}
        rowActions={rowActions}
        onRowClick={(row) => open(keyOf(row))}
        emptyState={
          filtered ? (
            <EmptyState variant="filtered" />
          ) : (
            <EmptyState icon={HandshakeIcon} title={t("empty")} />
          )
        }
      />

      {shownDeal && (
        <DealDrawer
          key={shown}
          type={shownDeal.type}
          id={shownDeal.id}
          open={current !== null}
          onOpenChange={(next) => !next && open(null)}
          canViewChat={canViewChat}
        />
      )}
    </>
  );
}

function Party({ party }: { party: DealParty | null }) {
  const t = useTranslations("Deals");
  if (!party) return <span className="text-muted-foreground">—</span>;

  return (
    <span className="flex flex-col gap-0.5">
      <span className="text-foreground">{party.name}</span>
      <span className="text-[11px] text-muted-foreground">
        {t(`parties.${party.type}`)} · #{party.id}
      </span>
    </span>
  );
}
