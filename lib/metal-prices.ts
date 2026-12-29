import "server-only";

import type {
  GradePrice,
  HeldPriceRow,
  ManualPriceLog,
  Metal,
  MetalPrice,
  MetalPricesResponse,
  MetalSource,
  MetalSourceRow,
  MetalSourcesResponse,
  PriceLogView,
  PriceHistory,
  PriceHistoryResponse,
  SourceTest,
  SourceTestResponse,
} from "@/types/metal-prices";

import { cache } from "react";
import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import { getAuditLogs } from "@/lib/audit-log";
import { PRICE_LOG_SUBJECTS } from "@/types/metal-prices";
import {
  PRICE_UNITS,
  compareGrades,
  gradeKey,
  parseGradeKey,
  type PriceUnit,
} from "@/constants/metal-prices";

// Feed settings and one source per priced country. Cached per request:
// the layout and every page of the section read it
export const getMetalSources = cache(async () => {
  const response = await api.get<MetalSourcesResponse>(
    "/api/v1/admin/metal-sources",
    { next: { tags: ["metal-sources"] } },
  );
  return response.data;
});

// Every source with its country's flag and whether the feed is late, for
// the margins table
export async function getSourceRows(): Promise<MetalSourceRow[]> {
  const [{ sources, refresh_minutes }, countries] = await Promise.all([
    getMetalSources(),
    getCountriesById(),
  ]);

  return sources.map((source) => ({
    ...source,
    flag: countries.get(source.country.id)?.flag ?? null,
    delayed: isSourceDelayed(source, refresh_minutes),
  }));
}

// The keys of every grade any source has a margin for ("gold_24", …),
// purest first within each metal
export function marginGrades(sources: MetalSource[]): string[] {
  const keys = new Set(
    sources.flatMap((source) => Object.keys(source.margins)),
  );

  return [...keys].sort((a, b) =>
    compareGrades(parseGradeKey(a), parseGradeKey(b)),
  );
}

// Every country by id: the flag and both names that price and source rows
// lack
async function getCountriesById() {
  const countries = await getAllCountries();
  return new Map(countries.map((country) => [country.id, country]));
}

const numberOrNull = (value: unknown) =>
  typeof value === "number"
    ? value
    : typeof value === "string" && value.trim() !== "" && !isNaN(+value)
      ? Number(value)
      : null;

// One page of the price history, newest first, from the audit log.
// `pagination` comes from paginationQuery
export async function getPriceLogs(
  view: PriceLogView,
  pagination: QueryParams,
) {
  return getAuditLogs({
    subject_type: PRICE_LOG_SUBJECTS[view],
    ...pagination,
  });
}

// Manual prices with their snapshot fields pulled out
export function toManualPriceLogs(
  logs: Awaited<ReturnType<typeof getPriceLogs>>["logs"],
): ManualPriceLog[] {
  return logs.map((log) => ({
    ...log,
    previousPrice: numberOrNull(log.before?.price_per_gram),
    price: numberOrNull(log.after?.price_per_gram),
    expiresAt:
      typeof log.after?.expires_at === "string" ? log.after.expires_at : null,
  }));
}

// Feed moves above the guard percent, waiting for an admin to confirm or
// reject them. Only a few at a time, so one page of 100 holds them all.
// Cached per request: the layout counts them for the tab badge
const fetchHeldPrices = cache(async (): Promise<MetalPrice[]> => {
  const response = await api.get<MetalPricesResponse>("/api/v1/admin/prices", {
    query: { status: "pending_confirmation", per_page: 100 },
    next: { tags: ["metal-prices"] },
  });
  return response.data.data;
});

export async function getHeldCount(): Promise<number> {
  return (await fetchHeldPrices()).length;
}

export async function getHeldPrices(): Promise<HeldPriceRow[]> {
  const [prices, countries] = await Promise.all([
    fetchHeldPrices(),
    getCountriesById(),
  ]);

  return prices.map((price) => ({
    ...price,
    country: countries.get(price.country.id) ?? null,
  }));
}

