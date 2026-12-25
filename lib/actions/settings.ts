"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { ApiResponse } from "@/types/shared";

// Saves one country's settings. `values` holds only the changed keys,
// e.g. { offer_validity_hours: 24 }; the API leaves the others as they are
export async function updateSettings(
  country: string,
  // null removes the country's own value: back to every country's
  values: Record<string, number | boolean | null>,
): Promise<ActionResult<{ message?: string }>> {
  return runAction(async () => {
    const response = await api.put<ApiResponse<unknown>>(
      "/api/v1/admin/settings",
      { country, values },
    );

    updateTag("settings");

    return { message: response.message ?? undefined };
  });
}
