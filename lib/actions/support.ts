"use server";

import { runRead, runWrite, type WriteResult } from "@/lib/api/action";
import { api } from "@/lib/api/client";
import type { ActionResult } from "@/lib/api/errors";
import type { SupportTicketDetail } from "@/types/support";

async function send(
  path: string,
  body: object,
  tags: string[] = [],
): Promise<WriteResult> {
  return runWrite(["support", "audit-logs", ...tags], () =>
    api.post(`/api/v1/admin/support/tickets/${path}`, body),
  );
}

// One ticket with its messages, for the drawer. support.view
export async function getSupportTicket(
  id: number,
): Promise<ActionResult<SupportTicketDetail>> {
  return runRead<SupportTicketDetail>(`/api/v1/admin/support/tickets/${id}`);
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
