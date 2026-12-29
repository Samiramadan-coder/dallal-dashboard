"use client";

import { useTranslations } from "next-intl";

import FilterTabs from "@/components/common/data-table/filter-tabs";
import { RESET_PAGE } from "@/components/common/data-table/search-params";
import { useUrlParams } from "@/components/common/data-table/use-url-params";
import { VERIFICATION_TABS, verificationsSearchParams } from "./search-params";

// Writes ?tab=, so the server page fetches that tab
export default function VerificationsTabs() {
  const t = useTranslations("Verifications.tabs");
  const [{ tab }, setParams] = useUrlParams(verificationsSearchParams);

  return (
    <FilterTabs
      tabs={VERIFICATION_TABS.map((value) => ({ value, label: t(value) }))}
      value={tab}
      onValueChange={(value) => void setParams({ tab: value, ...RESET_PAGE })}
    />
  );
}
