import z from "zod";
import type { Country } from "./countries";
import type { AuditLogRow } from "./audit-log";
import type { ApiResponse, Pagination, T } from "./shared";
import type { Money } from "./subscriptions";

export type Metal = "gold" | "silver" | "platinum";

// GET /prices ?status=. "pending_confirmation": a feed move above the guard
// percent, held until an admin confirms or rejects it
export type PriceStatus =
  "published" | "pending_confirmation" | "rejected" | "superseded";

// One price per gram for a market, as returned by GET /api/v1/admin/prices.
// The endpoint keeps every price ever fetched, newest first
export type MetalPrice = {
  id: number;
  country: { id: number; code: string };
  metal: Metal;
  // The grade: karat for gold ("24", "21", …), fineness for silver and
  // platinum ("999", "925")
  karat: string;
  // Localized by Accept-Language, e.g. "Gold 21K"
  label: string;
  // The price the site shows, margin included
  price_per_gram: {
    amount: number;
    currency: string;
    // Formatted by the API in its own locale style, e.g. "16.444 ر.ع"
    formatted: string;
  };
  // Move from the price it replaced, in percent; null for the first one
  change_pct: number | null;
  // World price in USD per troy ounce the row was computed from; null for
  // a manual price
  spot_usd_oz: number | null;
  // "provider" for the feed, "manual" for an admin override
  source: string;
  status: PriceStatus;
  status_label: string;
  // ISO 8601
  priced_at: string;
  // Who approved or rejected the price, and when; a manual price is
  // "reviewed" by the admin who set it
  reviewed_by: { id: number; name: string } | null;
  reviewed_at: string | null;
};

export type MetalPricesResponse = ApiResponse<{
  data: MetalPrice[];
  meta: Pagination;
}>;

// A held price with its market resolved from the countries list, which
// carries the flag and both names the price row lacks
export type HeldPriceRow = Omit<MetalPrice, "country"> & {
  country: Country | null;
};

// One country's price source, from GET /api/v1/admin/metal-sources
export type MetalSource = {
  id: number;
  // `name` is localized by Accept-Language
  country: { id: number; code: string; name: string; currency: string };
  // "global": world price + country margin
  type: string;
  type_label: string;
  reference_name: string | null;
  // Keyed "<metal>_<karat>", e.g. "gold_24". An amount per gram in the
  // country currency, added to the feed price (the backend contract)
  margins: Record<string, number>;
  // ISO 8601; null if the feed never answered
  last_fetched_at: string | null;
  last_error: string | null;
  // Manual prices in force
  overrides: MetalOverride[];
};

// A manual price (POST /admin/prices/override), in force until it expires
// or is lifted
export type MetalOverride = {
  id: number;
  country: { id: number; code: string };
  metal: Metal;
  karat: string;
  label: string;
  price_per_gram: Money;
  previous_price: Money | null;
  reason: string;
  admin: { id: number; name: string } | null;
  expires_at: string | null;
  lifted_at: string | null;
  created_at: string;
};

// A source ready for the margins table: the flag and both names come from
// the countries list; `delayed` is worked out on the server
export type MetalSourceRow = MetalSource & {
  flag: string | null;
  delayed: boolean;
};

export type MetalSourcesResponse = ApiResponse<{
  // One flag for every market, not per country
  market_open: boolean;
  // How often the feed is polled
  refresh_minutes: number;
  // A feed move above this percent is held for review
  guard_percent: number;
  sources: MetalSource[];
}>;

// One grade's live price, split into feed price and margin. Built by
// getCountryPrices; amounts are per gram until the page scales them
export type GradePrice = {
  metal: Metal;
  karat: string;
  label: string;
  currency: string;
  // Feed price before the margin; worked back from the site price, since
  // the API only returns the final one
  baseAmount: number;
  // Amount added to the feed price, in the same unit as the prices
  margin: number;
  // What the site shows
  siteAmount: number;
  // When the live price was set (ISO 8601) and by what: "provider" for
  // the feed, "manual" for an override
  pricedAt: string;
  source: string;
};

// "Set manual price" form: replaces the feed price of one grade until it
// expires. Valid empty number inputs come through as NaN
export const manualPriceSchema = (t: T) =>
  z.object({
    karat: z.string().min(1, t("fields.grade.required")),
    price_per_gram: z
      .number({ error: t("fields.price.required") })
      .positive(t("fields.price.positive")),
    reason: z
      .string()
      .trim()
      .min(1, t("fields.reason.required"))
      .max(500, t("fields.reason.maxLength")),
    // datetime-local value ("2026-11-25T22:00"); empty for no expiry
    expires_at: z.string(),
  });

export type ManualPriceFormValues = z.infer<
  ReturnType<typeof manualPriceSchema>
>;

// POST /api/v1/admin/prices/override
export type ManualPricePayload = {
  country_id: number;
  metal: Metal;
  karat: string;
  price_per_gram: number;
  reason: string;
  // ISO 8601; left out for no expiry
  expires_at?: string;
};

