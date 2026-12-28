"use client";

import type { FieldError, UseFormRegisterReturn } from "react-hook-form";
import { useTranslations } from "next-intl";

import { Input } from "@/components/ui/input";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";
import LocationPicker, {
  type LocationValue,
} from "@/components/form/location-picker";

const AXES = [
  { axis: "lat", text: "Lat" },
  { axis: "lng", text: "Lng" },
] as const;

type Axis = (typeof AXES)[number]["axis"];

// Six decimals is ~10 cm; map clicks give far more digits than that
function round(value: number) {
  return Math.round(value * 1e6) / 1e6;
}

// A point typed as latitude and longitude, or picked on the map
export default function LocationFields({
  id,
  fields,
  values: { lat, lng },
  errors,
  placeholders,
  mapCenter,
  showMap,
  onPick,
}: {
  // Prefixes the two inputs' ids: "city" → "city-lat"
  id: string;
  // register("lat", { valueAsNumber: true }), and the same for lng
  fields: Record<Axis, UseFormRegisterReturn>;
  // NaN while empty
  values: Record<Axis, number>;
  errors: Partial<Record<Axis, FieldError>>;
  placeholders: Record<Axis, string>;
  // Where the map opens before a point is picked
  mapCenter: LocationValue;
  // Only while the dialog is open
  showMap: boolean;
  onPick: (point: Record<Axis, number>) => void;
}) {
  const t = useTranslations("Countries.Cities");
  const hasPoint =
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180;

  return (
    <div className="space-y-2">
      <div className="grid gap-5 sm:grid-cols-2">
        {AXES.map(({ axis, text }) => (
          <LabeledField
            key={axis}
            required
            id={`${id}-${axis}`}
            label={t(`Fields.${text}.label`)}
            error={errors[axis]}
          >
            <Input
              {...fields[axis]}
              {...fieldA11yProps(`${id}-${axis}`, errors[axis])}
              type="number"
              step="any"
              dir="ltr"
              placeholder={placeholders[axis]}
              className="h-10 bg-background tabular-nums"
            />
          </LabeledField>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">{t("mapHint")}</p>

      {showMap && (
        <div className="overflow-hidden rounded-md border border-border">
          <LocationPicker
            value={hasPoint ? { latitude: lat, longitude: lng } : mapCenter}
            onChange={({ latitude, longitude }) =>
              onPick({ lat: round(latitude), lng: round(longitude) })
            }
          />
        </div>
      )}
    </div>
  );
}
