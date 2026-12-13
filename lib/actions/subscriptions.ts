"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { ApiResponse } from "@/types/shared";
import type {
  BoostPriceInput,
  CancelInput,
  ChangePlanInput,
  PlanLimits,
  PlanPriceInput,
} from "@/types/subscriptions";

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
export async function setPlanLimits(
  planId: number,
  limits: PlanLimits,
): Result {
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

async function postSubscription(
  id: number,
  path: string,
  body: object,
): Result {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      `/api/v1/admin/subscriptions/${id}/${path}`,
      body,
    );

    updateTag("subscriptions");
    updateTag("stores");
    updateTag("audit-logs");

    return { message: response.message ?? undefined };
  });
}

// Adds 1–90 days to a free trial (422 not_trial otherwise). Audited
export async function extendTrial(id: number, days: number, reason: string) {
  return postSubscription(id, "extend-trial", { days, reason });
}

// now: switches at once, no payment, credits topped up. period_end: booked
// for the renewal, a paid plan only (422 not_active). 422 same_plan. Audited
export async function changePlan(id: number, payload: ChangePlanInput) {
  return postSubscription(id, "change-plan", payload);
}

// now: cancelled, the store becomes unavailable. period_end: a paid plan
// only (422 not_active). 422 not_live. Audited
export async function cancelSubscription(id: number, payload: CancelInput) {
  return postSubscription(id, "cancel", payload);
}

// Sets what a boost costs in a country; duration_days is null for a bump.
// Audited
export async function setBoostPrice(payload: BoostPriceInput): Result {
  return runAction(async () => {
    const response = await api.put<ApiResponse<unknown>>(
      "/api/v1/admin/boost-prices",
      payload,
    );

    updateTag("boost-prices");
    updateTag("audit-logs");

    return { message: response.message ?? undefined };
  });
}
