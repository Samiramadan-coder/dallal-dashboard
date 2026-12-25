"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { ApiResponse } from "@/types/shared";
import type { SupportTicketDetail } from "@/types/support";

type Result = Promise<ActionResult<{ message?: string }>>;

async function send(path: string, body: object, tags: string[] = []): Result {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      `/api/v1/admin/support/tickets/${path}`,
      body,
    );

    for (const tag of ["support", "audit-logs", ...tags]) updateTag(tag);

    return { message: response.message ?? undefined };
  });
}

// One ticket with its messages, for the drawer. support.view
export async function getSupportTicket(
  id: number,
): Promise<ActionResult<SupportTicketDetail>> {
  return runAction(async () => {
    const response = await api.get<ApiResponse<SupportTicketDetail>>(
      `/api/v1/admin/support/tickets/${id}`,
    );
    return response.data;
  });
}

// The user is told in the app, by push and by email. `close` closes the
// ticket with the reply. `liftSanction` on an appeal lifts the sanction in
// force (users.sanction too; 422 not_appeal, ticket_closed,
// sanction_changed). Audited. support.reply
export async function replyToTicket(
  id: number,
  body: string,
  close: boolean,
  liftSanction = false,
) {
  return send(
    `${id}/reply`,
    { body, close, ...(liftSanction ? { lift_sanction: true } : {}) },
    // The account's status changes: the users and reports pages show it
    liftSanction ? ["users", "reports"] : [],
  );
}

// A note only the team sees: not in the user's thread, no notification,
// the status stays. Audited. support.reply
export async function addTicketNote(id: number, body: string) {
  return send(`${id}/notes`, { body });
}

// To the named admin, or to the signed-in one without. Audited.
// support.reply
export async function assignTicket(id: number, adminId?: number) {
  return send(`${id}/assign`, adminId ? { admin_id: adminId } : {});
}

// Audited. support.reply
export async function closeTicket(id: number) {
  return send(`${id}/close`, {});
}
