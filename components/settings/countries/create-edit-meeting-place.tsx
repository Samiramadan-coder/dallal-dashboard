"use client";

import { useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch, type SubmitHandler } from "react-hook-form";
import { useDialogOpen } from "@/components/reusable/use-dialog-open";
import BilingualInputs from "@/components/form/bilingual-inputs";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import Header from "@/components/form/header";
import Footer from "@/components/form/footer";
import Switch from "@/components/form/switch";
import NormalFormSelect from "@/components/form/select";
import AddButton from "@/components/form/add-button";
import type { LocationValue } from "@/components/form/location-picker";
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
import { setServerErrors } from "@/components/form/server-errors";
import { useResultToast } from "@/components/reusable/use-result-toast";
import LocationFields from "./location-fields";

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
  const showResult = useResultToast();
  const typeLabel = useMeetingPlaceTypeLabel();
  const form = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useDialogOpen(controlledOpen, onOpenChange);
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

  // A type the API sent that isn't in our list stays selectable
  const types: string[] = [...MEETING_PLACE_TYPES];
  if (meetingPlace && !types.includes(meetingPlace.type)) {
    types.push(meetingPlace.type);
  }

  const onSubmit: SubmitHandler<MeetingPlaceFormValues> = async (values) => {
    const result = meetingPlace
      ? await updateMeetingPlace(meetingPlace.id, values)
      : await createMeetingPlace(cityId, values);

    if (!result.ok) setServerErrors(setError, result);
    const success = tCommon(
      isEdit ? "UpdatedSuccessfully" : "CreatedSuccessfully",
    );
    if (!showResult(result, success)) return;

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

          <BilingualInputs
            id="meeting-place-name"
            fields={{
              en: register("name.en"),
              ar: register("name.ar"),
            }}
            labels={{
              en: t("Fields.Name.labelEn"),
              ar: t("Fields.Name.labelAr"),
            }}
            placeholders={{
              en: t("Fields.Name.placeholderEn"),
              ar: t("Fields.Name.placeholderAr"),
            }}
            errors={errors.name}
            fonts
          />

          <LocationFields
            id="meeting-place"
            fields={{
              lat: register("lat", { valueAsNumber: true }),
              lng: register("lng", { valueAsNumber: true }),
            }}
            values={{ lat, lng }}
            errors={errors}
            placeholders={{ lat: "25.2697", lng: "55.2962" }}
            mapCenter={mapCenter}
            showMap={open}
            onPick={(point) => {
              const options = { shouldValidate: true, shouldDirty: true };
              setValue("lat", point.lat, options);
              setValue("lng", point.lng, options);
            }}
          />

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
