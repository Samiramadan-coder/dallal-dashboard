"use server";

import { runWrite, type WriteResult } from "@/lib/api/action";
import { api, type RequestOptions } from "@/lib/api/client";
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

// The first page of a list, and how many there are in all
async function firstPage<T>(
  path: string,
  query: RequestOptions["query"],
): Promise<ActionResult<StoreRecords<T>>> {
  return runAction(async () => {
    const response = await api.get<Page<T>>(path, { query });
    const { data, meta } = response.data;
    return { data, total: meta?.total ?? data.length };
  });
}

// The first page of the store's reviews. reports.view
export async function getStoreReviews(id: number) {
  return firstPage<StoreReview>("/api/v1/admin/reviews", { store_id: id });
}

// Reports on the store, its listings and its messages, in every status.
// reports.view
export async function getStoreReports(id: number) {
  return firstPage<StoreReport>("/api/v1/admin/reports", {
    store_id: id,
    status: "all",
  });
}

async function send(
  method: "post" | "put",
  path: string,
  body: object = {},
  tags: string[] = [],
): Promise<WriteResult> {
  return runWrite(["stores", "audit-logs", ...tags], () =>
    api[method](`/api/v1/admin/${path}`, body),
  );
}

function post(
  path: string,
  body?: object,
  tags?: string[],
): Promise<WriteResult> {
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
