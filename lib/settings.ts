import "server-only";

import { cache } from "react";
import { api } from "@/lib/api/client";
import type { PlatformRules, PlatformSettings } from "@/types/settings";
import type { ApiResponse } from "@/types/shared";

// Every settings group with one country's values (`country` is its code,
// e.g. "AE"). updateSettings in lib/actions/settings.ts refreshes the tag
export async function getSettings(country: string) {
  const response = await api.get<ApiResponse<PlatformSettings>>(
    "/api/v1/admin/settings",
    { query: { country }, next: { tags: ["settings"] } },
  );

  return response.data;
}

// The rules the backend fixes for every country: penalties and safety.
// Needs settings.view
export const getPlatformRules = cache(async () => {
  const response = await api.get<ApiResponse<PlatformRules>>(
    "/api/v1/admin/settings/platform-rules",
    { next: { tags: ["settings"] } },
  );

  return response.data;
});