// One grade's price over time, from GET /api/v1/prices/history. Amounts are
// per gram; the API sends one point per day (the day's last price)
export type PriceHistory = {
  country: string;
  currency: string;
  metal: Metal;
  karat: string;
  // Localized by Accept-Language, e.g. "Gold 21K"
  label: string;
  // Move from the first point to the last, in percent; null without points
  change_pct: number | null;
  // Both null without points
  high: { amount: number; currency: string } | null;
  low: { amount: number; currency: string } | null;
  // Oldest first; `at` is ISO 8601
  points: { at: string; price: number }[];
};

export type PriceHistoryResponse = ApiResponse<PriceHistory>;

// The two lists of the "History and log" tab, both read from the audit
// log: manual prices (subject metal_price_override, its id is the
// override's) and held-price decisions (subject metal_price)
export const PRICE_LOG_VIEWS = ["overrides", "reviews"] as const;
export type PriceLogView = (typeof PRICE_LOG_VIEWS)[number];

export const PRICE_LOG_SUBJECTS: Record<PriceLogView, string> = {
  overrides: "metal_price_override",
  reviews: "metal_price",
};

// A manual price as the audit log records it. The entry has no metal or
// grade: the API leaves them out of the snapshot
export type ManualPriceLog = AuditLogRow & {
  // Price per gram before and after, in the country's currency
  previousPrice: number | null;
  price: number | null;
  // ISO 8601; null: stays until replaced
  expiresAt: string | null;
};

// PUT /metal-sources accepts these two (found by trying values; there's no
// list endpoint). "global": world price + country margin; "local_reference":
// follows a local market, named in reference_name
export const SOURCE_TYPES = ["global", "local_reference"] as const;
export type SourceType = (typeof SOURCE_TYPES)[number];

// "Edit source" form: the source type, the market a local reference
// follows, the margin on each grade (per gram, in the country currency),
// and why (for the audit log). Valid empty number inputs come through as NaN
export const metalSourceSchema = (t: T) =>
  z
    .object({
      type: z.enum(SOURCE_TYPES, { error: t("fields.type.required") }),
      // Only sent for local_reference; the API caps it at 120
      reference_name: z
        .string()
        .trim()
        .max(120, t("fields.reference.maxLength")),
      margins: z.record(
        z.string(),
        // Negative when the local market sells below the world price. The
        // API rejects one that takes the price to 0 or below, keyed
        // "margins.<grade>", and the form shows its message on the field
        z.number({ error: t("fields.margin.required") }),
      ),
      reason: z
        .string()
        .trim()
        .min(1, t("fields.reason.required"))
        .max(500, t("fields.reason.maxLength")),
    })
    .refine(
      (values) =>
        values.type !== "local_reference" || values.reference_name !== "",
      {
        path: ["reference_name"],
        message: t("fields.reference.required"),
      },
    );

export type MetalSourceFormValues = z.infer<
  ReturnType<typeof metalSourceSchema>
>;

// PUT /api/v1/admin/metal-sources: one country's source, matched by
// country_id. Margins are keyed "<metal>_<karat>", per gram in
// the country currency
export type MetalSourcePayload = {
  country_id: number;
  type: SourceType;
  // Required for local_reference
  reference_name?: string;
  margins: Record<string, number>;
  // Saved to the audit log
  reason: string;
};

// POST /api/v1/admin/metal-sources/{country}/test (DH-128, not live yet):
// one reading from the country's source, nothing saved or published.
// Field names follow the ticket; the API isn't built, so they are a guess.
// lib/metal-prices toSourceTest reads the response, the one place to fix
export type SourceTestResponse = ApiResponse<{
  // false when the provider failed; `error` says why
  ok?: boolean;
  // How long the source took to answer
  response_ms?: number | null;
  // In the request language; set when the source failed
  error?: string | null;
  priced_at?: string | null;
  // One per grade
  prices?: {
    metal: Metal;
    karat: string;
    label?: string;
    // The world price in the country currency, before the margin
    source_price?: Money | number | null;
    // Amount per gram added on top, in the country currency
    margin?: number | null;
    // source_price + margin: what the site would show
    final_price?: Money | number | null;
    // false when the margin brings the price to zero or less
    valid?: boolean;
    // What the site shows now
    current_price?: Money | number | null;
    // final_price - current_price
    difference?: number | null;
    difference_percent?: number | null;
  }[];
} | null>;

// A test reading ready for the dialog
export type SourceTest = {
  responseMs: number | null;
  error: string | null;
  grades: {
    key: string;
    metal: Metal;
    karat: string;
    label: string | null;
    sourcePrice: number | null;
    margin: number | null;
    finalPrice: number | null;
    currentPrice: number | null;
    difference: number | null;
    differencePercent: number | null;
    valid: boolean;
  }[];
};
