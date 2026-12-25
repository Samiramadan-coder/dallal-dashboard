"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import { resolveLocale } from "@/lib/api/locale";
import type { ApiResponse, Locale } from "@/types/shared";
import type {
  StoreDetail,
  StoreRecords,
  StoreReport,
  StoreReview,
  StoreUpdate,
} from "@/types/stores";

type Result = Promise<ActionResult<{ message?: string }>>;

// One store with its owner, subscription and every branch. A Server Action
// so the drawer can load it on open without the token leaving the server.
// The API sends `about` in the request's language only, so it is read in
// the other language too: the edit form needs both (DH-54)
export async function getStore(id: number): Promise<ActionResult<StoreDetail>> {
  return runAction(async () => {
    const locale = await resolveLocale();
    const other: Locale = locale === "ar" ? "en" : "ar";
    const path = `/api/v1/admin/stores/${id}`;
    const [response, translated] = await Promise.all([
      api.get<ApiResponse<StoreDetail>>(path),
      api.get<ApiResponse<StoreDetail>>(path, { locale: other }),
    ]);
    const detail = response.data;
    return {
      ...detail,
      abouts: {
        [locale]: detail.about ?? null,
        [other]: translated.data.about ?? null,
      } as StoreDetail["abouts"],
    };
  });
}

type Page<T> = ApiResponse<{ data: T[]; meta?: { total?: number } }>;

// The first page of the store's reviews. reports.view
export async function getStoreReviews(
  id: number,
): Promise<ActionResult<StoreRecords<StoreReview>>> {
  return runAction(async () => {
    const response = await api.get<Page<StoreReview>>("/api/v1/admin/reviews", {
      query: { store_id: id },
    });
    const { data, meta } = response.data;
    return { data, total: meta?.total ?? data.length };
  });
}

// Reports against the store, in every status. reports.view. Apidog lists no
// store_id filter, so rows of other stores are dropped here too
export async function getStoreReports(
  id: number,
): Promise<ActionResult<StoreRecords<StoreReport>>> {
  return runAction(async () => {
    const response = await api.get<Page<StoreReport>>("/api/v1/admin/reports", {
      query: { store_id: id, status: "all" },
    });
    const { data, meta } = response.data;
    const own = data.filter((report) => report.store?.id === id);
    // The API's total only counts if it filtered for us
    const filtered = own.length === data.length;
    return {
      data: own,
      total: filtered ? (meta?.total ?? own.length) : own.length,
    };
  });
}

async function send(
  method: "post" | "put",
  path: string,
  body: object = {},
  tags: string[] = [],
): Result {
  return runAction(async () => {
    const response = await api[method]<ApiResponse<unknown>>(
      `/api/v1/admin/${path}`,
      body,
    );

    updateTag("stores");
    updateTag("audit-logs");
    for (const tag of tags) updateTag(tag);

    return { message: response.message ?? undefined };
  });
}

function post(path: string, body?: object, tags?: string[]): Result {
  return send("post", path, body, tags);
}

// Edits the public info. Audited with before / after. stores.edit
export async function updateStore(
  id: number,
  changes: StoreUpdate,
  reason: string,
) {
  return send("put", `stores/${id}`, { ...changes, reason });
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
