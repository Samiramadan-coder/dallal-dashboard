"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { Report, ReportResolution } from "@/types/reports";
import type { ApiResponse } from "@/types/shared";

type Result = Promise<ActionResult<{ message?: string }>>;

async function send(
  path: string,
  body: object,
  tags: string[] = [],
): Result {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      `/api/v1/admin/reports/${path}`,
      body,
    );

    for (const tag of ["reports", "audit-logs", ...tags]) updateTag(tag);

    return { message: response.message ?? undefined };
  });
}

// One report, for the drawer: a fresh load also renews the signed photo
// URLs. reports.view
export async function getReport(id: number): Promise<ActionResult<Report>> {
  return runAction(async () => {
    const response = await api.get<ApiResponse<Report>>(
      `/api/v1/admin/reports/${id}`,
    );
    return response.data;
  });
}

// Puts it in review. Without an admin, the signed-in one takes it.
// reports.handle
export async function assignReport(id: number, adminId?: number) {
  return send(`${id}/assign`, adminId ? { admin_id: adminId } : {});
}

// Confirming runs the sanctions ladder on the account answerable and may
// remove the listing. Both sides are emailed. Audited. reports.handle
export async function resolveReport(id: number, resolution: ReportResolution) {
  return send(`${id}/resolve`, resolution, ["users", "listings", "stores"]);
}
