"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { SellRequest } from "@/types/sell-requests";
import type { ApiResponse } from "@/types/shared";

type Result = Promise<ActionResult<{ message?: string }>>;

async function send(path: string, body: object = {}): Result {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      `/api/v1/admin/sell-requests/${path}`,
      body,
    );

    updateTag("sell-requests");
    updateTag("audit-logs");

    return { message: response.message ?? undefined };
  });
}

// One sell request, for the drawer: a fresh load also renews the signed
// photo URLs. listings.view
export async function getSellRequest(
  id: number,
): Promise<ActionResult<SellRequest>> {
  return runAction(async () => {
    const response = await api.get<ApiResponse<SellRequest>>(
      `/api/v1/admin/sell-requests/${id}`,
    );
    return response.data;
  });
}

// Opens it for 72 hours, sends it to the city's stores and emails the
// seller. Audited. listings.review
export async function approveSellRequest(id: number) {
  return send(`${id}/approve`);
}

// The reason is sent to the seller. Audited. listings.review
export async function rejectSellRequest(id: number, reason: string) {
  return send(`${id}/reject`, { reason });
}

// Adds 1–168 hours to an open request (422 not_open otherwise). Audited.
// listings.review
export async function extendSellRequest(
  id: number,
  hours: number,
  reason: string,
) {
  return send(`${id}/extend`, { hours, reason });
}

// Closes an open request, or cancels a chosen offer's deal; the seller and
// the deal's store are told the reason. 422 not_closable once completed.
// Audited. listings.review
export async function closeSellRequest(id: number, reason: string) {
  return send(`${id}/close`, { reason });
}
