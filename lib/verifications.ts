import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import type {
  VerificationRow,
  VerificationsResponse,
} from "@/types/verifications";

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
