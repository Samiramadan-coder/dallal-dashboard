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
import { MapPinnedIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import {
  deleteMeetingPlace,
  updateMeetingPlace,
} from "@/lib/actions/meeting-places";
import type { City, MeetingPlace } from "@/types/countries";
import type { Locale } from "@/types/shared";
import { Switch } from "@/components/ui/switch";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import type { LocationValue } from "@/components/form/location-picker";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import CreateEditMeetingPlace from "./create-edit-meeting-place";
import { useMeetingPlaceTypeLabel } from "./meeting-place-type";

// Number(): some Laravel responses send decimals as strings
function cityLocation(city: City): LocationValue {
  return { latitude: Number(city.lat), longitude: Number(city.lng) };
}

// Every meeting place of one city. Saving or deleting refreshes the
// "meeting-places" tag, so the server page re-renders with the new list
export default function MeetingPlacesTable({
  meetingPlaces,
  city,
  canEdit,
}: {
  meetingPlaces: MeetingPlace[];
  city: City;
  canEdit: boolean;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Countries.MeetingPlaces");
  const tCommon = useTranslations("Common");
  const typeLabel = useMeetingPlaceTypeLabel();

  // A fresh form per opening, kept mounted while it closes
  const [editing, setEditing] = useState<{
    place: MeetingPlace;
    opening: number;
  }>();
  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState<MeetingPlace>();

  const openEdit = useCallback((place: MeetingPlace) => {
    setEditing((current) => ({
      place,
      opening: (current?.opening ?? 0) + 1,
    }));
    setEditOpen(true);
  }, []);

  const columns = useMemo<ColumnDef<MeetingPlace>[]>(
    () => [
      {
        id: "name",
        accessorFn: (place) => place.name[locale],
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
        id: "type",
        accessorFn: (place) => typeLabel(place.type, place.type_label),
        header: t("Table.type"),
        enableSorting: true,
      },
      {
        id: "coordinates",
        header: t("Table.coordinates"),
        cell: ({ row }) => {
          const { lat, lng } = row.original;
          if (lat === null || lng === null) return "—";
          return (
            <span dir="ltr" className="tabular-nums">
              {Number(lat).toFixed(4)}, {Number(lng).toFixed(4)}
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
            <StatusSwitch place={row.original} />
          ) : (
            <StatusBadge
              status={row.original.is_active ? "active" : "inactive"}
              label={row.original.is_active ? t("active") : t("inactive")}
            />
          ),
      },
    ],
    [t, locale, canEdit, typeLabel],
  );

  const rowActions = useMemo<DataTableRowAction<MeetingPlace>[]>(
    () =>
      canEdit
        ? [
            { label: tCommon("Edit"), icon: PencilIcon, onSelect: openEdit },
            {
              label: tCommon("Delete"),
              icon: Trash2Icon,
              variant: "destructive",
              separatorBefore: true,
              onSelect: setDeleting,
            },
          ]
        : [],
    [canEdit, tCommon, openEdit],
  );

  async function remove() {
    if (!deleting) return false;
    const result = await deleteMeetingPlace(deleting.id);

    if (!result.ok) {
      toast.error(result.message || tCommon("DeleteFailed"));
      return false;
    }

    toast.success(result.data.message || tCommon("DeletedSuccessfully"));
  }

  return (
    <div className="flex flex-col gap-3">
      {canEdit && (
        <div className="flex justify-end">
          <CreateEditMeetingPlace
            cityId={city.id}
            mapCenter={cityLocation(city)}
          />
        </div>
      )}

      <DataTable
        data={meetingPlaces}
        columns={columns}
        getRowId={(place) => String(place.id)}
        rowActions={rowActions}
        emptyState={<EmptyState icon={MapPinnedIcon} title={t("empty")} />}
      />

      {editing && (
        <CreateEditMeetingPlace
          key={`${editing.place.id}-${editing.opening}`}
          cityId={city.id}
          meetingPlace={editing.place}
          mapCenter={cityLocation(city)}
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
        // The delete endpoint takes no reason
        requireReason={false}
        title={tCommon("DeleteTitle")}
        description={
          deleting
            ? t("deleteDescription", { name: deleting.name[locale] })
            : tCommon("DeleteConfirmation")
        }
        confirmLabel={tCommon("Delete")}
        onConfirm={remove}
      />
    </div>
  );
}

// Flips at once; once the action ends the row shows the refreshed place,
// which is the old value again if the API refused
function StatusSwitch({ place }: { place: MeetingPlace }) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Countries.MeetingPlaces");
  const tCommon = useTranslations("Common");
  const [isActive, setOptimistic] = useOptimistic(place.is_active);
  const [pending, startTransition] = useTransition();

  function toggle(next: boolean) {
    startTransition(async () => {
      setOptimistic(next);
      const result = await updateMeetingPlace(place.id, { is_active: next });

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
        aria-label={`${place.name[locale]}: ${label}`}
      />
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}
