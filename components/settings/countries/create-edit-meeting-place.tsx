"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { useLocale, useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch, type SubmitHandler } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import Header from "@/components/form/header";
import Footer from "@/components/form/footer";
import Switch from "@/components/form/switch";
import NormalFormSelect from "@/components/form/select";
import AddButton from "@/components/form/add-button";
import LocationPicker, {
  type LocationValue,
} from "@/components/form/location-picker";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";
import {
  createMeetingPlace,
  updateMeetingPlace,
} from "@/lib/actions/meeting-places";
import {
  MEETING_PLACE_TYPES,
  type MeetingPlace,
  type MeetingPlaceFormValues,
  meetingPlaceSchema,
} from "@/types/countries";
import type { Locale } from "@/types/shared";
import { useMeetingPlaceTypeLabel } from "./meeting-place-type";

const EMPTY = {
  type: "",
  name: { en: "", ar: "" },
  lat: NaN,
  lng: NaN,
  is_active: true,
} satisfies MeetingPlaceFormValues;

// Missing coordinates become NaN, so the form asks for them
function toNumber(value: number | string | null) {
  return value === null || value === "" ? NaN : Number(value);
}

function toFormValues(place?: MeetingPlace): MeetingPlaceFormValues {
  if (!place) return EMPTY;
  return {
    type: place.type,
    name: { en: place.name.en, ar: place.name.ar },
    lat: toNumber(place.lat),
    lng: toNumber(place.lng),
    is_active: place.is_active,
  };
}

// Six decimals is ~10 cm; map clicks give far more digits than that
function round(value: number) {
  return Math.round(value * 1e6) / 1e6;
}

type CreateEditMeetingPlaceProps = {
  cityId: number;
  // Edit mode when given
  meetingPlace?: MeetingPlace;
  // Defaults to the "Add meeting place" button; null for a dialog opened
  // only through `open` (e.g. from the table's row menu)
  trigger?: React.ReactNode | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  // Where the map opens before a point is picked, e.g. the city
  mapCenter: LocationValue;
};

