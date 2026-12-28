"use server";

import { runWrite, type WriteResult } from "@/lib/api/action";
import { api } from "@/lib/api/client";
import type { BoostType, CreditKind } from "@/types/boosts";

async function write(path: string, body: unknown): Promise<WriteResult> {
  return runWrite(["boosts", "audit-logs"], () => api.post(path, body));
}

// Free, starts at once, and adds days to a running one. subscriptions.edit,
// like the two below
export async function giveBoost(payload: {
  listing_id: number;
  type: BoostType;
  reason: string;
}): Promise<WriteResult> {
  return write("/api/v1/admin/boosts", payload);
}

// Stops a running Featured or Pinned: no refund, and the owner is told
export async function stopBoost(
  id: number,
  reason: string,
): Promise<WriteResult> {
  return write(`/api/v1/admin/boosts/${id}/cancel`, { reason });
}

// 1 to 100 credits that end with the month, like the plan's
export async function giveCredits(
  storeId: number,
  payload: { kind: CreditKind; amount: number; reason: string },
): Promise<WriteResult> {
  return write(`/api/v1/admin/stores/${storeId}/credits`, payload);
}
