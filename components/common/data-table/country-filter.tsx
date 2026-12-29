"use client";

import { useLocale, useTranslations } from "next-intl";

import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import CountryFlag from "@/components/reusable/country-flag";
import FilterSelect from "./filter-select";

// The country filter of a table's toolbar. `value` is the country's id.
// One country needs no filter, so it hides
export default function CountryFilter({
  countries,
  value,
  onChange,
}: {
  // The admin's countries
  countries: Country[];
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Common.filters");

  if (countries.length <= 1) return null;

  return (
    <FilterSelect
      label={t("country")}
      allLabel={t("allCountries")}
      value={value === null ? null : String(value)}
      options={countries.map((item) => ({
        value: String(item.id),
        label: item.name[locale],
        icon: <CountryFlag src={item.flag} />,
      }))}
      onChange={(next) => onChange(next === null ? null : Number(next))}
    />
  );
}
