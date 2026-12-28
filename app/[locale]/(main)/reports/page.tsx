import type { SearchParams } from "nuqs/server";

import { getAdminCountries } from "@/lib/admin";
import { requirePageAccess } from "@/lib/permissions";
import { getAssigneeOptions } from "@/lib/audit-log";
import { getReports } from "@/lib/reports";
import DataPreview from "@/components/reports/data-preview";
import { ReportsFilters } from "@/components/reports/filters";
import {
  hasReportFilters,
  loadReportsSearchParams,
  reportsApiQuery,
} from "@/components/reports/search-params";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // The layout already required reports.view; `can.handle` decides whether
  // Assign / Resolve show
  const [params, { admin, can }] = await Promise.all([
    loadReportsSearchParams(searchParams),
    requirePageAccess("reports"),
  ]);

  const [{ reports, pagination }, countries, assignees] = await Promise.all([
    getReports(reportsApiQuery(params)),
    getAdminCountries(admin),
    can.handle ? getAssigneeOptions() : [],
  ]);

  return (
    <DataPreview
      reports={reports}
      meta={pagination}
      status={params.status}
      filtered={hasReportFilters(params)}
      toolbar={<ReportsFilters countries={countries} />}
      canHandle={can.handle}
      canSanction={admin.permissions.includes("users.sanction")}
      canOpenChat={admin.permissions.includes("conversations.view")}
      adminId={admin.id}
      assignees={assignees}
    />
  );
}
