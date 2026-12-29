"use server";

import { runRead, runWrite, type WriteResult } from "@/lib/api/action";
import { api } from "@/lib/api/client";
import type { ActionResult } from "@/lib/api/errors";
import type { Report, ReportResolution } from "@/types/reports";

async function send(
  path: string,
  body: object,
  tags: string[] = [],
): Promise<WriteResult> {
  return runWrite(["reports", "audit-logs", ...tags], () =>
    api.post(`/api/v1/admin/reports/${path}`, body),
  );
}

// One report, for the drawer: a fresh load also renews the signed photo
// URLs. reports.view
export async function getReport(id: number): Promise<ActionResult<Report>> {
  return runRead<Report>(`/api/v1/admin/reports/${id}`);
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
