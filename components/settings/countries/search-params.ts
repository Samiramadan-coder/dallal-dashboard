import { createLoader, type inferParserType } from "nuqs/server";

import {
  paginationQuery,
  paginationSearchParams,
} from "@/components/common/data-table/search-params";

// The countries table's URL: ?page=2&per_page=50. No filters yet, and the
// API takes no sort
export const countriesSearchParams = {
  ...paginationSearchParams,
};

export type CountriesSearchParams = inferParserType<
  typeof countriesSearchParams
>;

export const loadCountriesSearchParams = createLoader(countriesSearchParams);

// URL state → GET /api/v1/admin/countries query
export function countriesApiQuery(params: CountriesSearchParams) {
  return { ...paginationQuery(params) };
}
