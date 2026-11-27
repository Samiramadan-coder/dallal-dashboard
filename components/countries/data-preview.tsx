"use client";

import { useCallback, useMemo, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { GlobeIcon, MapPinIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { deleteCountry } from "@/lib/actions/countries";
import type { Country } from "@/types/countries";
import type { Can } from "@/types/roles";
import type { Locale, Pagination } from "@/types/shared";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import CreateEdit from "./create-edit";

export default function DataPreview({
  countries,
  meta,
  can,
}: {
  countries: Country[];
  meta: Pagination;
  // Hides actions the admin may not use; the API rejects them anyway
  can: Can<"countries">;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Countries");
  const tCommon = useTranslations("Common");
  const router = useRouter();

  // Same pattern as the admins table: a fresh form per opening, kept
  // mounted while it closes
  const [editing, setEditing] = useState<{
    country: Country;
    opening: number;
  }>();
  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState<Country>();

  const openEdit = useCallback((country: Country) => {
    setEditing((current) => ({
      country,
      opening: (current?.opening ?? 0) + 1,
    }));
    setEditOpen(true);
  }, []);

  const columns = useMemo<ColumnDef<Country>[]>(
    () => [
      {
        id: "name",
        accessorFn: (country) => country.name[locale],
        header: t("Table.name"),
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
      {
        id: "status",
        accessorFn: (country) =>
          country.status ?? (country.is_active ? "active" : "inactive"),
        header: t("Table.status"),
        cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />,
      },
    ],
    [t, locale],
  );

  const rowActions = useMemo(() => {
    const actions: DataTableRowAction<Country>[] = [
      {
        label: t("Cities.view"),
        icon: MapPinIcon,
        onSelect: (country) => router.push(`/countries/${country.id}/cities`),
      },
    ];
    if (can.edit) {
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
  }, [can.edit, can.delete, t, tCommon, openEdit, router]);

  async function remove(reason: string) {
    if (!deleting) return false;
    const result = await deleteCountry(deleting.id, reason);

    if (!result.ok) {
      toast.error(result.message || t("errorOccurred"));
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
        emptyState={
          <EmptyState
            icon={GlobeIcon}
            title={t("empty.title")}
            description={t("empty.description")}
          />
        }
      />

      {editing && (
        <CreateEdit
          key={`${editing.country.id}-${editing.opening}`}
          country={editing.country}
          trigger={null}
          open={editOpen}
          onOpenChange={setEditOpen}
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
            ? t("deleteDescription", { name: deleting.name[locale] })
            : tCommon("DeleteConfirmation")
        }
        confirmLabel={tCommon("Delete")}
        onConfirm={remove}
      />
    </>
  );
}
