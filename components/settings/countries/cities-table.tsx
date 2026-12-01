"use client";

import {
  useCallback,
  useMemo,
  useOptimistic,
  useState,
  useTransition,
} from "react";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { MapPinIcon, MapPinnedIcon, PencilIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { updateCity } from "@/lib/actions/cities";
import type { City } from "@/types/countries";
import type { Locale } from "@/types/shared";
import { Switch } from "@/components/ui/switch";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import type { LocationValue } from "@/components/form/location-picker";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import CreateEditCity from "./create-edit-city";

// Where the city map opens for a country with no cities yet (Dubai)
const FALLBACK_MAP_CENTER: LocationValue = {
  latitude: 25.2048,
  longitude: 55.2708,
};

// Number(): some Laravel responses send decimals as strings
function locationOf(city: City): LocationValue {
  return { latitude: Number(city.lat), longitude: Number(city.lng) };
}

// Every city of one country. Saving a city refreshes the "cities" tag, so
// the server page re-renders with the new list
export default function CitiesTable({
  cities,
  countryId,
  canEdit,
}: {
  cities: City[];
  countryId: number;
  canEdit: boolean;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Countries.Cities");
  const tCommon = useTranslations("Common");
  const router = useRouter();

  // Same pattern as the countries table: a fresh form per opening, kept
  // mounted while it closes
  const [editing, setEditing] = useState<{ city: City; opening: number }>();
  const [editOpen, setEditOpen] = useState(false);

  const openEdit = useCallback((city: City) => {
    setEditing((current) => ({
      city,
      opening: (current?.opening ?? 0) + 1,
    }));
    setEditOpen(true);
  }, []);

  const columns = useMemo<ColumnDef<City>[]>(
    () => [
      {
        id: "name",
        accessorFn: (city) => city.name[locale],
        header: t("Table.name"),
        enableSorting: true,
        enableHiding: false,
        cell: ({ row }) => (
          <span className="font-semibold text-foreground">
            {row.original.name[locale]}
          </span>
        ),
      },
      {
        id: "coordinates",
        header: t("Table.coordinates"),
        cell: ({ row }) => {
          const { latitude, longitude } = locationOf(row.original);
          return (
            <span dir="ltr" className="tabular-nums">
              {latitude.toFixed(4)}, {longitude.toFixed(4)}
            </span>
          );
        },
      },
      {
        id: "status",
        accessorKey: "is_active",
        header: t("Table.status"),
        cell: ({ row }) =>
          canEdit ? (
            <StatusSwitch city={row.original} />
          ) : (
            <StatusBadge
              status={row.original.is_active ? "active" : "inactive"}
              label={row.original.is_active ? t("active") : t("inactive")}
            />
          ),
      },
    ],
    [t, locale, canEdit],
  );

  const rowActions = useMemo<DataTableRowAction<City>[]>(() => {
    const actions: DataTableRowAction<City>[] = [
      {
        label: t("meetingPlacesAction"),
        icon: MapPinnedIcon,
        onSelect: (city) =>
          router.push(
            `/settings/countries/${countryId}/cities/${city.id}/meeting-places`,
          ),
      },
    ];
    if (canEdit) {
      actions.push({
        label: tCommon("Edit"),
        icon: PencilIcon,
        onSelect: openEdit,
      });
    }
    return actions;
  }, [canEdit, t, tCommon, openEdit, router, countryId]);

  return (
    <div className="flex flex-col gap-3">
      {canEdit && (
        <div className="flex justify-end">
          <CreateEditCity
            countryId={countryId}
            mapCenter={cities[0] ? locationOf(cities[0]) : FALLBACK_MAP_CENTER}
          />
        </div>
      )}

      <DataTable
        data={cities}
        columns={columns}
        getRowId={(city) => String(city.id)}
        rowActions={rowActions}
        emptyState={<EmptyState icon={MapPinIcon} title={t("empty")} />}
      />

      {editing && (
        <CreateEditCity
          key={`${editing.city.id}-${editing.opening}`}
          countryId={countryId}
          city={editing.city}
          mapCenter={locationOf(editing.city)}
          trigger={null}
          open={editOpen}
          onOpenChange={setEditOpen}
        />
      )}
    </div>
  );
}

// Flips at once; once the action ends the row shows the refreshed city,
// which is the old value again if the API refused
function StatusSwitch({ city }: { city: City }) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Countries.Cities");
  const tCommon = useTranslations("Common");
  const [isActive, setOptimistic] = useOptimistic(city.is_active);
  const [pending, startTransition] = useTransition();

  function toggle(next: boolean) {
    startTransition(async () => {
      setOptimistic(next);
      const result = await updateCity(city.id, { is_active: next });

      if (!result.ok) {
        toast.error(result.message || tCommon("UpdateFailed"));
        return;
      }
      toast.success(result.data.message || tCommon("UpdatedSuccessfully"));
    });
  }

  const label = isActive ? t("active") : t("inactive");

  return (
    <div className="flex items-center gap-2">
      <Switch
        size="sm"
        checked={isActive}
        disabled={pending}
        onCheckedChange={toggle}
        aria-label={`${city.name[locale]}: ${label}`}
      />
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}
