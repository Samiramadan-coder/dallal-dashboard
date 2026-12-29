"use server";

import { runWrite, type WriteResult } from "@/lib/api/action";
import { api } from "@/lib/api/client";
import type { CreateAdminPayload, UpdateAdminPayload } from "@/types/roles";

// Creates an admin account with its roles and countries
export async function createAdmin(
  payload: CreateAdminPayload,
): Promise<WriteResult> {
  // Role cards show how many admins each role has
  return runWrite(["admins", "roles"], () =>
    api.post("/api/v1/admin/admins", payload),
  );
}

// Turns an admin account on or off, with the reason for the audit log, and
// replaces their roles and countries when those are sent
export async function updateAdmin(
  id: number,
  payload: UpdateAdminPayload,
): Promise<WriteResult> {
  return runWrite(
    // Role cards show how many admins each role has
    payload.roles ? ["admins", "roles"] : ["admins"],
    () => api.put(`/api/v1/admin/admins/${id}`, payload),
  );
}

// Deletes an admin account
export async function deleteAdmin(
  id: number,
  // Why it was deleted, for the audit log
  reason: string,
): Promise<WriteResult> {
  return runWrite(["admins", "roles"], () =>
    api.delete(`/api/v1/admin/admins/${id}`, { reason }),
  );
}
