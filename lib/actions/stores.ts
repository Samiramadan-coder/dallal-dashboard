"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { ApiResponse } from "@/types/shared";
import type { StoreDetail } from "@/types/stores";

type Result = Promise<ActionResult<{ message?: string }>>;

// One store with its owner, subscription and every branch. A Server Action
// so the drawer can load it on open without the token leaving the server
export async function getStore(id: number): Promise<ActionResult<StoreDetail>> {
  return runAction(async () => {
    const response = await api.get<ApiResponse<StoreDetail>>(
      `/api/v1/admin/stores/${id}`,
    );
    return response.data;
  });
}

async function post(
  path: string,
  body: object = {},
  tags: string[] = [],
): Result {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      `/api/v1/admin/${path}`,
      body,
    );

    updateTag("stores");
    updateTag("audit-logs");
    for (const tag of tags) updateTag(tag);

    return { message: response.message ?? undefined };
  });
}

// The store shows "Suspended" and is hidden until unsuspended. The reason
// is shown to the store. Audited. stores.suspend
export async function suspendStore(id: number, reason: string) {
  return post(`stores/${id}/suspend`, { reason });
}

// Reopens a suspended store. Audited. stores.suspend
export async function unsuspendStore(id: number, reason: string) {
  return post(`stores/${id}/unsuspend`, { reason });
}

// Hides the store and pauses its live listings. Not for a suspended or
// closed store (422 store_locked). Audited. stores.edit
export async function makeStoreUnavailable(id: number, reason: string) {
  return post(`stores/${id}/unavailable`, { reason });
}

// Opens an unavailable store again; needs a running plan (422 no_plan).
// Audited. stores.edit
export async function makeStoreAvailable(id: number, reason: string) {
  return post(`stores/${id}/available`, { reason });
}

// Adds 1–90 days to a free trial (422 not_trial on a paid plan). Audited.
// subscriptions.edit
export async function extendStoreTrial(
  id: number,
  days: number,
  reason: string,
) {
  return post(`stores/${id}/extend-trial`, { days, reason }, ["subscriptions"]);
}

// A new branch goes live after its exterior photo is checked. Audited
export async function approveBranch(id: number) {
  return post(`branches/${id}/approve`);
}

// The reason is shown to the store. Audited
export async function rejectBranch(id: number, reason: string) {
  return post(`branches/${id}/reject`, { reason });
}
