"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { ApiResponse } from "@/types/shared";
import type { UserDetail } from "@/types/users";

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
