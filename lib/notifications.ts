import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import { completePagination } from "@/lib/api/pagination";
import type {
  BroadcastRow,
  BroadcastsResponse,
  NotificationTemplate,
} from "@/types/notifications";
import type { ApiResponse } from "@/types/shared";

// The API pages by 25, whatever per_page asks for
export const BROADCASTS_PAGE_SIZE = 25;

// Sent and scheduled messages, newest first. notifications.view
export async function getBroadcasts(query: QueryParams) {
  const [response, countries] = await Promise.all([
    api.get<BroadcastsResponse>("/api/v1/admin/notifications/broadcasts", {
      query,
      next: { tags: ["broadcasts"] },
    }),
    getAllCountries(),
  ]);

  const byCode = new Map(
    countries.map((country) => [country.code.toUpperCase(), country]),
  );

  const broadcasts: BroadcastRow[] = response.data.data.map((item) => ({
    ...item,
    countryInfo: byCode.get(item.country?.toUpperCase() ?? "") ?? null,
  }));

  return {
    broadcasts,
    pagination: completePagination(
      response.data.meta,
      broadcasts.length,
      BROADCASTS_PAGE_SIZE,
    ),
  };
}

// Every automatic message at once: the API doesn't page them
export async function getNotificationTemplates(query: QueryParams) {
  const response = await api.get<ApiResponse<NotificationTemplate[]>>(
    "/api/v1/admin/notifications/templates",
    { query, next: { tags: ["notification-templates"] } },
  );
  return response.data;
}
