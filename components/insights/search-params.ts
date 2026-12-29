import {
  createLoader,
  parseAsString,
  parseAsStringLiteral,
  type inferParserType,
} from "nuqs/server";

// The URL of the overview, analytics and revenue pages: ?country=AE&range=90d.
// Shared by the server pages (loader) and the header filters (useQueryStates)

// GET /admin/dashboard/{analytics,revenue}?range=. 30d when left out
export const INSIGHT_RANGES = ["7d", "30d", "90d", "12m"] as const;
export type InsightRange = (typeof INSIGHT_RANGES)[number];
export const DEFAULT_RANGE: InsightRange = "30d";

export const insightsSearchParams = {
  // ISO code; none means every country the admin works on
  country: parseAsString,
  range: parseAsStringLiteral(INSIGHT_RANGES).withDefault(DEFAULT_RANGE),
};

export type InsightsSearchParams = inferParserType<typeof insightsSearchParams>;

export const loadInsightsSearchParams = createLoader(insightsSearchParams);

// URL state → the endpoints' query
export function insightsApiQuery(
  params: InsightsSearchParams,
  { range = true }: { range?: boolean } = {},
) {
  return {
    country: params.country ?? undefined,
    range: range ? params.range : undefined,
  };
}
