import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { ForbiddenError } from "@/lib/api/errors";
import type {
  DashboardAnalytics,
  DashboardOverview,
  DashboardRevenue,
} from "@/types/dashboard";

// The three admin dashboards. `query` comes from insightsApiQuery
// (components/insights/search-params). Each is null when the API refuses:
// the role can't read it, or the country is outside the admin's scope
// (403 country_scope)
async function getDashboard<T>(
  path: string,
  query: QueryParams,
): Promise<T | null> {
  try {
    const response = await api.get<{ data: T }>(
      `/api/v1/admin/dashboard/${path}`,
      { query },
    );
    return response.data;
  } catch (error) {
    if (error instanceof ForbiddenError) return null;
    throw error;
  }
}

// Review queues and today's numbers. Any admin who reads one of the queues
export const getDashboardOverview = (query: QueryParams) =>
  getDashboard<DashboardOverview>("overview", query);

// Funnels and breakdowns for the period
export const getDashboardAnalytics = (query: QueryParams) =>
  getDashboard<DashboardAnalytics>("analytics", query);

// MRR, plans, boosts, refunds and VAT for the period. revenue.view
export const getDashboardRevenue = (query: QueryParams) =>
  getDashboard<DashboardRevenue>("revenue", query);
