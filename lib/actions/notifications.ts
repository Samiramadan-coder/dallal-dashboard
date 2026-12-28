"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type {
  Audience,
  AudiencePayload,
  Bilingual,
  BroadcastPayload,
} from "@/types/notifications";
import type { ApiResponse } from "@/types/shared";

type Result = Promise<ActionResult<{ message?: string }>>;

async function write(request: () => Promise<ApiResponse<unknown>>): Result {
  return runAction(async () => {
    const response = await request();
    updateTag("broadcasts");
    updateTag("notification-templates");
    updateTag("audit-logs");
    return { message: response.message ?? undefined };
  });
}

// How many a message would reach, before sending it
export async function getAudience(
  query: AudiencePayload,
): Promise<ActionResult<Audience>> {
  return runAction(async () => {
    const response = await api.get<ApiResponse<Audience>>(
      "/api/v1/admin/notifications/audience",
      { query },
    );
    return response.data;
  });
}

// Sends now, or at scheduled_at. notifications.send
export async function sendBroadcast(payload: BroadcastPayload): Result {
  return write(() =>
    api.post<ApiResponse<unknown>>(
      "/api/v1/admin/notifications/broadcasts",
      payload,
    ),
  );
}

// Only a scheduled message can be cancelled
export async function cancelBroadcast(id: number): Result {
  return write(() =>
    api.post<ApiResponse<unknown>>(
      `/api/v1/admin/notifications/broadcasts/${id}/cancel`,
    ),
  );
}

// notifications.edit, and only an admin of every country: the text is the
// same everywhere. A template whose body_editable is false takes a title only
export async function saveTemplate(
  type: string,
  payload: { title: Bilingual; body?: Bilingual },
): Result {
  return write(() =>
    api.put<ApiResponse<unknown>>(
      `/api/v1/admin/notifications/templates/${type}`,
      payload,
    ),
  );
}

// Back to the original text
export async function resetTemplate(type: string): Result {
  return write(() =>
    api.delete<ApiResponse<unknown>>(
      `/api/v1/admin/notifications/templates/${type}`,
    ),
  );
}
