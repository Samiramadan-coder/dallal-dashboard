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
