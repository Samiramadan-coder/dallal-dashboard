import z from "zod";
import { T } from "./shared";

export const countrySchema = (t: T) =>
  z.object({
    name: z.object({
      en: z
        .string()
        .min(1, t("Fields.Name.required"))
        .min(3, t("Fields.Name.minLength")),
      ar: z
        .string()
        .min(1, t("Fields.Name.required"))
        .min(3, t("Fields.Name.minLength")),
    }),
    code: z
      .string()
      .min(1, t("Fields.Code.required"))
      .min(2, t("Fields.Code.minLength")),

    flag: z.union([
      z.string().min(1, t("Fields.Flag.required")),
      z
        .instanceof(Blob)
        .refine((file) => file.size > 0, t("Fields.Flag.required"))
        .refine((file) => file.size <= 1024 * 1024, t("Fields.Flag.fileSize")),
    ]),

    is_active: z.boolean(),
  });

export type CountryFormValues = z.infer<ReturnType<typeof countrySchema>>;

// Only "live" and "coming_soon" seen from the API so far; "disabled" is
// the task's third status
export const COUNTRY_STATUSES = ["live", "coming_soon", "disabled"] as const;
export type CountryStatus = (typeof COUNTRY_STATUSES)[number];

export function isCountryStatus(value: unknown): value is CountryStatus {
  return (COUNTRY_STATUSES as readonly unknown[]).includes(value);
}

// The settings form: the country form with a status in place of is_active
export const countrySettingsSchema = (t: T) =>
  countrySchema(t)
    .omit({ is_active: true })
    .extend({
      status: z.enum(COUNTRY_STATUSES, { error: t("Fields.Status.required") }),
      // A percent, e.g. 5. An empty input comes through as NaN
      vat_rate: z
        .number({ error: t("Fields.Vat.required") })
        .min(0, t("Fields.Vat.invalid"))
        .max(100, t("Fields.Vat.invalid")),
      // ISO 4217, e.g. "AED"
      currency: z
        .string()
        .trim()
        .min(1, t("Fields.Currency.required"))
        .regex(/^[A-Za-z]{3}$/, t("Fields.Currency.invalid")),
      // Prices round to the nearest step, e.g. 5 AED or 1 KWD
      rounding_step: z
        .number({ error: t("Fields.Rounding.required") })
        .positive(t("Fields.Rounding.invalid")),
      // An id from GET /metal-sources; optional for a new country
      gold_price_source_id: z.number().int().nullish(),
      sort: z
        .number({ error: t("Fields.Sort.required") })
        .int(t("Fields.Sort.invalid"))
        .min(0, t("Fields.Sort.invalid")),
    });

export type CountrySettingsFormValues = z.infer<
  ReturnType<typeof countrySettingsSchema>
>;

export type Country = {
  code: string;
  dial_code: string;
  flag: string;
  id: number;
  is_active: boolean;
  // "live" | "coming_soon" | …
  status?: string;
  // ISO 4217, e.g. "AED"
  currency?: string;
  cities_count?: number;
  // VAT percent, e.g. 5
  vat_rate?: number | string | null;
  rounding_step?: number | null;
  // Order in lists
  sort?: number;
  gold_price_source_id?: number | null;
  terms_page_id?: number | null;
  // People waiting for a "Coming soon" country
  waitlist_count?: number | null;
  name: {
    en: string;
    ar: string;
  };
};

// Valid empty number inputs come through as NaN, which z.number() rejects
export const citySchema = (t: T) =>
  z.object({
    name: z.object({
      en: z.string().trim().min(1, t("Cities.Fields.Name.required")),
      ar: z.string().trim().min(1, t("Cities.Fields.Name.required")),
    }),
    lat: z
      .number({ error: t("Cities.Fields.Lat.required") })
      .min(-90, t("Cities.Fields.Lat.invalid"))
      .max(90, t("Cities.Fields.Lat.invalid")),
    lng: z
      .number({ error: t("Cities.Fields.Lng.required") })
      .min(-180, t("Cities.Fields.Lng.invalid"))
      .max(180, t("Cities.Fields.Lng.invalid")),
    is_active: z.boolean(),
  });

