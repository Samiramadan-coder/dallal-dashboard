"use server";

import { updateTag } from "next/cache";

import { api } from "@/lib/api/client";
import { getCurrentAdmin } from "@/lib/admin";
import { getMetalSources } from "@/lib/metal-prices";
import { hasPermission } from "@/lib/permissions";
import { runAction, type ActionResult } from "@/lib/api/errors";
import { getCountryCities, getCountryIdTypes } from "@/lib/countries";
import type { Country, ReadinessItem } from "@/types/countries";
import type { ApiResponse } from "@/types/shared";

// The activate dialog's checklist, loaded each time it opens so it shows
// the latest cities and ID types. A check that fails reads as "unknown"
// instead of failing the whole list
export async function getCountryReadiness(
  country: Pick<Country, "id" | "gold_price_source_id" | "terms_page_id">,
): Promise<ActionResult<ReadinessItem[]>> {
  return runAction(async () => {
    const admin = await getCurrentAdmin();
    const sourceId = country.gold_price_source_id;
    // GET /metal-sources needs metal_prices.view; without it an assigned
    // source counts as ready, since its feed can't be checked
    const canReadSources = hasPermission(
      admin.permissions,
      "metal_prices.view",
    );

    const [cities, idTypes, sources] = await Promise.allSettled([
      getCountryCities(country.id),
      getCountryIdTypes(country.id),
      sourceId != null && canReadSources
        ? getMetalSources()
        : Promise.resolve(null),
    ]);

    let goldPrices: ReadinessItem;
    if (sourceId == null) {
      goldPrices = { key: "goldPrices", state: "missing" };
    } else if (sources.status === "rejected") {
      goldPrices = { key: "goldPrices", state: "unknown" };
    } else if (sources.value === null) {
      goldPrices = { key: "goldPrices", state: "ready" };
    } else {
      const source = sources.value.sources.find((s) => s.id === sourceId);
      const name = source && (source.reference_name || source.type_label);
      goldPrices = !source
        ? // Assigned, but the source no longer exists
          { key: "goldPrices", state: "missing" }
        : source.last_fetched_at === null && source.overrides.length === 0
          ? {
              key: "goldPrices",
              state: "missing",
              reason: "noPrices",
              source: name,
            }
          : { key: "goldPrices", state: "ready", source: name };
    }

    // Ready with at least one; `count` is undefined when the list failed
    const counted = (
      key: "cities" | "idTypes",
      count: number | undefined,
    ): ReadinessItem =>
      count === undefined
        ? { key, state: "unknown" }
        : { key, state: count > 0 ? "ready" : "missing", count };

    return [
      goldPrices,
      // Only active cities and enabled ID types are offered to users
      counted(
        "cities",
        cities.status === "fulfilled"
          ? cities.value.filter((city) => city.is_active).length
          : undefined,
      ),
      counted(
        "idTypes",
        idTypes.status === "fulfilled"
          ? idTypes.value.filter((type) => type.enabled).length
          : undefined,
      ),
      {
        key: "terms",
        state: country.terms_page_id != null ? "ready" : "missing",
      },
    ];
  });
}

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
