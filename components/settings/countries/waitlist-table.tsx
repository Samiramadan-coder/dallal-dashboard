"use client";

import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { UsersIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import type { WaitlistEntry } from "@/types/countries";
import type { Pagination } from "@/types/shared";
import DataTable from "@/components/common/data-table/data-table";
import EmptyState from "@/components/reusable/empty-state";

const TYPES = ["user", "merchant"] as const;

function isKnownType(type: string): type is (typeof TYPES)[number] {
  return (TYPES as readonly string[]).includes(type);
}

// People who signed up for a country, one page at a time (page and
// per_page live in the URL)
export default function WaitlistTable({
  entries,
  meta,
}: {
  entries: WaitlistEntry[];
  meta: Pagination;
}) {
  const format = useFormatter();
  const t = useTranslations("Settings.Countries.Waitlist");

  const columns = useMemo<ColumnDef<WaitlistEntry>[]>(
    () => [
      {
        accessorKey: "name",
        header: t("Table.name"),
        enableHiding: false,
        cell: ({ row }) => (
          <span className="font-semibold text-foreground">
            {row.original.name || "—"}
          </span>
        ),
      },
      {
        accessorKey: "type",
        header: t("Table.type"),
        cell: ({ row }) => {
          const type = row.original.type;
          if (!type) return "—";
          return isKnownType(type) ? t(`Types.${type}`) : type;
        },
      },
      {
        accessorKey: "email",
        header: t("Table.email"),
        cell: ({ row }) => <span dir="ltr">{row.original.email || "—"}</span>,
      },
      {
        accessorKey: "phone",
        header: t("Table.phone"),
        cell: ({ row }) => (
          <span dir="ltr" className="tabular-nums">
            {row.original.phone || "—"}
          </span>
        ),
      },
      {
        accessorKey: "created_at",
        header: t("Table.joined"),
        meta: { className: "tabular-nums" },
        cell: ({ row }) =>
          row.original.created_at
            ? format.dateTime(new Date(row.original.created_at), {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : "—",
      },
    ],
    [t, format],
  );

  return (
    <DataTable
      data={entries}
      meta={meta}
      columns={columns}
      getRowId={(entry) => String(entry.id)}
      emptyState={<EmptyState icon={UsersIcon} title={t("empty")} />}
    />
  );
}
