"use server";

import { runWrite, type WriteResult } from "@/lib/api/action";
import { api } from "@/lib/api/client";

// Saves one country's settings. `values` holds only the changed keys,
// e.g. { offer_validity_hours: 24 }; the API leaves the others as they are
export async function updateSettings(
  country: string,
  // null removes the country's own value: back to every country's
  values: Record<string, number | boolean | null>,
): Promise<WriteResult> {
  return runWrite(["settings"], () =>
    api.put("/api/v1/admin/settings", { country, values }),
  );
}
