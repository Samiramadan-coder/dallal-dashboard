import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import { completePagination } from "@/lib/api/pagination";
import { countryLookup } from "@/lib/country-lookup";
import type { ReportRow, ReportsResponse } from "@/types/reports";

// One page of reports, oldest first, with countries resolved. `query` comes
// from reportsApiQuery (components/reports/search-params). reports.view
export async function getReports(query: QueryParams) {
  const [response, countries] = await Promise.all([
    api.get<ReportsResponse>("/api/v1/admin/reports", {
      query,
      next: { tags: ["reports"] },
    }),
    getAllCountries(),
  ]);

  const countryOf = countryLookup(countries);

  const reports: ReportRow[] = response.data.data.map((report) => ({
    ...report,
    countryInfo: countryOf(report.country),
  }));

  const pagination = completePagination(
    response.data.meta,
    reports.length,
    query.per_page,
  );

  return { reports, pagination };
}
