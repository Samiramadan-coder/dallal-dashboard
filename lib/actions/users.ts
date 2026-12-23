"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { ApiResponse } from "@/types/shared";
import type { UserDetail, ViewAsSession } from "@/types/users";

// One user with phones, sanctions and admin activity. A Server Action so the
// drawer can load it on open without the token leaving the server
export async function getUser(id: number): Promise<ActionResult<UserDetail>> {
  return runAction(async () => {
    const response = await api.get<ApiResponse<UserDetail>>(
      `/api/v1/admin/users/${id}`,
    );
    return response.data;
  });
}

async function sanction(
  id: number,
  path: "warn" | "suspend" | "ban" | "unban",
  body: { reason: string; days?: number },
): Promise<ActionResult<{ message?: string }>> {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      `/api/v1/admin/users/${id}/${path}`,
      body,
    );

    updateTag("users");
    // Report rows show the account's status
    updateTag("reports");
    updateTag("audit-logs");

    return { message: response.message ?? undefined };
  });
}

// The account keeps working; the reason is shown to the user
export async function warnUser(id: number, reason: string) {
  return sanction(id, "warn", { reason });
}

// 1–365 days. Signed out everywhere until then
export async function suspendUser(id: number, days: number, reason: string) {
  return sanction(id, "suspend", { days, reason });
}

// Signed out everywhere, for good. 422 already_sanctioned when banned
export async function banUser(id: number, reason: string) {
  return sanction(id, "ban", { reason });
}

// Back to active from a warning, a suspension or a ban. 422 not_sanctioned
// when there is nothing to lift
export async function liftUserSanction(id: number, reason: string) {
  return sanction(id, "unban", { reason });
}

// A 30-minute token for the user's account that can only read: the API
// answers every write with 403 read_only. Audited as user.viewed_as.
// The token goes to the browser on purpose: it opens the website's view-as
// page, which is another site. users.view, 10 a minute
export async function viewAsUser(
  id: number,
  reason: string,
): Promise<ActionResult<ViewAsSession>> {
  return runAction(async () => {
    const response = await api.post<ApiResponse<Record<string, unknown>>>(
      `/api/v1/admin/users/${id}/view-as`,
      { reason },
    );

    updateTag("audit-logs");

    const data = response.data ?? {};
    const token = data.token ?? data.access_token;
    if (typeof token !== "string" || !token) {
      throw new Error("The API answered view-as without a token");
    }
    return {
      token,
      expires_in:
        typeof data.expires_in === "number" ? data.expires_in : undefined,
      expires_at:
        typeof data.expires_at === "string" ? data.expires_at : undefined,
    };
  });
}

// DH-136: asks a user who sells like a merchant to open a store. The reason
// (3–500) is emailed to them; new sell requests are refused until they
// apply. 422 already_asked / already_merchant. users.edit
export async function convertToMerchant(
  id: number,
  reason: string,
): Promise<ActionResult<{ message?: string }>> {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      `/api/v1/admin/users/${id}/convert-to-merchant`,
      { reason },
    );

    updateTag("users");
    // The flagged sellers list shows who was already asked
    updateTag("sell-requests");
    updateTag("audit-logs");

    return { message: response.message ?? undefined };
  });
}
