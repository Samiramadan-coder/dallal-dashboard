"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import { withAbsoluteMedia } from "@/lib/listings";
import type { ListingDetail } from "@/types/listings";
import type { ApiResponse } from "@/types/shared";

type Result = Promise<ActionResult<{ message?: string }>>;

type Method = "post" | "put" | "delete";

async function send(method: Method, path: string, body: object = {}): Result {
  return runAction(async () => {
    const response = await api[method]<ApiResponse<unknown>>(
      `/api/v1/admin/listings/${path}`,
      body,
    );

    updateTag("listings");
    updateTag("audit-logs");

    return { message: response.message ?? undefined };
  });
}

// One listing with every field and its attributes labelled
// (attribute_details). A Server Action so the drawer can load it on demand
// without the token leaving the server. listings.view
export async function getListing(
  id: number,
): Promise<ActionResult<ListingDetail>> {
  return runAction(async () => {
    const response = await api.get<ApiResponse<ListingDetail>>(
      `/api/v1/admin/listings/${id}`,
    );
    return withAbsoluteMedia(response.data);
  });
}

// The listing goes live. Audited. listings.review
export async function approveListing(id: number) {
  return send("post", `${id}/approve`);
}

// The seller sees the reason, edits the listing and publishes it again.
// Audited. listings.review
export async function rejectListing(id: number, reason: string) {
  return send("post", `${id}/reject`, { reason });
}

// Hidden from buyers; the seller can't resume it. Only a live listing
// (422 not_live). Audited. listings.edit
export async function pauseListing(id: number, reason: string) {
  return send("post", `${id}/pause`, { reason });
}

// Only a listing an admin paused (422 not_paused_by_admin). Audited.
// listings.edit
export async function resumeListing(id: number, reason: string) {
  return send("post", `${id}/resume`, { reason });
}

// Soft delete, kept with the reason and the admin. Audited. listings.edit
export async function removeListing(id: number, reason: string) {
  return send("delete", `${id}`, { reason });
}

// Another category / type of the same audience (422 wrong_audience). The
// attributes are kept and the price recomputed. Audited. listings.edit
export async function changeListingCategory(
  id: number,
  input: { category: string; type: string | null; reason: string },
) {
  return send("put", `${id}/category`, input);
}

// After opening the certificate: certified or not. Audited.
// listings.review
export async function checkListingMaterial(
  id: number,
  certified: boolean,
  reason: string,
) {
  return send("post", `${id}/material`, { certified, reason });
}
