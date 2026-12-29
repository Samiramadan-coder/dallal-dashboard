"use client";

import { useId } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";

import { usePathname, useRouter } from "@/i18n/navigation";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";

// The country whose settings the page shows. It lives in the URL
// (?country=AE), so the server page fetches that country's values
export default function CountrySelect({
  countries,
  country,
  all,
}: {
  countries: Pick<Country, "id" | "code" | "name">[];
  country: string;
  // An option before the countries, e.g. the values for every country
  all?: { value: string; label: string };
}) {
  const id = useId();
  const t = useTranslations("Settings.countrySelect");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const onChange = (code: string) => {
    const query = Object.fromEntries(searchParams.entries());
    router.replace({ pathname, query: { ...query, country: code } });
  };

  return (
    <div className="flex items-center gap-2">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {t("label")}
      </Label>
      <Select value={country} onValueChange={onChange}>
        <SelectTrigger id={id} className="h-9 w-56 bg-card">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {all && <SelectItem value={all.value}>{all.label}</SelectItem>}
          {countries.map((c) => (
            <SelectItem key={c.id} value={c.code}>
              {c.name[locale]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
