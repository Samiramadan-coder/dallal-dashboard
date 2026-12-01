import type { SearchParams } from "nuqs/server";
import { getLocale } from "next-intl/server";

import { getAuditLogAdmins, getAuditLogs } from "@/lib/audit-log";
import { hasPermission } from "@/lib/permissions";
import { getRoleLabels } from "@/lib/roles";
import { getAllCountries, getCurrentAdmin } from "@/lib/admin";
import type { Locale } from "@/types/shared";
import DataPreview from "@/components/audit-log/data-preview";
import AuditLogFilters from "@/components/audit-log/filters";
import {
  auditLogApiQuery,
  auditLogFilters,
  hasAuditLogFilters,
  loadAuditLogSearchParams,
} from "@/components/audit-log/search-params";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // Access is checked by the layout
  const [params, locale] = await Promise.all([
    loadAuditLogSearchParams(searchParams),
    getLocale(),
  ]);

  // The admins list needs its own permission; without it the "Admin"
  // filter is hidden. Cached since the layout fetched it
  const me = await getCurrentAdmin();
  const canListAdmins = hasPermission(me.permissions, "admins.view");

  // Countries and role labels name the ids and slugs in the snapshots;
  // without the permission to list them they come back empty
  const [{ logs, pagination }, admins, countries, roleLabels] =
    await Promise.all([
      getAuditLogs(auditLogApiQuery(params)),
      canListAdmins ? getAuditLogAdmins() : null,
      getAllCountries(),
      getRoleLabels(locale as Locale),
    ]);

  return (
    <DataPreview
      logs={logs}
      meta={pagination}
      filtered={hasAuditLogFilters(auditLogFilters(params))}
      toolbar={<AuditLogFilters admins={admins} countries={countries} />}
      permissions={me.permissions}
      countries={countries}
      roleLabels={roleLabels}
    />
  );
}
