"use client";

import { useMemo } from "react";
import Image from "next/image";
import type { ColumnDef } from "@tanstack/react-table";
import { CoinsIcon } from "lucide-react";
import { useFormatter, useNow, useTranslations } from "next-intl";

import type { MetalSourceRow } from "@/types/metal-prices";
import DataTable from "@/components/common/data-table/data-table";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";

// Where each country's prices come from and the margin on every grade.
// Read only until the dashboard can save sources. A handful of countries:
// client mode, one page
export default function DataPreview({
  sources,
  grades,
}: {
  sources: MetalSourceRow[];
  // Margin keys ("gold_24", …) in column order
  grades: string[];
}) {
  const t = useTranslations("MetalPrices.marginHours");
  const format = useFormatter();
  // relativeTime needs a reference time; ticks every minute
  const now = useNow({ updateInterval: 60_000 });

  const columns = useMemo<ColumnDef<MetalSourceRow>[]>(
    () => [
      {
        id: "country",
        accessorFn: (source) => source.country.name,
        header: t("table.country"),
        enableHiding: false,
        enableSorting: true,
        cell: ({ row }) => (
          <span className="flex items-center gap-1.5 font-semibold text-foreground">
            {row.original.flag && (
              <Image
                src={row.original.flag}
                alt=""
                width={20}
                height={14}
                className="h-3.5 w-5 rounded-xs object-cover"
              />
            )}
            {row.original.country.name}
          </span>
        ),
      },
      {
        id: "source",
        header: t("table.source"),
        meta: { className: "min-w-44 whitespace-normal" },
        cell: ({ row }) => (
          <span className="flex flex-col gap-0.5">
            <span>{row.original.type_label}</span>
            {/* Local reference sources name the market they follow */}
            {row.original.reference_name && (
              <span className="text-[11px] text-muted-foreground">
                {row.original.reference_name}
              </span>
            )}
          </span>
        ),
      },
      ...grades.map<ColumnDef<MetalSourceRow>>((key) => {
        const [metal, karat] = key.split("_");
        return {
          id: key,
          accessorFn: (source) => source.margins[key],
          header: t("grade", { metal, karat }),
          meta: { className: "tabular-nums", tip: t("table.marginTip") },
          cell: ({ row }) => {
            const margin = row.original.margins[key];
            return margin === undefined ? (
              <span className="text-muted-foreground">—</span>
            ) : (
              <span dir="ltr">
                {format.number(margin / 100, {
                  style: "percent",
                  maximumFractionDigits: 2,
                })}
              </span>
            );
          },
        };
      }),
      {
        id: "lastFetched",
        accessorFn: (source) =>
          source.last_fetched_at
            ? new Date(source.last_fetched_at).getTime()
            : 0,
        header: t("table.lastFetched"),
        enableSorting: true,
        cell: ({ row }) => {
          const { last_fetched_at, delayed } = row.original;
          return (
            <span className="flex flex-col items-start gap-1">
              {last_fetched_at ? (
                // "5 minutes ago" can tick over between server and browser
                <span suppressHydrationWarning>
                  {format.relativeTime(new Date(last_fetched_at), now)}
                </span>
              ) : (
                <span className="text-muted-foreground">
                  {t("neverFetched")}
                </span>
              )}
              {delayed && (
                <StatusBadge status="delayed" label={t("delayed")} />
              )}
            </span>
          );
        },
      },
      {
        id: "lastError",
        header: t("table.lastError"),
        meta: { className: "min-w-48 max-w-80 whitespace-normal" },
        cell: ({ row }) =>
          row.original.last_error ? (
            <span className="text-xs text-destructive">
              {row.original.last_error}
            </span>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
    ],
    [t, format, now, grades],
  );

  return (
    <DataTable
      data={sources}
      columns={columns}
      getRowId={(source) => String(source.id)}
      paginated={false}
      emptyState={<EmptyState icon={CoinsIcon} title={t("empty")} />}
    />
  );
}
