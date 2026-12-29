import type { SearchParams } from "nuqs/server";

import { getAssigneeOptions } from "@/lib/audit-log";
import { requirePageAccess } from "@/lib/permissions";
import { getSupportTickets } from "@/lib/support";
import DataPreview from "@/components/support/data-preview";
import { SupportFilters } from "@/components/support/filters";
import {
  hasSupportFilters,
  loadSupportSearchParams,
  supportApiQuery,
} from "@/components/support/search-params";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // The layout already required support.view; `can.reply` decides whether
  // Reply / Assign / Close show
  const [params, { admin, can }] = await Promise.all([
    loadSupportSearchParams(searchParams),
    requirePageAccess("support"),
  ]);

  const [{ tickets, pagination }, assignees] = await Promise.all([
    getSupportTickets(supportApiQuery(params)),
    can.reply ? getAssigneeOptions() : [],
  ]);

  return (
    <DataPreview
      tickets={tickets}
      meta={pagination}
      status={params.status}
      filtered={hasSupportFilters(params)}
      toolbar={<SupportFilters />}
      canReply={can.reply}
      canLiftSanction={admin.permissions.includes("users.sanction")}
      adminId={admin.id}
      assignees={assignees}
    />
  );
}
