import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { completePagination } from "@/lib/api/pagination";
import { getAllCountries } from "@/lib/admin";
import type { Country } from "@/types/countries";
import type {
  BoostPricesResponse,
  PaymentRow,
  PaymentsResponse,
  PlansResponse,
  SubscriptionRow,
  SubscriptionsResponse,
  SubscriptionStore,
} from "@/types/subscriptions";
import type { IapPriceSync, IapProductsResponse } from "@/types/iap";
import type { ApiResponse } from "@/types/shared";

// Matches each row's country code to the country list (flag, name). The
// row's own country, else its store's
function withCountries<
  T extends { country?: string | null; store?: SubscriptionStore | null },
>(rows: T[], countries: Country[]): (T & { countryInfo: Country | null })[] {
  const byCode = new Map(
    countries.map((country) => [country.code.toUpperCase(), country]),
  );
  return rows.map((row) => {
    const code = row.country || row.store?.country || null;
    return {
      ...row,
      country: code,
      countryInfo: code ? (byCode.get(code.toUpperCase()) ?? null) : null,
    };
  });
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
  const pagination = completePagination(
    response.data.meta,
    subscriptions.length,
    query.per_page,
  );
  return { subscriptions, pagination };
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
  const pagination = completePagination(
    response.data.meta,
    payments.length,
    query.per_page,
  );
  return { payments, pagination };
}

// Bump, featured and pinned prices in the admin's countries
export async function getBoostPrices() {
  const response = await api.get<BoostPricesResponse>(
    "/api/v1/admin/boost-prices",
    { next: { tags: ["boost-prices"] } },
  );
  return response.data;
}

// App Store and Google Play products, and whether the API can reach them
export async function getIapProducts() {
  const response = await api.get<IapProductsResponse>(
    "/api/v1/admin/iap/products",
    { next: { tags: ["iap-products"] } },
  );
  return response.data;
}

// The last price sent for each product in each country
export async function getIapPriceSyncs() {
  const response = await api.get<ApiResponse<IapPriceSync[]>>(
    "/api/v1/admin/iap/price-syncs",
    { next: { tags: ["iap-price-syncs"] } },
  );
  return response.data;
}
