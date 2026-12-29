"use client";

import { useMemo, useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { IdCard } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { updateCountryIdTypes } from "@/lib/actions/countries";
import type { IdType } from "@/types/countries";
import type { Locale } from "@/types/shared";
import { Switch } from "@/components/ui/switch";
import DataTable from "@/components/common/data-table/data-table";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";

// A country's ID types, each turned on or off with a switch. Only types the
// platform supports there ("available") can be turned on. Saving refreshes
// the "id-types" tag, so the server page re-renders with the saved state
export default function IdTypesTable({
  idTypes,
  countryId,
  canEdit,
}: {
  idTypes: IdType[];
  countryId: number;
  // Part of the country, so changing them needs countries.edit
  canEdit: boolean;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Settings.Countries.IdTypes");
  const tCommon = useTranslations("Common");
  const [pending, startTransition] = useTransition();
  // Flips at once; once the save ends the rows show the refreshed list,
  // which is the old state again if the API refused
  const [rows, setOptimistic] = useOptimistic(idTypes);

  const columns = useMemo<ColumnDef<IdType>[]>(() => {
    // The API takes every enabled key at once, so one switch sends them all
    function toggle(key: string, enabled: boolean) {
      const next = idTypes.map((type) =>
        type.key === key ? { ...type, enabled } : type,
      );

      startTransition(async () => {
        setOptimistic(next);
        const result = await updateCountryIdTypes(
          countryId,
          next.filter((type) => type.enabled).map((type) => type.key),
        );

        if (!result.ok) {
          toast.error(result.message || tCommon("UpdateFailed"));
          return;
        }
        toast.success(result.data.message || tCommon("UpdatedSuccessfully"));
      });
    }

    return [
      {
        id: "name",
        accessorFn: (type) => type.names[locale] ?? type.name,
        header: t("Table.name"),
        enableHiding: false,
        cell: ({ getValue }) => (
          <span className="font-semibold text-foreground">
            {getValue<string>()}
          </span>
        ),
      },
      {
        accessorKey: "key",
        header: t("Table.key"),
        cell: ({ row }) => (
          <code dir="ltr" className="text-xs text-muted-foreground">
            {row.original.key}
          </code>
        ),
      },
      {
        accessorKey: "available",
        header: t("Table.availability"),
        cell: ({ row }) => (
          <StatusBadge
            status={row.original.available ? "active" : "inactive"}
            label={row.original.available ? t("available") : t("notAvailable")}
          />
        ),
      },
      {
        accessorKey: "enabled",
        header: t("Table.status"),
        cell: ({ row }) => {
          const type = row.original;
          const label = type.enabled ? t("enabled") : t("disabled");

          if (!canEdit) {
            return (
              <StatusBadge
                status={type.enabled ? "active" : "inactive"}
                label={label}
              />
            );
          }
          return (
            <div className="flex items-center gap-2">
              <Switch
                size="sm"
                checked={type.enabled}
                // An unavailable type can't be turned on; one that is on
                // anyway can still be turned off
                disabled={pending || (!type.available && !type.enabled)}
                onCheckedChange={(enabled) => toggle(type.key, enabled)}
                aria-label={t("toggleLabel", {
                  name: type.names[locale] ?? type.name,
                  state: label,
                })}
              />
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
          );
        },
      },
    ];
  }, [t, tCommon, locale, canEdit, pending, idTypes, countryId, setOptimistic]);

  return (
    <DataTable
      data={rows}
      columns={columns}
      getRowId={(type) => type.key}
      paginated={false}
      settings={false}
      emptyState={<EmptyState icon={IdCard} title={t("empty")} />}
    />
  );
}
