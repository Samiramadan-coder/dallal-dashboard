"use server";

import { runWrite, type WriteResult } from "@/lib/api/action";
import { api } from "@/lib/api/client";

async function send(path: string, reason: string): Promise<WriteResult> {
  // The store's rating changes with it
  return runWrite(["reviews", "stores", "audit-logs"], () =>
    api.post(`/api/v1/admin/reviews/${path}`, { reason }),
  );
}

// Leaves the store page and its rating. Audited. reports.handle
export async function hideReview(id: number, reason: string) {
  return send(`${id}/hide`, reason);
}

// Back on the store page and in its rating. Audited. reports.handle
export async function unhideReview(id: number, reason: string) {
  return send(`${id}/unhide`, reason);
}
