"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { ApiResponse } from "@/types/shared";
import type { HelpArticleInput } from "@/types/help-articles";

type Result = Promise<ActionResult<{ message?: string }>>;

const refresh = () => {
  for (const tag of ["help-articles", "audit-logs"]) updateTag(tag);
};

// catalog.edit
export async function createHelpArticle(payload: HelpArticleInput): Result {
  return runAction(async () => {
    const response = await api.post<ApiResponse<unknown>>(
      "/api/v1/admin/help-articles",
      payload,
    );
    refresh();
    return { message: response.message ?? undefined };
  });
}

// Any of the fields. catalog.edit
export async function updateHelpArticle(
  id: number,
  payload: Partial<HelpArticleInput>,
): Result {
  return runAction(async () => {
    const response = await api.put<ApiResponse<unknown>>(
      `/api/v1/admin/help-articles/${id}`,
      payload,
    );
    refresh();
    return { message: response.message ?? undefined };
  });
}

// catalog.edit
export async function deleteHelpArticle(id: number): Result {
  return runAction(async () => {
    const response = await api.delete<ApiResponse<unknown> | undefined>(
      `/api/v1/admin/help-articles/${id}`,
    );
    refresh();
    return { message: response?.message ?? undefined };
  });
}

// New `sort` for each moved article, one request each (the API has no bulk
// reorder). Stops at the first failure. catalog.edit
export async function reorderHelpArticles(
  order: { id: number; sort: number }[],
): Result {
  return runAction(async () => {
    for (const { id, sort } of order) {
      await api.put(`/api/v1/admin/help-articles/${id}`, { sort });
    }
    refresh();
    return {};
  });
}
