import "server-only";

import { api } from "@/lib/api/client";
import { ForbiddenError } from "@/lib/api/errors";
import type { Category, Translated } from "@/types/categories";
import type { ApiResponse } from "@/types/shared";

// Every category, both audiences, unpaginated
export async function getCategories() {
  const response = await api.get<ApiResponse<Category[]>>(
    "/api/v1/admin/catalog/categories",
    { next: { tags: ["categories"] } },
  );

  return [...response.data].sort((a, b) => a.sort - b.sort);
}

// Category names by key ("gold_jewellery" → { ar, en }), to label the keys
// other endpoints send. Empty when the admin can't read the catalog
export async function getCategoryNames(): Promise<Record<string, Translated>> {
  try {
    const categories = await getCategories();
    return Object.fromEntries(
      categories.map((category) => [category.key, category.name]),
    );
  } catch (error) {
    if (error instanceof ForbiddenError) return {};
    throw error;
  }
}
