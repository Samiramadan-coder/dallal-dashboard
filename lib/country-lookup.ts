import type { Country } from "@/types/countries";

export type CountryLookup = (code: string | null | undefined) => Country | null;

// Finds a country by the code the API puts on a row, in any case, for its
// flag and name
export function countryLookup(countries: Country[]): CountryLookup {
  const byCode = new Map(
    countries.map((country) => [country.code.toUpperCase(), country]),
  );
  return (code) => (code ? (byCode.get(code.toUpperCase()) ?? null) : null);
}
