"use server";

import { runWrite, type WriteResult } from "@/lib/api/action";
import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { ApiResponse } from "@/types/shared";

// Bans a word in one country and/or one category; null means every country
// or every category. The list refreshes through its tag
export async function createBannedWord(payload: {
  word: string;
  country_id: number | null;
  category_id: number | null;
}): Promise<WriteResult> {
  return runWrite(["banned-words"], () =>
    api.post("/api/v1/admin/catalog/banned-words", payload),
  );
}

export async function deleteBannedWord(id: number): Promise<WriteResult> {
  return runWrite(["banned-words"], () =>
    api.delete(`/api/v1/admin/catalog/banned-words/${id}`),
  );
}

// Checks a title the way the backend checks listings: whether it would go
// to review, and which banned words caused it. Changes nothing
export async function testBannedWords(
  text: string,
): Promise<ActionResult<{ triggers_review: boolean; words: string[] }>> {
  return runAction(async () => {
    const response = await api.post<
      ApiResponse<{ triggers_review: boolean; words: string[] }>
    >("/api/v1/admin/catalog/banned-words/test", { text });

    return response.data;
  });
}
