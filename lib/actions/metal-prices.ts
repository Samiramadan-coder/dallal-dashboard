"use server";

import { updateTag } from "next/cache";
import { api } from "@/lib/api/client";
import type { ApiResponse } from "@/types/shared";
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
): Promise<ActionResult<{ message?: string }>> {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      "/api/v1/admin/prices/override",
      payload,
    );

    updateTag("metal-prices");
    // Sources list each country's active overrides
    updateTag("metal-sources");
    // The manual prices list is read from the audit log
    updateTag("audit-logs");

    return { message: response.message ?? undefined };
  });
}

// Publishes a held price: it replaces the live one
export async function confirmHeldPrice(
  priceId: number,
): Promise<ActionResult<{ message?: string }>> {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      `/api/v1/admin/prices/${priceId}/confirm`,
    );

    updateTag("metal-prices");

    return { message: response.message ?? undefined };
  });
}

// Drops a held price: the live one stays. The reason goes to the audit log
export async function rejectHeldPrice(
  priceId: number,
  reason: string,
): Promise<ActionResult<{ message?: string }>> {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      `/api/v1/admin/prices/${priceId}/reject`,
      { reason },
    );

    updateTag("metal-prices");

    return { message: response.message ?? undefined };
  });
}

// Saves one country's price source and the margin on each grade
export async function updateMetalSource(
  payload: MetalSourcePayload,
): Promise<ActionResult<{ message?: string }>> {
  return runAction(async () => {
    const response = await api.put<ApiResponse<unknown>>(
      "/api/v1/admin/metal-sources",
      payload,
    );

    updateTag("metal-sources");
    // Site prices include the margin
    updateTag("metal-prices");
    updateTag("audit-logs");

    return { message: response.message ?? undefined };
  });
}

// Ends a manual price before it expires: the grade goes back to the source
// price. `overrideId` is the audit entry's subject_id. The reason goes to
// the audit log
export async function endManualPrice(
  overrideId: number,
  reason: string,
): Promise<ActionResult<{ message?: string }>> {
  return runAction(async () => {
    const response = await api.delete<ApiResponse<unknown> | undefined>(
      `/api/v1/admin/prices/overrides/${overrideId}`,
      { reason },
    );

    updateTag("metal-prices");
    updateTag("metal-sources");
    updateTag("audit-logs");

    return { message: response?.message ?? undefined };
  });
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
