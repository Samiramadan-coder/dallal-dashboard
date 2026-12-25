import type { BillingCycle, BoostKind, Money } from "./subscriptions";
import type { ApiResponse } from "./shared";

// App Store and Google Play (DH-153). Read with subscriptions.view, linked
// with subscriptions.edit by admins of every country

export const IAP_PLATFORMS = ["apple", "google"] as const;
export type IapPlatform = (typeof IAP_PLATFORMS)[number];

export const IAP_ITEMS = ["plan", "boost"] as const;
export type IapItem = (typeof IAP_ITEMS)[number];

// A store product and what it sells: a plan for one cycle, or a boost
export type IapProduct = {
  id: number;
  platform: IapPlatform | (string & {});
  platform_label: string;
  // The id in App Store Connect / Google Play Console
  product_id: string;
  // Google Play only: the subscription's base plan
  base_plan_id: string | null;
  item: IapItem | (string & {});
  item_label: string;
  plan: string | null;
  plan_name: string | null;
  cycle: BillingCycle | (string & {}) | null;
  cycle_label: string | null;
  boost_kind: BoostKind | (string & {}) | null;
  boost_kind_label: string | null;
  // "plan.gold.monthly", "boost.featured"
  sku: string;
  is_active: boolean;
  updated_at: string;
};

type PlatformConfig = { purchases: boolean; prices: boolean };

// GET /admin/iap/products
export type IapProducts = {
  products: IapProduct[];
  // Where each store sends its server notifications
  notification_urls: Record<IapPlatform, string>;
  // Whether the API has the store's keys, to check purchases and to send
  // prices
  configured: Record<IapPlatform, PlatformConfig>;
};

export type IapProductsResponse = ApiResponse<IapProducts>;

export const IAP_SYNC_STATUSES = [
  "pending",
  "synced",
  "no_price_point",
  "not_configured",
  "not_mapped",
  "failed",
] as const;

// GET /admin/iap/price-syncs: the last price sent for one product in one
// country
export type IapPriceSync = {
  id: number;
  platform: IapPlatform | (string & {});
  platform_label: string;
  sku: string;
  product_id: string | null;
  base_plan_id: string | null;
  // Country code
  country: string;
  country_id: number;
  amount: Money;
  status: (typeof IAP_SYNC_STATUSES)[number] | (string & {});
  status_label: string;
  // For the admin, in the request language
  message?: string | null;
  // What the store answered
  store_message?: string | null;
  store_price_ref: string | null;
  // no_price_point: the App Store prices on either side
  nearest: { lower: Money | null; higher: Money | null } | null;
  requested_at: string;
  synced_at: string | null;
};

export type IapProductInput = {
  platform: IapPlatform;
  product_id: string;
  base_plan_id?: string | null;
  item: IapItem;
  plan?: string;
  cycle?: BillingCycle;
  boost_kind?: BoostKind;
  is_active?: boolean;
};
