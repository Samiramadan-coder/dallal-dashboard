"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { ManualPricePayload } from "@/types/metal-prices";
import type { ApiResponse } from "@/types/shared";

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