export type CityFormValues = z.infer<ReturnType<typeof citySchema>>;

export type City = {
  id: number;
  country_id: number;
  name: {
    en: string;
    ar: string;
  };
  lat: number;
  lng: number;
  is_active: boolean;
  sort: number;
};

// One person on a country's waitlist (GET /countries/{id}/waitlist)
export type WaitlistEntry = {
  id: number;
  // "user" | "merchant"
  type: string;
  // `type` in the request's language
  type_label?: string | null;
  name?: string | null;
  // Merchants only
  shop_name?: string | null;
  city?: string | null;
  phone?: string | null;
  email?: string | null;
  locale?: string | null;
  // When they were told the country launched
  notified_at?: string | null;
  created_at: string;
};

// One way to prove identity in a country (GET /countries/{id}/id-types)
export type IdType = {
  // e.g. "emirates_id"
  key: string;
  // `names` in the request's language
  name: string;
  names: { en: string; ar: string };
  // The platform supports it in this country; only these can be enabled
  available: boolean;
  // Offered to users
  enabled: boolean;
};

// What a country needs before it goes Live, in the order the activate
// dialog lists them
export const READINESS_ITEMS = [
  "goldPrices",
  "cities",
  "idTypes",
  "terms",
] as const;
export type ReadinessItemKey = (typeof READINESS_ITEMS)[number];

// One line of the activate checklist (built by getCountryReadiness).
// "unknown" when the dashboard couldn't check it (an API error or a
// missing permission); the backend still has the last word on activating
export type ReadinessItem = {
  key: ReadinessItemKey;
  state: "ready" | "missing" | "unknown";
  // Why it's missing, when there's more than one way: "noPrices" for a
  // gold price source whose feed never answered
  reason?: "noPrices";
  // Active cities or enabled ID types
  count?: number;
  // The gold price source's name, when the admin can read the sources
  source?: string;
};

// A gold price source to pick for a country (from GET /metal-sources)
export type PriceSourceOption = {
  id: number;
  // reference_name, or type_label when there's none
  name: string;
  // The country the source was set up for
  country: string;
};

// The types the API accepts so far (found by trying values; there's no
// list endpoint). An unknown type from the API still shows, as its label
export const MEETING_PLACE_TYPES = [
  "gold_souk",
  "mall",
  "bank_branch",
] as const;
export type MeetingPlaceType = (typeof MEETING_PLACE_TYPES)[number];

export function isMeetingPlaceType(value: unknown): value is MeetingPlaceType {
  return (MEETING_PLACE_TYPES as readonly unknown[]).includes(value);
}

// The API checks `type` against its own list, so any non-empty string
// passes here; a wrong one comes back as a field error
export const meetingPlaceSchema = (t: T) =>
  z.object({
    type: z.string().min(1, t("MeetingPlaces.Fields.Type.required")),
    name: z.object({
      en: z.string().trim().min(1, t("MeetingPlaces.Fields.Name.required")),
      ar: z.string().trim().min(1, t("MeetingPlaces.Fields.Name.required")),
    }),
    lat: z
      .number({ error: t("Cities.Fields.Lat.required") })
      .min(-90, t("Cities.Fields.Lat.invalid"))
      .max(90, t("Cities.Fields.Lat.invalid")),
    lng: z
      .number({ error: t("Cities.Fields.Lng.required") })
      .min(-180, t("Cities.Fields.Lng.invalid"))
      .max(180, t("Cities.Fields.Lng.invalid")),
    is_active: z.boolean(),
  });

export type MeetingPlaceFormValues = z.infer<
  ReturnType<typeof meetingPlaceSchema>
>;

// A place in a city where buyers and sellers meet
// (GET /cities/{id}/meeting-places). No list from the API had any places
// yet, so the optional fields are guesses
export type MeetingPlace = {
  id: number;
  city_id?: number;
  // e.g. "gold_souk"
  type: string;
  // `type` in the request's language
  type_label?: string | null;
  name: {
    en: string;
    ar: string;
  };
  // The API doesn't require a location; may come as decimal strings
  lat: number | string | null;
  lng: number | string | null;
  is_active: boolean;
};
