import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { ForbiddenError, NotFoundError } from "@/lib/api/errors";
import { getAllCountries } from "@/lib/admin";
import type { ApiResponse } from "@/types/shared";
import type {
  VerificationDetail,
  VerificationRow,
  VerificationsResponse,
} from "@/types/verifications";

// One verification as a row, for a ?id= link; null when it doesn't exist
// (or is outside the admin's countries, which the API answers 404 or 403)
export async function getLinkedVerification(
  id: number,
): Promise<VerificationRow | null> {
  try {
    const [response, countries] = await Promise.all([
      api.get<ApiResponse<VerificationDetail>>(
        `/api/v1/admin/verifications/${id}`,
      ),
      getAllCountries(),
    ]);
    const item = response.data;
    return {
      ...item,
      countryInfo:
        countries.find(
          (country) =>
            country.code.toUpperCase() === item.country.toUpperCase(),
        ) ?? null,
    };
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ForbiddenError) {
      return null;
    }
    throw error;
  }
}

// One page of a verifications tab, with countries resolved. `query` comes
// from verificationsApiQuery (components/verifications/search-params)
export async function getVerifications(query: QueryParams) {
  const [response, countries] = await Promise.all([
    api.get<VerificationsResponse>("/api/v1/admin/verifications", {
      query,
      next: { tags: ["verifications"] },
    }),
    getAllCountries(),
  ]);

  const byCode = new Map(
    countries.map((country) => [country.code.toUpperCase(), country]),
  );

  const verifications: VerificationRow[] = response.data.data.map((item) => ({
    ...item,
    countryInfo: byCode.get(item.country.toUpperCase()) ?? null,
  }));

  return { verifications, pagination: response.data.meta };
}
