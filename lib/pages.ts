import "server-only";

import { api } from "@/lib/api/client";
import type { ApiResponse } from "@/types/shared";
import type { StaticPage } from "@/types/pages";

// Every static page, both languages, the general and country versions.
// catalog.view
export async function getStaticPages() {
  const response = await api.get<ApiResponse<StaticPage[]>>(
    "/api/v1/admin/pages",
    { next: { tags: ["pages"] } },
  );

  return response.data;
}
