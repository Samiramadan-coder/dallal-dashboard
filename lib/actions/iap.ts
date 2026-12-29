"use server";

import { runWrite, type WriteResult } from "@/lib/api/action";
import { api } from "@/lib/api/client";
import type { IapPlatform, IapProductInput } from "@/types/iap";

// Changes to the app store links (DH-153). subscriptions.edit, admins of
// every country only; every one is audited

async function run(call: () => Promise<unknown>): Promise<WriteResult> {
  // Linking a product sends its prices, so the sync list changes too
  return runWrite(["iap-products", "iap-price-syncs", "audit-logs"], call);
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
