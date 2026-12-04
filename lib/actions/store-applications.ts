"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { ApiResponse } from "@/types/shared";
import type { StoreApplicationDetail } from "@/types/store-applications";

// One application with its licence, documents, open request and history. A
// Server Action so the drawer can load it on open without the token
// leaving the server
export async function getStoreApplication(
  id: number,
): Promise<ActionResult<StoreApplicationDetail>> {
  return runAction(async () => {
    const response = await api.get<ApiResponse<StoreApplicationDetail>>(
      `/api/v1/admin/store-applications/${id}`,
    );
    return response.data;
  });
}

async function decide(
  id: number,
  path:
    | "start-review"
    | "request-document"
    | "request-video-call"
    | "approve"
    | "reject",
  body: Record<string, unknown> = {},
): Promise<ActionResult<{ message?: string }>> {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      `/api/v1/admin/store-applications/${id}/${path}`,
      body,
    );

    updateTag("store-applications");
    updateTag("audit-logs");

    return { message: response.message ?? undefined };
  });
}

// submitted → under_review; the admin becomes the reviewer
export async function startStoreApplicationReview(id: number) {
  return decide(id, "start-review");
}

// → needs_info. The note is shown to the applicant, who is emailed
export async function requestStoreApplicationDocument(
  id: number,
  documentType: string,
  note: string,
) {
  return decide(id, "request-document", { document_type: documentType, note });
}

// → needs_info with a video call request; up to 5 future times
export async function requestStoreApplicationVideoCall(
  id: number,
  note: string,
  proposedTimes: string[],
) {
  return decide(id, "request-video-call", {
    note,
    proposed_times: proposedTimes,
  });
}

// Creates the store, starts the 14-day Gold trial and makes the account
// merchant_verified. 422 kyc_required when the ID is no longer verified
export async function approveStoreApplication(id: number) {
  const result = await decide(id, "approve");
  if (result.ok) updateTag("users");
  return result;
}

// The reason is shown to the applicant, who may apply again
export async function rejectStoreApplication(id: number, reason: string) {
  return decide(id, "reject", { reason });
}
