"use client";

import Image from "next/image";
import { useLocale } from "next-intl";

import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Radix Select can't hold an empty value; this one stands for "no filter"
const ALL = "all";

// The country filter of a table's toolbar. `value` is the country's id.
// One country needs no filter, so it hides
export default function CountryFilter({
  countries,
  value,
  onChange,
  label,
  allLabel,
}: {
  // The admin's countries
  countries: Country[];
  value: number | null;
  onChange: (value: number | null) => void;
  label: string;
  allLabel: string;
}) {
  const locale = useLocale() as Locale;

  if (countries.length <= 1) return null;

  // SelectValue's children, so the server HTML already shows the choice and
  // a country from a link that isn't in the list still reads
  const selected = countries.find((item) => item.id === value);
  const name =
    value === null ? allLabel : (selected?.name[locale] ?? String(value));

  return (
    <Select
      value={value === null ? ALL : String(value)}
      onValueChange={(next) => onChange(next === ALL ? null : Number(next))}
    >
      <SelectTrigger aria-label={label} className="h-8 w-40 bg-card text-xs">
        <SelectValue>{name}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{allLabel}</SelectItem>
        {countries.map((item) => (
          <SelectItem key={item.id} value={String(item.id)}>
            <span className="flex items-center gap-1.5">
              <Image
                src={item.flag}
                alt=""
                width={20}
                height={14}
                className="h-3.5 w-5 rounded-xs object-cover"
              />
              {item.name[locale]}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
