"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { ApiResponse } from "@/types/shared";

// Creates a country, or updates it when `id` is given. Takes FormData since
// the flag is a file; the form builds it with toFormData
export async function saveCountry(
  formData: FormData,
  id?: number,
): Promise<ActionResult<{ message?: string }>> {
  return runAction(async () => {
    // PHP only parses multipart bodies on POST, so a real PUT would arrive
    // empty ("name is required"). Laravel reads `_method` and routes it as PUT
    if (id) formData.set("_method", "PUT");

    const response = await api.post<ApiResponse<unknown>>(
      id ? `/api/v1/admin/countries/${id}` : "/api/v1/admin/countries",
      formData,
    );

    updateTag("countries");

    return { message: response.message ?? undefined };
  });
}

// Sets one country's VAT from the settings table's inline input
export async function updateCountryVat(
  id: number,
  vatRate: number,
): Promise<ActionResult<{ message?: string }>> {
  return runAction(async () => {
    const response = await api.put<ApiResponse<unknown>>(
      `/api/v1/admin/countries/${id}`,
      { vat_rate: vatRate },
    );

    updateTag("countries");

    return { message: response.message ?? undefined };
  });
}

export async function deleteCountry(
  id: number,
  // Why it was deleted, for the audit log
  reason: string,
): Promise<ActionResult<{ message?: string }>> {
  return runAction(async () => {
    const response = await api.delete<ApiResponse<unknown> | undefined>(
      `/api/v1/admin/countries/${id}`,
      { reason },
    );

    updateTag("countries");

    return { message: response?.message ?? undefined };
  });
}

// Sets which of a country's ID types are enabled: the keys sent are on,
// every other type is off, e.g. { id_types: ["national_id", "iqama"] }
export async function updateCountryIdTypes(
  id: number,
  enabledKeys: string[],
): Promise<ActionResult<{ message?: string }>> {
  return runAction(async () => {
    const response = await api.put<ApiResponse<unknown>>(
      `/api/v1/admin/countries/${id}/id-types`,
      { id_types: enabledKeys },
    );

    updateTag("id-types");

    return { message: response.message ?? undefined };
  });
}