// The live price of every grade in one country, per gram, with the margin
// from its source.
// /prices keeps every past price too, newest first, so the first row seen
// for a grade is the live one. 100 rows covers the 8 grades many times over
export async function getCountryPrices(
  source: MetalSource,
): Promise<GradePrice[]> {
  const response = await api.get<MetalPricesResponse>("/api/v1/admin/prices", {
    query: {
      country_id: source.country.id,
      status: "published",
      per_page: 100,
    },
    next: { tags: ["metal-prices"] },
  });

  const latest = new Map<string, MetalPrice>();
  for (const price of response.data.data) {
    const key = gradeKey(price.metal, price.karat);
    if (!latest.has(key)) latest.set(key, price);
  }

  return [...latest.entries()]
    .map(([key, price]) => {
      const margin = source.margins[key] ?? 0;
      const siteAmount = price.price_per_gram.amount;

      return {
        metal: price.metal,
        karat: price.karat,
        label: price.label,
        currency: price.price_per_gram.currency,
        // The margin is an amount per gram: site = base + margin
        baseAmount: siteAmount - margin,
        margin,
        siteAmount,
        pricedAt: price.priced_at,
        source: price.source,
      };
    })
    .sort(compareGrades);
}

// The same prices in another weight unit
export function toUnit(prices: GradePrice[], unit: PriceUnit): GradePrice[] {
  const grams = PRICE_UNITS[unit];

  return prices.map((price) => ({
    ...price,
    baseAmount: price.baseAmount * grams,
    margin: price.margin * grams,
    siteAmount: price.siteAmount * grams,
  }));
}

// True when the feed hasn't answered within one refresh interval. The site
// then tells visitors that prices may be delayed. Kept out of components:
// Date.now() during render breaks React's purity rule
export function isSourceDelayed(
  source: MetalSource,
  refreshMinutes: number,
): boolean {
  if (!source.last_fetched_at) return true;
  const age = Date.now() - new Date(source.last_fetched_at).getTime();
  return age > refreshMinutes * 60_000;
}

// One grade's daily prices over the last month, per gram, for the chart
export async function getPriceHistory(
  countryCode: string,
  metal: Metal,
  karat: string,
): Promise<PriceHistory> {
  const response = await api.get<PriceHistoryResponse>(
    "/api/v1/prices/history",
    {
      query: { country: countryCode, metal, karat, range: "1m" },
      next: { tags: ["metal-prices"] },
    },
  );
  return response.data;
}

// The same history in another weight unit
export function historyToUnit(
  history: PriceHistory,
  unit: PriceUnit,
): PriceHistory {
  const grams = PRICE_UNITS[unit];
  const scale = (money: PriceHistory["high"]) =>
    money && { ...money, amount: money.amount * grams };

  return {
    ...history,
    high: scale(history.high),
    low: scale(history.low),
    points: history.points.map((point) => ({
      ...point,
      price: point.price * grams,
    })),
  };
}

// A price as Money, or a bare number
const amountOrNull = (value: unknown) =>
  numberOrNull(
    value && typeof value === "object" && "amount" in value
      ? value.amount
      : value,
  );

// Reads a test reading (DH-128). Numbers may come as strings, like
// elsewhere in the API
export function toSourceTest(
  data: NonNullable<SourceTestResponse["data"]> | null,
): SourceTest {
  return {
    responseMs: numberOrNull(data?.response_ms),
    error: typeof data?.error === "string" && data.error ? data.error : null,
    grades: (data?.prices ?? []).map((grade) => {
      const finalPrice = amountOrNull(grade.final_price);
      const currentPrice = amountOrNull(grade.current_price);
      return {
        key: gradeKey(grade.metal, grade.karat),
        metal: grade.metal,
        karat: String(grade.karat),
        label: grade.label ?? null,
        sourcePrice: amountOrNull(grade.source_price),
        margin: numberOrNull(grade.margin),
        finalPrice,
        currentPrice,
        // Worked out here if the API leaves it out
        difference:
          numberOrNull(grade.difference) ??
          (finalPrice !== null && currentPrice !== null
            ? finalPrice - currentPrice
            : null),
        differencePercent: numberOrNull(grade.difference_percent),
        valid: grade.valid !== false,
      };
    }),
  };
}
