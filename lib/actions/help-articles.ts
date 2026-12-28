"use server";

import { runWrite, type WriteResult } from "@/lib/api/action";
import { api } from "@/lib/api/client";
import type { HelpArticleInput } from "@/types/help-articles";

const TAGS = ["help-articles", "audit-logs"];

// catalog.edit
export async function createHelpArticle(
  payload: HelpArticleInput,
): Promise<WriteResult> {
  return runWrite(TAGS, () => api.post("/api/v1/admin/help-articles", payload));
}

// Any of the fields. catalog.edit
export async function updateHelpArticle(
  id: number,
  payload: Partial<HelpArticleInput>,
): Promise<WriteResult> {
  return runWrite(TAGS, () =>
    api.put(`/api/v1/admin/help-articles/${id}`, payload),
  );
}

// catalog.edit
export async function deleteHelpArticle(id: number): Promise<WriteResult> {
  return runWrite(TAGS, () => api.delete(`/api/v1/admin/help-articles/${id}`));
}

// New `sort` for each moved article, one request each (the API has no bulk
// reorder). Stops at the first failure. catalog.edit
export async function reorderHelpArticles(
  order: { id: number; sort: number }[],
): Promise<WriteResult> {
  return runWrite(TAGS, async () => {
    for (const { id, sort } of order) {
      await api.put(`/api/v1/admin/help-articles/${id}`, { sort });
    }
  });
}
