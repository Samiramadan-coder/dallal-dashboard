"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch, type SubmitHandler } from "react-hook-form";
import { useDialogOpen } from "@/components/reusable/use-dialog-open";
import BilingualInputs from "@/components/form/bilingual-inputs";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import Header from "@/components/form/header";
import Footer from "@/components/form/footer";
import Switch from "@/components/form/switch";
import AddButton from "@/components/form/add-button";
import type { LocationValue } from "@/components/form/location-picker";
import { createCity, updateCity } from "@/lib/actions/cities";
import { City, CityFormValues, citySchema } from "@/types/countries";
import { setServerErrors } from "@/components/form/server-errors";
import { useResultToast } from "@/components/reusable/use-result-toast";
import LocationFields from "./location-fields";

const EMPTY = {
  name: { en: "", ar: "" },
  lat: NaN,
  lng: NaN,
  is_active: true,
} satisfies CityFormValues;

function toFormValues(city?: City): CityFormValues {
  if (!city) return EMPTY;
  return {
    name: { en: city.name.en, ar: city.name.ar },
    // Number(): the API may send decimals as strings
    lat: Number(city.lat),
    lng: Number(city.lng),
    is_active: city.is_active,
  };
}

type CreateEditCityProps = {
  countryId: number;
  // Edit mode when given
  city?: City;
  // Defaults to the "Add city" button; null for a dialog opened only
  // through `open` (e.g. from the cities table's row menu)
  trigger?: React.ReactNode | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  // Where the map opens before a point is picked, e.g. an existing city
  mapCenter: LocationValue;
};

export default function CreateEditCity({
  countryId,
  city,
  trigger,
  mapCenter,
  open: controlledOpen,
  onOpenChange,
}: CreateEditCityProps) {
  const t = useTranslations("Countries.Cities");
  const tCountries = useTranslations("Countries");
  const tCommon = useTranslations("Common");
  const showResult = useResultToast();
  const form = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useDialogOpen(controlledOpen, onOpenChange);
  const isEdit = Boolean(city);

  const {
    control,
    register,
    reset,
    setError,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CityFormValues>({
    resolver: zodResolver(citySchema((key) => tCountries(key as never))),
    defaultValues: toFormValues(city),
  });

  const [lat, lng] = useWatch({ control, name: ["lat", "lng"] });

  const onSubmit: SubmitHandler<CityFormValues> = async (values) => {
    const result = city
      ? await updateCity(city.id, values)
      : await createCity(countryId, values);

    if (!result.ok) setServerErrors(setError, result);
    const success = tCommon(
      isEdit ? "UpdatedSuccessfully" : "CreatedSuccessfully",
    );
    if (!showResult(result, success)) return;

    // The action's updateTag re-renders the cities page with the saved city
    setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        // Every open starts from the saved city (or empty when adding), so
        // an abandoned draft doesn't come back
        if (value) reset(toFormValues(city));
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
          <BilingualInputs
            id="city-name"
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
            id="city"
            fields={{
              lat: register("lat", { valueAsNumber: true }),
              lng: register("lng", { valueAsNumber: true }),
            }}
            values={{ lat, lng }}
            errors={errors}
            placeholders={{ lat: "25.3392", lng: "56.35" }}
            mapCenter={mapCenter}
            showMap={open}
            onPick={(point) => {
              const options = { shouldValidate: true, shouldDirty: true };
              setValue("lat", point.lat, options);
              setValue("lng", point.lng, options);
            }}
          />

          <Switch<CityFormValues>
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
