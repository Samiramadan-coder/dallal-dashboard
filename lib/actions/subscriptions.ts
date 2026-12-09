"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { ApiResponse } from "@/types/shared";
import type { PlanLimits, PlanPriceInput } from "@/types/subscriptions";

type Result = Promise<ActionResult<{ message?: string }>>;

// Sets one price of a plan: a country and a cycle, in that country's
// currency. Applies to new subscriptions only. Audited
export async function setPlanPrice(
  planId: number,
  payload: PlanPriceInput,
): Result {
  return runAction(async () => {
    const response = await api.put<ApiResponse<unknown>>(
      `/api/v1/admin/plans/${planId}/prices`,
      payload,
    );

    updateTag("plans");
    updateTag("audit-logs");

    return { message: response.message ?? undefined };
  });
}

// Sets a plan's limits; null is unlimited. Only an admin of every country
// may. Audited
export async function setPlanLimits(planId: number, limits: PlanLimits): Result {
  return runAction(async () => {
    const response = await api.put<ApiResponse<unknown>>(
      `/api/v1/admin/plans/${planId}/limits`,
      { limits },
    );

    updateTag("plans");
    updateTag("audit-logs");

    return { message: response.message ?? undefined };
  });
}

// Refunds a payment. Only within 7 days of the store's first payment: the
// plan is cancelled and the store paused. Audited
export async function refundPayment(paymentId: number, reason: string): Result {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      `/api/v1/admin/payments/${paymentId}/refund`,
      { reason },
    );

    updateTag("payments");
    updateTag("subscriptions");
    updateTag("audit-logs");

    return { message: response.message ?? undefined };
  });
}
