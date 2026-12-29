"use server";

import { runRead, runWrite, type WriteResult } from "@/lib/api/action";
import { api } from "@/lib/api/client";
import type { ActionResult } from "@/lib/api/errors";
import type {
  Audience,
  AudiencePayload,
  Bilingual,
  BroadcastPayload,
} from "@/types/notifications";

async function write(request: () => Promise<unknown>): Promise<WriteResult> {
  return runWrite(
    ["broadcasts", "notification-templates", "audit-logs"],
    request,
  );
}

// How many a message would reach, before sending it
export async function getAudience(
  query: AudiencePayload,
): Promise<ActionResult<Audience>> {
  return runRead<Audience>("/api/v1/admin/notifications/audience", { query });
}

// Sends now, or at scheduled_at. notifications.send
export async function sendBroadcast(
  payload: BroadcastPayload,
): Promise<WriteResult> {
  return write(() =>
    api.post("/api/v1/admin/notifications/broadcasts", payload),
  );
}

// Only a scheduled message can be cancelled
export async function cancelBroadcast(id: number): Promise<WriteResult> {
  return write(() =>
    api.post(`/api/v1/admin/notifications/broadcasts/${id}/cancel`),
  );
}

// notifications.edit, and only an admin of every country: the text is the
// same everywhere. A template whose body_editable is false takes a title only
export async function saveTemplate(
  type: string,
  payload: { title: Bilingual; body?: Bilingual },
): Promise<WriteResult> {
  return write(() =>
    api.put(`/api/v1/admin/notifications/templates/${type}`, payload),
  );
}

// Back to the original text
export async function resetTemplate(type: string): Promise<WriteResult> {
  return write(() =>
    api.delete(`/api/v1/admin/notifications/templates/${type}`),
  );
}
