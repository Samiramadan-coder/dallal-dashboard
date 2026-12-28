"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { BoostType, CreditKind } from "@/types/boosts";
import type { ApiResponse } from "@/types/shared";

type Result = Promise<ActionResult<{ message?: string }>>;

async function write(path: string, body: unknown): Result {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(path, body);
    updateTag("boosts");
    updateTag("audit-logs");
    return { message: response.message ?? undefined };
  });
}

// Free, starts at once, and adds days to a running one. subscriptions.edit,
// like the two below
export async function giveBoost(payload: {
  listing_id: number;
  type: BoostType;
  reason: string;
}): Result {
  return write("/api/v1/admin/boosts", payload);
}

// Stops a running Featured or Pinned: no refund, and the owner is told
export async function stopBoost(id: number, reason: string): Result {
  return write(`/api/v1/admin/boosts/${id}/cancel`, { reason });
}

// 1 to 100 credits that end with the month, like the plan's
export async function giveCredits(
  storeId: number,
  payload: { kind: CreditKind; amount: number; reason: string },
): Result {
  return write(`/api/v1/admin/stores/${storeId}/credits`, payload);
}
