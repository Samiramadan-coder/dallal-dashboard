"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { ApiResponse } from "@/types/shared";
import type { IapPlatform, IapProductInput } from "@/types/iap";

// Changes to the app store links (DH-153). subscriptions.edit, admins of
// every country only; every one is audited

type Result = Promise<ActionResult<{ message?: string }>>;

async function run(call: () => Promise<unknown>): Result {
  return runAction(async () => {
    const response = (await call()) as ApiResponse<unknown> | undefined;
    // Linking a product sends its prices, so the sync list changes too
    for (const tag of ["iap-products", "iap-price-syncs", "audit-logs"]) {
      updateTag(tag);
    }
    return { message: response?.message ?? undefined };
  });
}

// Links a store product to a plan and cycle or a boost, or edits the link
// with `id`
export async function saveIapProduct(input: IapProductInput, id?: number) {
  return run(() =>
    id
      ? api.put(`/api/v1/admin/iap/products/${id}`, input)
      : api.post("/api/v1/admin/iap/products", input),
  );
}

export async function deleteIapProduct(id: number) {
  return run(() => api.delete(`/api/v1/admin/iap/products/${id}`));
}

// Sends one product's price in one country to the store again
export async function resendIapPrice(input: {
  platform: IapPlatform;
  sku: string;
  country_id: number;
}) {
  return run(() => api.post("/api/v1/admin/iap/price-syncs", input));
}
