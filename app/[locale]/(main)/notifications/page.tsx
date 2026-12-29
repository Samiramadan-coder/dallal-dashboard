import type { SearchParams } from "nuqs/server";

import { getAdminCountries } from "@/lib/admin";
import { getBroadcasts, getNotificationTemplates } from "@/lib/notifications";
import { hasPermission, requirePageAccess } from "@/lib/permissions";
import { getPlans } from "@/lib/subscriptions";
import ComposeDialog from "@/components/notifications/compose-dialog";
import { NotificationsFilters } from "@/components/notifications/filters";
import MessagesTable from "@/components/notifications/messages-table";
import {
  broadcastsApiQuery,
  hasNotificationFilters,
  loadNotificationsSearchParams,
} from "@/components/notifications/search-params";
import TemplatesTable from "@/components/notifications/templates-table";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [params, { admin }] = await Promise.all([
    loadNotificationsSearchParams(searchParams),
    requirePageAccess("notifications"),
  ]);
  const canSend = hasPermission(admin.permissions, "notifications.send");

  if (params.view === "templates") {
    const templates = await getNotificationTemplates({
      category: params.category ?? undefined,
    });

    return (
      <TemplatesTable
        templates={templates}
        toolbar={<NotificationsFilters countries={[]} />}
        canEdit={hasPermission(admin.permissions, "notifications.edit")}
      />
    );
  }

  const [{ broadcasts, pagination }, countries, plans] = await Promise.all([
    getBroadcasts(broadcastsApiQuery(params)),
    getAdminCountries(admin),
    canSend ? getPlans() : [],
  ]);

  return (
    <MessagesTable
      broadcasts={broadcasts}
      meta={pagination}
      filtered={hasNotificationFilters(params)}
      toolbar={<NotificationsFilters countries={countries} />}
      compose={
        canSend ? (
          <ComposeDialog countries={countries} plans={plans} />
        ) : undefined
      }
      canSend={canSend}
    />
  );
}
