"use server";

import { runWrite, type WriteResult } from "@/lib/api/action";
import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type {
  ManualPricePayload,
  MetalSourcePayload,
  SourceTest,
  SourceTestResponse,
} from "@/types/metal-prices";
import { toSourceTest } from "@/lib/metal-prices";

// Replaces the feed price of one grade in one country by hand
export async function setManualPrice(
  payload: ManualPricePayload,
): Promise<WriteResult> {
  // Sources list each country's active overrides
  // The manual prices list is read from the audit log
  return runWrite(["metal-prices", "metal-sources", "audit-logs"], () =>
    api.post("/api/v1/admin/prices/override", payload),
  );
}

// Publishes a held price: it replaces the live one
export async function confirmHeldPrice(priceId: number): Promise<WriteResult> {
  return runWrite(["metal-prices"], () =>
    api.post(`/api/v1/admin/prices/${priceId}/confirm`),
  );
}

// Drops a held price: the live one stays. The reason goes to the audit log
export async function rejectHeldPrice(
  priceId: number,
  reason: string,
): Promise<WriteResult> {
  return runWrite(["metal-prices"], () =>
    api.post(`/api/v1/admin/prices/${priceId}/reject`, { reason }),
  );
}

// Saves one country's price source and the margin on each grade
export async function updateMetalSource(
  payload: MetalSourcePayload,
): Promise<WriteResult> {
  // Site prices include the margin
  return runWrite(["metal-sources", "metal-prices", "audit-logs"], () =>
    api.put("/api/v1/admin/metal-sources", payload),
  );
}

// Ends a manual price before it expires: the grade goes back to the source
// price. `overrideId` is the audit entry's subject_id. The reason goes to
// the audit log
export async function endManualPrice(
  overrideId: number,
  reason: string,
): Promise<WriteResult> {
  return runWrite(["metal-prices", "metal-sources", "audit-logs"], () =>
    api.delete(`/api/v1/admin/prices/overrides/${overrideId}`, { reason }),
  );
}

// Fetches one reading from a country's source without saving or
// publishing it (DH-128). Rate limited per admin: a 429 comes back as a
// failure with the API's message. Nothing changes, so no tags to refresh.
// The body is an empty object: the production server answers 405 to a
// POST without one
export async function testMetalSource(
  countryId: number,
): Promise<ActionResult<SourceTest>> {
  return runAction(async () => {
    const response = await api.post<SourceTestResponse>(
      `/api/v1/admin/metal-sources/${countryId}/test`,
      {},
    );
    return toSourceTest(response.data);
  });
}
