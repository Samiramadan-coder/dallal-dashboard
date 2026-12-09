"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { ApiResponse } from "@/types/shared";

type Result = Promise<ActionResult<{ message?: string }>>;

async function post(path: string, body: object = {}): Result {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      `/api/v1/admin/listings/${path}`,
      body,
    );

    updateTag("listings");
    updateTag("audit-logs");

    return { message: response.message ?? undefined };
  });
}

// The listing goes live. Audited. listings.review
export async function approveListing(id: number) {
  return post(`${id}/approve`);
}

// The seller sees the reason, edits the listing and publishes it again.
// Audited. listings.review
export async function rejectListing(id: number, reason: string) {
  return post(`${id}/reject`, { reason });
}
