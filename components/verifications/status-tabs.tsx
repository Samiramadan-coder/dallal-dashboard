"use client";

import { useQueryStates } from "nuqs";
import { useTranslations } from "next-intl";

import FilterTabs from "@/components/common/data-table/filter-tabs";
import {
  RESET_PAGE,
  VERIFICATION_TABS,
  verificationsSearchParams,
} from "./search-params";

// Writes ?tab= with shallow: false, so the server page fetches that tab
export default function VerificationsTabs() {
  const t = useTranslations("Verifications.tabs");
  const [{ tab }, setParams] = useQueryStates(verificationsSearchParams, {
    shallow: false,
  });

  return (
    <FilterTabs
      tabs={VERIFICATION_TABS.map((value) => ({ value, label: t(value) }))}
      value={tab}
      onValueChange={(value) =>
        void setParams({
          tab: value === "needs_review" ? null : value,
          ...RESET_PAGE,
        })
      }
    />
  );
}
