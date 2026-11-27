"use client";

import { useCallback, useMemo, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import {
  GlobeIcon,
  IdCard,
  MapPinIcon,
  PencilIcon,
  Rocket,
  Trash2Icon,
  UsersIcon,
} from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { deleteCountry } from "@/lib/actions/countries";
import type { Country, PriceSourceOption } from "@/types/countries";
import type { Can } from "@/types/roles";
import type { Locale, Pagination } from "@/types/shared";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import ActivateDialog from "./activate-dialog";
import CreateEdit from "./create-edit";

// Columns the screenshot leaves out; still a click away in the ⚙ menu
const HIDDEN_COLUMNS = ["code", "dial_code", "cities_count"];

export default function DataPreview({
  countries,
  meta,
  can,
  priceSources,
}: {
  countries: Country[];
  meta: Pagination;
  // Gold price sources (GET /metal-sources); empty without
  // metal_prices.view
  priceSources: PriceSourceOption[];
  // Hides actions the admin may not use; the API rejects them anyway
  can: Can<"countries">;
}) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const t = useTranslations("Settings.Countries");
  const tCountries = useTranslations("Countries");
  const tCommon = useTranslations("Common");
  const router = useRouter();

  // A fresh form per opening, kept mounted while it closes
  const [editing, setEditing] = useState<{
    country: Country;
    opening: number;
  }>();
  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState<Country>();
  // A fresh checklist per opening, so it rechecks the ID types
  const [activating, setActivating] = useState<{
    country: Country;
    opening: number;
  }>();
  const [activateOpen, setActivateOpen] = useState(false);

  const openActivate = useCallback((country: Country) => {
    setActivating((current) => ({
      country,
      opening: (current?.opening ?? 0) + 1,
    }));
    setActivateOpen(true);
  }, []);

  const openEdit = useCallback((country: Country) => {
    setEditing((current) => ({
      country,
      opening: (current?.opening ?? 0) + 1,
    }));
    setEditOpen(true);
  }, []);

  const sourceNames = useMemo(
    () => new Map(priceSources.map((source) => [source.id, source.name])),
    [priceSources],
  );

  const columns = useMemo<ColumnDef<Country>[]>(() => {
    const notSet = <span className="text-muted-foreground">{t("notSet")}</span>;

    return [
      {
        id: "name",
        accessorFn: (country) => country.name[locale],
        header: t("Table.country"),
        enableSorting: true,
        enableHiding: false,
        meta: { className: "min-w-48" },
        cell: ({ row }) => (
          <span className="flex items-center gap-2">
            <Image
              src={row.original.flag}
              alt=""
              width={20}
              height={14}
              className="h-3.5 w-5 rounded-xs object-cover"
            />
            <span className="font-semibold text-foreground">
              {row.original.name[locale]}
            </span>
          </span>
        ),
      },
      {
        id: "status",
        accessorFn: (country) =>
          country.status ?? (country.is_active ? "active" : "inactive"),
        header: t("Table.status"),
        cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />,
      },
      {
        accessorKey: "currency",
        header: t("Table.currency"),
        cell: ({ row }) => row.original.currency ?? "—",
      },
      {
        accessorKey: "vat_rate",
        header: t("Table.vat"),
        meta: { className: "tabular-nums" },
        // Number(): the API may send decimals as strings
        cell: ({ row }) =>
          row.original.vat_rate == null
            ? notSet
            : `${format.number(Number(row.original.vat_rate))}%`,
      },
      {
        accessorKey: "rounding_step",
        header: t("Table.rounding"),
        meta: { className: "tabular-nums" },
        // Prices round to the nearest step, e.g. 0.05 AED
        cell: ({ row }) => {
          const { rounding_step: step, currency } = row.original;
          if (step == null) return notSet;
          return [format.number(Number(step)), currency]
            .filter(Boolean)
            .join(" ");
        },
      },
      {
        accessorKey: "timezone",
        header: t("Table.timezone"),
        cell: ({ row }) =>
          row.original.timezone ? (
            <span dir="ltr">{row.original.timezone}</span>
          ) : (
            notSet
          ),
      },
      {
        id: "price_source",
        accessorFn: (country) =>
          country.gold_price_source_id == null
            ? undefined
            : sourceNames.get(country.gold_price_source_id),
        header: t("Table.metalPriceSource"),
        cell: ({ getValue }) => getValue<string | undefined>() || notSet,
      },
      {
        accessorKey: "kyc_provider",
        header: t("Table.kycProvider"),
        cell: ({ row }) => row.original.kyc_provider || notSet,
      },
      {
        accessorKey: "launch_date",
        header: t("Table.launchDate"),
        meta: { className: "tabular-nums" },
        cell: ({ row }) =>
          row.original.launch_date
            ? format.dateTime(new Date(row.original.launch_date), {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : "—",
      },
      {
        accessorKey: "waitlist_count",
        header: t("Table.waitlist"),
        meta: { className: "tabular-nums" },
        // Only a "Coming soon" country has people waiting for it
        cell: ({ row }) =>
          row.original.status === "coming_soon"
            ? (row.original.waitlist_count ?? 0)
            : "—",
      },
      {
        accessorKey: "code",
        header: t("Table.code"),
        enableSorting: true,
      },
      {
        accessorKey: "dial_code",
        header: t("Table.dialCode"),
        cell: ({ row }) => (
          <span dir="ltr" className="tabular-nums">
            {row.original.dial_code}
          </span>
        ),
      },
      {
        accessorKey: "cities_count",
        header: t("Table.cities"),
        enableSorting: true,
        meta: { className: "tabular-nums" },
        cell: ({ row }) => row.original.cities_count ?? "—",
      },
    ];
  }, [t, locale, format, sourceNames]);

  const rowActions = useMemo(() => {
    const actions: DataTableRowAction<Country>[] = [
      {
        label: tCountries("Cities.view"),
        icon: MapPinIcon,
        onSelect: (country) =>
          router.push(`/settings/countries/${country.id}/cities`),
      },
      {
        label: t("waitlistAction"),
        icon: UsersIcon,
        onSelect: (country) =>
          router.push(`/settings/countries/${country.id}/waitlist`),
      },
      {
        label: t("idTypesAction"),
        icon: IdCard,
        onSelect: (country) =>
          router.push(`/settings/countries/${country.id}/id-types`),
      },
    ];
    if (can.edit) {
      actions.push({
        label: t("activate"),
        icon: Rocket,
        onSelect: openActivate,
        hidden: (country) => country.status === "live",
        separatorBefore: true,
      });
      // Editing includes turning the country on or off
      actions.push({
        label: tCommon("Edit"),
        icon: PencilIcon,
        onSelect: openEdit,
      });
    }
    if (can.delete) {
      actions.push({
        label: tCommon("Delete"),
        icon: Trash2Icon,
        variant: "destructive",
        separatorBefore: true,
        onSelect: setDeleting,
      });
    }
    return actions;
  }, [
    can.edit,
    can.delete,
    t,
    tCountries,
    tCommon,
    openEdit,
    openActivate,
    router,
  ]);

  async function remove(reason: string) {
    if (!deleting) return false;
    const result = await deleteCountry(deleting.id, reason);

    if (!result.ok) {
      toast.error(result.message || tCountries("errorOccurred"));
      return false;
    }

    toast.success(result.data.message || tCommon("DeletedSuccessfully"));
  }

  return (
    <>
      <DataTable
        data={countries}
        meta={meta}
        columns={columns}
        getRowId={(country) => String(country.id)}
        rowActions={rowActions}
        defaultHidden={HIDDEN_COLUMNS}
        header={
          <div className="px-5 py-4">
            <h2 className="text-base font-bold text-foreground">
              {t("title")}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("description")}
            </p>
          </div>
        }
        emptyState={
          <EmptyState
            icon={GlobeIcon}
            title={tCountries("empty.title")}
            description={tCountries("empty.description")}
          />
        }
      />

      {editing && (
        <CreateEdit
          priceSources={priceSources}
          key={`${editing.country.id}-${editing.opening}`}
          country={editing.country}
          trigger={null}
          open={editOpen}
          onOpenChange={setEditOpen}
        />
      )}

      {activating && (
        <ActivateDialog
          key={`${activating.country.id}-${activating.opening}`}
          country={activating.country}
          open={activateOpen}
          onOpenChange={setActivateOpen}
        />
      )}

      <ConfirmDialog
        open={deleting !== undefined}
        onOpenChange={(open) => !open && setDeleting(undefined)}
        tone="destructive"
        icon={Trash2Icon}
        title={tCommon("DeleteTitle")}
        description={
          deleting
            ? tCountries("deleteDescription", {
                name: deleting.name[locale],
              })
            : tCommon("DeleteConfirmation")
        }
        confirmLabel={tCommon("Delete")}
        onConfirm={remove}
      />
    </>
  );
}
