"use client";

import { useLocale } from "next-intl";

import type { Translated } from "@/types/categories";
import type { Locale } from "@/types/shared";
import CountryFlag from "./country-flag";

// A country's flag and name. `code` shows the short form with the name on
// hover, for narrow columns
export default function CountryLabel({
  country,
  code = false,
}: {
  country: { flag: string; code: string; name: Translated };
  code?: boolean;
}) {
  const locale = useLocale() as Locale;

  return (
    <span
      title={code ? country.name[locale] : undefined}
      className="flex items-center gap-1.5"
    >
      <CountryFlag src={country.flag} />
      {code ? country.code : country.name[locale]}
    </span>
  );
}
