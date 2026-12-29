import type { Money } from "./subscriptions";

// GET /api/v1/admin/settings?country=AE. Labels and unit labels come
// translated from the API (Accept-Language)
export type PlatformSetting = {
  key: string;
  label: string;
  type: "integer" | "boolean";
  // "hours" | "days" | "count" | "percent"; null for booleans
  unit: string | null;
  unit_label: string | null;
  min: number | null;
  max: number | null;
  default: number | boolean;
  // What every country gets unless it overrides it
  global_value: number | boolean;
  // What this country gets
  value: number | boolean;
  // "default" when nothing overrides the built-in value
  source: string;
};

export type SettingsGroup = {
  // "durations" | "review"
  key: string;
  label: string;
  settings: PlatformSetting[];
};

export type PlatformSettings = {
  // null when fetched without a country (the global values)
  country: string | null;
  groups: SettingsGroup[];
};

// "warning" | "suspension" | "ban"; a string so a new one still renders
type Sanction = {
  sanction: string;
  // Translated, with its length: "30-day suspension"
  sanction_label: string;
};

// GET /api/v1/admin/settings/platform-rules: rules fixed by the backend, for
// the Penalties and Safety & compliance tabs. Labels, names and tips come in
// the request's language
export type PlatformRules = {
  editable: boolean;
  penalties: {
    // By how many confirmed reports the account has
    ladder: (Sanction & {
      confirmed_reports: number;
      // Of a suspension; null for a warning
      days: number | null;
    })[];
    // Violations that ban the account at the first confirmed report
    ban_at_once: Sanction & { violations: { key: string; label: string }[] };
  };
  safety: {
    // The price from which the merchant sees the goAML notice in the chat.
    // A country that isn't listed has no notice
    aml_thresholds: {
      country: { code: string; name: string };
      amount: Money;
    }[];
    safety_tips: { listing: string[]; chat: string[] };
    // Phrases that show the receiver a warning. The message is still sent
    scam_phrases: string[];
  };
};
