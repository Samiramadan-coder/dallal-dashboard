import {
  createLoader,
  parseAsInteger,
  parseAsStringLiteral,
  type inferParserType,
} from "nuqs/server";

import {
  paginationQuery,
  paginationSearchParams,
} from "@/components/common/data-table/search-params";

// The verifications table's URL: ?tab=approved&page=2. Shared by the server
// page (loader) and the client tabs (useQueryStates)

// GET /api/v1/admin/verifications?tab=; anything else is a 422.
// needs_review is the API's default: the manual review queue;
// waiting_on_user holds the ones sent back for a document or a video call
// (DH-132). In the spec's order; "auto_approved" has no API yet
// ("approved" mixes automatic and admin approvals). Merchant applications
// have their own page (/verifications/merchants)
export const VERIFICATION_TABS = [
  "needs_review",
  "waiting_on_user",
  "approved",
  "rejected",
  "duplicates",
  "expiring",
  "revoked",
  "all",
] as const;
export type VerificationTab = (typeof VERIFICATION_TABS)[number];

// Spread into a tab change: a new tab starts from page 1
export const RESET_PAGE = { page: null } as const;

export const verificationsSearchParams = {
  tab: parseAsStringLiteral(VERIFICATION_TABS).withDefault("needs_review"),
  // ?id=42 opens that verification's drawer, whatever the tab (a link from
  // the users drawer). Not sent to the list endpoint
  id: parseAsInteger,
  ...paginationSearchParams,
};

export type VerificationsSearchParams = inferParserType<
  typeof verificationsSearchParams
>;

export const loadVerificationsSearchParams = createLoader(
  verificationsSearchParams,
);

// URL state → GET /api/v1/admin/verifications query. The API sorts on its
// own (oldest waiting first in the queue) and takes no sort params
export function verificationsApiQuery(params: VerificationsSearchParams) {
  return {
    tab: params.tab,
    ...paginationQuery(params),
  };
}
