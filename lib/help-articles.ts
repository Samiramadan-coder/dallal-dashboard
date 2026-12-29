import "server-only";

import { api } from "@/lib/api/client";
import type { ApiResponse } from "@/types/shared";
import type { HelpArticle } from "@/types/help-articles";

// Published articles and drafts. catalog.view
export async function getHelpArticles() {
  const response = await api.get<ApiResponse<HelpArticle[]>>(
    "/api/v1/admin/help-articles",
    { next: { tags: ["help-articles"] } },
  );

  return response.data;
}
