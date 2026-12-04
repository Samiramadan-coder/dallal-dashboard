"use client";

import { useQueryStates } from "nuqs";
import { useTranslations } from "next-intl";

import FilterTabs from "@/components/common/data-table/filter-tabs";
import {
  MERCHANT_TABS,
  RESET_PAGE,
  merchantsSearchParams,
} from "./search-params";

// Writes ?tab= with shallow: false, so the server page fetches that tab
export default function MerchantTabs() {
  const t = useTranslations("Verifications.merchants.tabs");
  const [{ tab }, setParams] = useQueryStates(merchantsSearchParams, {
    shallow: false,
  });

  return (
    <FilterTabs
      tabs={MERCHANT_TABS.map((value) => ({ value, label: t(value) }))}
      value={tab}
      onValueChange={(value) =>
        void setParams({ tab: value === "new" ? null : value, ...RESET_PAGE })
      }
    />
  );
}
