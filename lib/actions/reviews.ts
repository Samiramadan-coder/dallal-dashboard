"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { ApiResponse } from "@/types/shared";

type Result = Promise<ActionResult<{ message?: string }>>;

async function send(path: string, reason: string): Result {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      `/api/v1/admin/reviews/${path}`,
      { reason },
    );

    updateTag("reviews");
    // The store's rating changes with it
    updateTag("stores");
    updateTag("audit-logs");

    return { message: response.message ?? undefined };
  });
}

// Leaves the store page and its rating. Audited. reports.handle
export async function hideReview(id: number, reason: string) {
  return send(`${id}/hide`, reason);
}

// Back on the store page and in its rating. Audited. reports.handle
export async function unhideReview(id: number, reason: string) {
  return send(`${id}/unhide`, reason);
}
