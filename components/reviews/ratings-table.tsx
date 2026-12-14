"use client";

import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { useFormatter, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import type { StoreRating } from "@/types/reviews";
import DataTable from "@/components/common/data-table/data-table";

const RATING = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;

// Each store's rating with and without its hidden reviews
export default function RatingsTable({ stores }: { stores: StoreRating[] }) {
  const t = useTranslations("Reviews.ratings");
  const format = useFormatter();

  const columns = useMemo<ColumnDef<StoreRating>[]>(
    () => [
      {
        id: "store",
        header: t("store"),
        cell: ({ row }) => (
          <Link
            href={`/reviews?store=${row.original.id}&visibility=all`}
            className="font-semibold text-secondary underline-offset-2 hover:underline"
          >
            {row.original.name}
          </Link>
        ),
      },
      {
        id: "reviews",
        header: t("reviews"),
        cell: ({ row }) => (
          <span className="tabular-nums">
            {format.number(row.original.reviews)}
          </span>
        ),
      },
      {
        id: "hidden",
        header: t("hidden"),
        cell: ({ row }) => (
          <span
            className={cn(
              "tabular-nums",
              row.original.hidden === 0 && "text-muted-foreground",
            )}
          >
            {format.number(row.original.hidden)}
          </span>
        ),
      },
      {
        id: "before",
        header: t("before"),
        cell: ({ row }) => (
          <span className="tabular-nums">
            {format.number(row.original.before, RATING)}
          </span>
        ),
      },
      {
        id: "after",
        header: t("after"),
        cell: ({ row }) => (
          <span className="font-bold text-foreground tabular-nums">
            {row.original.after === null
              ? "—"
              : format.number(row.original.after, RATING)}
          </span>
        ),
      },
    ],
    [t, format],
  );

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold text-foreground">{t("title")}</h2>
      <DataTable
        data={stores}
        columns={columns}
        getRowId={(store) => String(store.id)}
        paginated={false}
        settings={false}
      />
    </section>
  );
}
