import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import { ForbiddenError } from "@/lib/api/errors";
import { completePagination } from "@/lib/api/pagination";
import { getAuditLogAdmins } from "@/lib/audit-log";
import type { ReportRow, ReportsResponse } from "@/types/reports";

// Who a report can be assigned to. Without access to the admins, only
// "me" is offered
export async function getAssigneeOptions() {
  try {
    return await getAuditLogAdmins();
  } catch (error) {
    if (error instanceof ForbiddenError) return [];
    throw error;
  }
}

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

  const byCode = new Map(
    countries.map((country) => [country.code.toUpperCase(), country]),
  );

  const reports: ReportRow[] = response.data.data.map((report) => ({
    ...report,
    countryInfo: report.country
      ? (byCode.get(report.country.toUpperCase()) ?? null)
      : null,
  }));

  const pagination = completePagination(
    response.data.meta,
    reports.length,
    query.per_page,
  );

  return { reports, pagination };
}
