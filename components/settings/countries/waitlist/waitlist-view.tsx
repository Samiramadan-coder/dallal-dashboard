"use client";

import { useMemo } from "react";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { UsersIcon } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import type { Country, WaitlistEntry } from "@/types/countries";
import type { Locale } from "@/types/shared";
import DataTable from "@/components/common/data-table/data-table";
import ExportButton from "@/components/common/data-table/export-button";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import type { WaitlistSummary } from "./summarize";
import WaitlistChart from "./waitlist-chart";

// A country's waitlist: its numbers, the last 30 days of sign-ups and
// everyone on it (the table pages on its own, since the page has them all)
export default function WaitlistView({
  country,
  entries,
  summary,
}: {
  country: Country;
  entries: WaitlistEntry[];
  summary: WaitlistSummary;
}) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const t = useTranslations("Settings.Countries.Waitlist");

  // Newest first
  const rows = useMemo(
    () => entries.toSorted((a, b) => b.created_at.localeCompare(a.created_at)),
    [entries],
  );

  const columns = useMemo<ColumnDef<WaitlistEntry>[]>(
    () => [
      {
        id: "name",
        header: t("Table.name"),
        enableHiding: false,
        // A merchant's shop leads, with the person under it
        cell: ({ row }) => {
          const { name, shop_name: shop } = row.original;
          if (!shop && !name) return "—";
          return (
            <span className="flex flex-col">
              <span className="font-semibold text-foreground">
                {shop || name}
              </span>
              {shop && name && (
                <span className="text-xs text-muted-foreground">{name}</span>
              )}
            </span>
          );
        },
      },
      {
        id: "contact",
        header: t("Table.contact"),
        cell: ({ row }) => {
          const { phone, email } = row.original;
          const [value, kind] = phone
            ? [phone, t("Table.phone")]
            : [email, t("Table.email")];
          if (!value) return "—";
          return (
            <span>
              <span dir="ltr" className="text-foreground">
                {value}
              </span>{" "}
              <span className="text-muted-foreground">({kind})</span>
            </span>
          );
        },
      },
      {
        accessorKey: "created_at",
        header: t("Table.signedUp"),
        enableSorting: true,
        meta: { className: "tabular-nums" },
        cell: ({ row }) =>
          format.dateTime(new Date(row.original.created_at), {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
      },
      {
        accessorKey: "type",
        header: t("Table.accountType"),
        cell: ({ row }) => (
          <StatusBadge
            status={row.original.type}
            label={row.original.type_label ?? undefined}
          />
        ),
      },
      {
        id: "city",
        header: t("Table.city"),
        cell: ({ row }) => row.original.city || "—",
      },
    ],
    [t, format],
  );

  const countryName = country.name[locale];
  const stats = [
    { label: t("Stats.total"), value: format.number(summary.total) },
    {
      label: t("Stats.lastWeek"),
      value:
        summary.lastWeek > 0
          ? `+${format.number(summary.lastWeek)}`
          : format.number(0),
    },
    { label: t("Stats.stores"), value: format.number(summary.stores) },
  ];

  return (
    <section className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-foreground">
            {t("title", { country: countryName })}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t("description")}
          </p>
        </div>

        <ExportButton
          url={`/api/countries/${country.id}/waitlist/export`}
          filename={`${country.code.toLowerCase()}-waitlist.csv`}
          label={t("exportCsv")}
          onError={(message) => toast.error(message)}
        />
      </div>

      <dl className="flex flex-wrap gap-x-10 gap-y-3">
        {stats.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-2xl font-bold text-foreground tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <WaitlistChart days={summary.days} />

      <DataTable
        data={rows}
        columns={columns}
        getRowId={(entry) => String(entry.id)}
        defaultPageSize={10}
        emptyState={<EmptyState icon={UsersIcon} title={t("empty")} />}
      />
    </section>
  );
}