export default function CreateEditMeetingPlace({
  cityId,
  meetingPlace,
  trigger,
  mapCenter,
  open: controlledOpen,
  onOpenChange,
}: CreateEditMeetingPlaceProps) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Countries.MeetingPlaces");
  const tCountries = useTranslations("Countries");
  const tCommon = useTranslations("Common");
  const typeLabel = useMeetingPlaceTypeLabel();
  const form = useRef<HTMLFormElement>(null);
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;

  function setOpen(next: boolean) {
    setUncontrolledOpen(next);
    onOpenChange?.(next);
  }
  const isEdit = Boolean(meetingPlace);

  const {
    control,
    register,
    reset,
    setError,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<MeetingPlaceFormValues>({
    resolver: zodResolver(
      meetingPlaceSchema((key) => tCountries(key as never)),
    ),
    defaultValues: toFormValues(meetingPlace),
  });

  const [lat, lng] = useWatch({ control, name: ["lat", "lng"] });
  const hasPoint =
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180;

  // A type the API sent that isn't in our list stays selectable
  const types: string[] = [...MEETING_PLACE_TYPES];
  if (meetingPlace && !types.includes(meetingPlace.type)) {
    types.push(meetingPlace.type);
  }

  const onSubmit: SubmitHandler<MeetingPlaceFormValues> = async (values) => {
    const result = meetingPlace
      ? await updateMeetingPlace(meetingPlace.id, values)
      : await createMeetingPlace(cityId, values);

    if (!result.ok) {
      Object.entries(result.fieldErrors ?? {}).forEach(([field, message]) => {
        setError(field as keyof MeetingPlaceFormValues, {
          type: "server",
          message,
        });
      });
      toast.error(result.message || tCommon("ErrorOccurred"));
      return;
    }

    toast.success(
      result.data.message ||
        tCommon(isEdit ? "UpdatedSuccessfully" : "CreatedSuccessfully"),
    );
    // The action's updateTag re-renders the page with the saved place
    setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        // Every open starts from the saved place (or empty when adding)
        if (value) reset(toFormValues(meetingPlace));
      }}
    >
      {trigger === null ? null : trigger ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : (
        <AddButton label={t("add")} />
      )}

      <DialogContent
        showCloseButton={false}
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 bg-card p-0 sm:max-w-xl"
      >
        <Header
          title={isEdit ? t("edit") : t("add")}
          description={isEdit ? t("editDescription") : t("addDescription")}
        />

        <form
          ref={form}
          onSubmit={handleSubmit(onSubmit)}
          className="flex-1 space-y-5 overflow-y-auto px-5 py-5"
        >
          <NormalFormSelect<MeetingPlaceFormValues>
            name="type"
            control={control}
            required
            label={t("Fields.Type.label")}
            placeholder={t("Fields.Type.placeholder")}
            dir={locale === "ar" ? "rtl" : "ltr"}
            options={types.map((type) => ({
              value: type,
              label: typeLabel(type, meetingPlace?.type_label),
            }))}
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <LabeledField
              required
              id="meeting-place-name-en"
              label={t("Fields.Name.labelEn")}
              error={errors.name?.en}
            >
              <Input
                {...register("name.en")}
                {...fieldA11yProps("meeting-place-name-en", errors.name?.en)}
                type="text"
                dir="ltr"
                placeholder={t("Fields.Name.placeholderEn")}
                className="h-10 bg-background font-inter"
              />
            </LabeledField>

            <LabeledField
              required
              id="meeting-place-name-ar"
              label={t("Fields.Name.labelAr")}
              error={errors.name?.ar}
            >
              <Input
                {...register("name.ar")}
                {...fieldA11yProps("meeting-place-name-ar", errors.name?.ar)}
                type="text"
                dir="rtl"
                placeholder={t("Fields.Name.placeholderAr")}
                className="h-10 bg-background font-cairo"
              />
            </LabeledField>
          </div>

          <div className="space-y-2">
            <div className="grid gap-5 sm:grid-cols-2">
              <LabeledField
                required
                id="meeting-place-lat"
                label={tCountries("Cities.Fields.Lat.label")}
                error={errors.lat}
              >
                <Input
                  {...register("lat", { valueAsNumber: true })}
                  {...fieldA11yProps("meeting-place-lat", errors.lat)}
                  type="number"
                  step="any"
                  dir="ltr"
                  placeholder="25.2697"
                  className="h-10 bg-background tabular-nums"
                />
              </LabeledField>

              <LabeledField
                required
                id="meeting-place-lng"
                label={tCountries("Cities.Fields.Lng.label")}
                error={errors.lng}
              >
                <Input
                  {...register("lng", { valueAsNumber: true })}
                  {...fieldA11yProps("meeting-place-lng", errors.lng)}
                  type="number"
                  step="any"
                  dir="ltr"
                  placeholder="55.2962"
                  className="h-10 bg-background tabular-nums"
                />
              </LabeledField>
            </div>

            <p className="text-xs text-muted-foreground">
              {tCountries("Cities.mapHint")}
            </p>

            {open && (
              <div className="overflow-hidden rounded-md border border-border">
                <LocationPicker
                  value={
                    hasPoint ? { latitude: lat, longitude: lng } : mapCenter
                  }
                  onChange={({ latitude, longitude }) => {
                    const options = { shouldValidate: true, shouldDirty: true };
                    setValue("lat", round(latitude), options);
                    setValue("lng", round(longitude), options);
                  }}
                />
              </div>
            )}
          </div>

          <Switch<MeetingPlaceFormValues>
            name="is_active"
            control={control}
            label={t("Fields.IsActive.label")}
          />
        </form>

        <Footer form={form} loading={isSubmitting} />
      </DialogContent>
    </Dialog>
  );
}
