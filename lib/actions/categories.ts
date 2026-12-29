"use server";

import { updateTag } from "next/cache";

import { runRead, runWrite, type WriteResult } from "@/lib/api/action";
import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type {
  CategoryDetail,
  CategoryType,
  CreateCategoryValues,
  CreateFieldPayload,
  EditFieldValues,
  EditTypeValues,
  Translated,
} from "@/types/categories";
import type { ApiResponse } from "@/types/shared";

// One category with its types and listing fields. A Server Action so the
// open row can load it on demand without the token leaving the server
export async function getCategory(
  id: number,
): Promise<ActionResult<CategoryDetail>> {
  return runRead<CategoryDetail>(`/api/v1/admin/catalog/categories/${id}`);
}

// Updates a category's own data (names, icon, sort order, pricing mode,
// image). Takes FormData since the image is a file; the form builds it with
// toFormData. Its listing fields are saved separately
export async function updateCategory(
  id: number,
  formData: FormData,
): Promise<WriteResult> {
  // PHP only parses multipart bodies on POST, so a real PUT would arrive
  // without the image. Laravel reads `_method` and routes it as PUT
  formData.set("_method", "PUT");
  // The categories list shows the name and sort order
  return runWrite(["categories"], () =>
    api.post(`/api/v1/admin/catalog/categories/${id}`, formData),
  );
}

// Adds a type to a category. Returns the new type when the API sends it
// back, so the form can keep its id
export async function createCategoryType(
  categoryId: number,
  payload: { key: string; name: Translated },
): Promise<ActionResult<{ type?: CategoryType; message?: string }>> {
  return runAction(async () => {
    const response = await api.post<ApiResponse<CategoryType | null>>(
      `/api/v1/admin/catalog/categories/${categoryId}/types`,
      payload,
    );

    // The categories list shows each category's type count
    updateTag("categories");

    return {
      type: response.data?.id ? response.data : undefined,
      message: response.message ?? undefined,
    };
  });
}

// Adds a listing field to a category
export async function createCategoryField(
  payload: CreateFieldPayload,
): Promise<WriteResult> {
  // The categories list shows each category's field count
  return runWrite(["categories"], () =>
    api.post("/api/v1/admin/catalog/fields", payload),
  );
}

// Adds a category; the list refreshes through its tag
export async function createCategory(
  payload: CreateCategoryValues,
): Promise<WriteResult> {
  return runWrite(["categories"], () =>
    api.post("/api/v1/admin/catalog/categories", payload),
  );
}

// Renames a type or turns it on/off
export async function updateCategoryType(
  id: number,
  payload: EditTypeValues,
): Promise<WriteResult> {
  return runWrite([], () =>
    api.put(`/api/v1/admin/catalog/types/${id}`, payload),
  );
}

export async function deleteCategoryType(
  id: number,
  // Why it was deleted, for the audit log
  reason: string,
): Promise<WriteResult> {
  // The categories list shows each category's type count
  return runWrite(["categories"], () =>
    api.delete(`/api/v1/admin/catalog/types/${id}`, { reason }),
  );
}

// Changes a field's label and whether it's required / filterable
export async function updateCategoryField(
  id: number,
  payload: EditFieldValues,
): Promise<WriteResult> {
  return runWrite([], () =>
    api.put(`/api/v1/admin/catalog/fields/${id}`, payload),
  );
}

export async function deleteCategoryField(
  id: number,
  // Why it was deleted, for the audit log
  reason: string,
): Promise<WriteResult> {
  // The categories list shows each category's field count
  return runWrite(["categories"], () =>
    api.delete(`/api/v1/admin/catalog/fields/${id}`, { reason }),
  );
}

// Saves the order of every category, both audiences: ids[0] comes first
export async function reorderCategories(ids: number[]): Promise<WriteResult> {
  return runWrite(["categories"], () =>
    api.put("/api/v1/admin/catalog/categories/order", { ids }),
  );
}

// Saves the order of one category's listing fields: ids[0] comes first
export async function reorderCategoryFields(
  ids: number[],
): Promise<WriteResult> {
  return runWrite([], () =>
    api.put("/api/v1/admin/catalog/fields/order", { ids }),
  );
}
