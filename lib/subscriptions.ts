import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import type { Country } from "@/types/countries";
import type {
  PaymentRow,
  PaymentsResponse,
  PlansResponse,
  SubscriptionRow,
  SubscriptionsResponse,
} from "@/types/subscriptions";

// Matches each row's country code to the country list (flag, name)
function withCountries<T extends { country?: string | null }>(
  rows: T[],
  countries: Country[],
): (T & { countryInfo: Country | null })[] {
  const byCode = new Map(
    countries.map((country) => [country.code.toUpperCase(), country]),
  );
  return rows.map((row) => ({
    ...row,
    countryInfo: row.country
      ? (byCode.get(row.country.toUpperCase()) ?? null)
      : null,
  }));
}

// Every plan with its limits and its prices in the admin's countries
export async function getPlans() {
  const response = await api.get<PlansResponse>("/api/v1/admin/plans", {
    next: { tags: ["plans"] },
  });
  return response.data;
}

// One page of store subscriptions. `query` comes from subscriptionsApiQuery
// (components/subscriptions/search-params)
export async function getSubscriptions(query: QueryParams) {
  const [response, countries] = await Promise.all([
    api.get<SubscriptionsResponse>("/api/v1/admin/subscriptions", {
      query,
      next: { tags: ["subscriptions"] },
    }),
    getAllCountries(),
  ]);

  const subscriptions: SubscriptionRow[] = withCountries(
    response.data.data,
    countries,
  );
  return { subscriptions, pagination: response.data.meta };
}

// One page of payments with their invoice. `query` comes from
// paymentsApiQuery (components/subscriptions/search-params)
export async function getPayments(query: QueryParams) {
  const [response, countries] = await Promise.all([
    api.get<PaymentsResponse>("/api/v1/admin/payments", {
      query,
      next: { tags: ["payments"] },
    }),
    getAllCountries(),
  ]);

  const payments: PaymentRow[] = withCountries(response.data.data, countries);
  return { payments, pagination: response.data.meta };
}
