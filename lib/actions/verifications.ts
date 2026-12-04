"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { ApiResponse } from "@/types/shared";
import type { VerificationDetail } from "@/types/verifications";

// One verification with the ID's data and document images. A Server Action
// so the drawer can load it on open without the token leaving the server
export async function getVerification(
  id: number,
): Promise<ActionResult<VerificationDetail>> {
  return runAction(async () => {
    const response = await api.get<ApiResponse<VerificationDetail>>(
      `/api/v1/admin/verifications/${id}`,
    );
    return response.data;
  });
}

// The user becomes verified
export async function approveVerification(
  id: number,
): Promise<ActionResult<{ message?: string }>> {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      `/api/v1/admin/verifications/${id}/approve`,
    );

    updateTag("verifications");
    updateTag("audit-logs");

    return { message: response.message ?? undefined };
  });
}

// The user stays unverified; the reason is shown to them
export async function rejectVerification(
  id: number,
  reason: string,
): Promise<ActionResult<{ message?: string }>> {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      `/api/v1/admin/verifications/${id}/reject`,
      { reason },
    );

    updateTag("verifications");
    updateTag("audit-logs");

    return { message: response.message ?? undefined };
  });
}

// DH-132: asks for another document before deciding (→ needs_info). The
// note is shown to the user, who is emailed and notified
export async function requestVerificationDocument(
  id: number,
  documentType: string,
  note: string,
): Promise<ActionResult<{ message?: string }>> {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      `/api/v1/admin/verifications/${id}/request-document`,
      { document_type: documentType, note },
    );

    updateTag("verifications");
    updateTag("audit-logs");

    return { message: response.message ?? undefined };
  });
}

// DH-132: asks for a short video call (→ video_call_requested); up to 5
// future times. Approve or Reject after the call
export async function requestVerificationVideoCall(
  id: number,
  note: string,
  proposedTimes: string[],
): Promise<ActionResult<{ message?: string }>> {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      `/api/v1/admin/verifications/${id}/request-video-call`,
      { note, proposed_times: proposedTimes },
    );

    updateTag("verifications");
    updateTag("audit-logs");

    return { message: response.message ?? undefined };
  });
}

// Takes back an approved verification (e.g. the ID was reported stolen)
export async function revokeVerification(
  id: number,
  reason: string,
): Promise<ActionResult<{ message?: string }>> {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      `/api/v1/admin/verifications/${id}/revoke`,
      { reason },
    );

    updateTag("verifications");
    updateTag("audit-logs");

    return { message: response.message ?? undefined };
  });
}
