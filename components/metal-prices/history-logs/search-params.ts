import { createLoader, parseAsStringLiteral } from "nuqs/server";

import { paginationSearchParams } from "@/components/common/data-table/search-params";
import { PRICE_LOG_VIEWS } from "@/types/metal-prices";

// ?view=reviews&page=2. Shared by the server page (loader) and the tabs
export const priceLogSearchParams = {
  view: parseAsStringLiteral(PRICE_LOG_VIEWS).withDefault("overrides"),
  ...paginationSearchParams,
};

export const loadPriceLogSearchParams = createLoader(priceLogSearchParams);
