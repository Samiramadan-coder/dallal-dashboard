"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { ApiResponse } from "@/types/shared";
import type { Localized, PageSlug } from "@/types/pages";

type Result = Promise<ActionResult<{ message?: string }>>;

const refresh = () => {
  for (const tag of ["pages", "audit-logs"]) updateTag(tag);
};

// Saves the version every country sees (no country) or one country's own.
// Creates it the first time. catalog.edit
export async function saveStaticPage(
  slug: PageSlug,
  payload: { country: string | null; title: Localized; body: Localized },
): Result {
  return runAction(async () => {
    const response = await api.put<ApiResponse<unknown>>(
      `/api/v1/admin/pages/${slug}`,
      payload.country ? payload : { title: payload.title, body: payload.body },
    );
    refresh();
    return { message: response.message ?? undefined };
  });
}

// Removes a country's version; the one for every country shows again.
// catalog.edit
export async function deleteStaticPage(id: number): Result {
  return runAction(async () => {
    const response = await api.delete<ApiResponse<unknown> | undefined>(
      `/api/v1/admin/pages/${id}`,
    );
    refresh();
    return { message: response?.message ?? undefined };
  });
}
