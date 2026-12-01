"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { MeetingPlace, MeetingPlaceFormValues } from "@/types/countries";
import type { ApiResponse } from "@/types/shared";

type Result = ActionResult<{ meetingPlace?: MeetingPlace; message?: string }>;

// Adds a meeting place to a city
export async function createMeetingPlace(
  cityId: number,
  payload: MeetingPlaceFormValues,
): Promise<Result> {
  return runAction(async () => {
    const response = await api.post<ApiResponse<MeetingPlace | null>>(
      `/api/v1/admin/cities/${cityId}/meeting-places`,
      payload,
    );

    updateTag("meeting-places");

    return {
      meetingPlace: response.data?.id ? response.data : undefined,
      message: response.message ?? undefined,
    };
  });
}

// Updates a meeting place. Takes partial bodies, e.g. { is_active: false }
// from the status switch, or the whole form from the edit dialog
export async function updateMeetingPlace(
  id: number,
  payload: Partial<MeetingPlaceFormValues>,
): Promise<Result> {
  return runAction(async () => {
    const response = await api.put<ApiResponse<MeetingPlace | null>>(
      `/api/v1/admin/meeting-places/${id}`,
      payload,
    );

    updateTag("meeting-places");

    return {
      meetingPlace: response.data?.id ? response.data : undefined,
      message: response.message ?? undefined,
    };
  });
}

export async function deleteMeetingPlace(
  id: number,
): Promise<ActionResult<{ message?: string }>> {
  return runAction(async () => {
    const response = await api.delete<ApiResponse<unknown> | undefined>(
      `/api/v1/admin/meeting-places/${id}`,
    );

    updateTag("meeting-places");

    return { message: response?.message ?? undefined };
  });
}
