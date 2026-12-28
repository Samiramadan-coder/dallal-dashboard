"use server";

import { runWrite, type WriteResult } from "@/lib/api/action";
import { api } from "@/lib/api/client";
import type { Localized, PageSlug } from "@/types/pages";

const TAGS = ["pages", "audit-logs"];

// Saves the version every country sees (no country) or one country's own.
// Creates it the first time. catalog.edit
export async function saveStaticPage(
  slug: PageSlug,
  payload: { country: string | null; title: Localized; body: Localized },
): Promise<WriteResult> {
  return runWrite(TAGS, () =>
    api.put(
      `/api/v1/admin/pages/${slug}`,
      payload.country ? payload : { title: payload.title, body: payload.body },
    ),
  );
}

// Removes a country's version; the one for every country shows again.
// catalog.edit
export async function deleteStaticPage(id: number): Promise<WriteResult> {
  return runWrite(TAGS, () => api.delete(`/api/v1/admin/pages/${id}`));
}
