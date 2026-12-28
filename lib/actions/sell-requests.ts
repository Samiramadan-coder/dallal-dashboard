"use server";

import { runRead, runWrite, type WriteResult } from "@/lib/api/action";
import { api } from "@/lib/api/client";
import type { ActionResult } from "@/lib/api/errors";
import type { SellRequest } from "@/types/sell-requests";

async function send(path: string, body: object = {}): Promise<WriteResult> {
  return runWrite(["sell-requests", "audit-logs"], () =>
    api.post(`/api/v1/admin/sell-requests/${path}`, body),
  );
}

// One sell request, for the drawer: a fresh load also renews the signed
// photo URLs. listings.view
export async function getSellRequest(
  id: number,
): Promise<ActionResult<SellRequest>> {
  return runRead<SellRequest>(`/api/v1/admin/sell-requests/${id}`);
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
