import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import { completePagination } from "@/lib/api/pagination";
import { countryLookup } from "@/lib/country-lookup";
import type { SupportTicketRow, SupportTicketsResponse } from "@/types/support";

// One page of tickets with countries resolved. `query` comes from
// supportApiQuery (components/support/search-params). support.view
export async function getSupportTickets(query: QueryParams) {
  const [response, countries] = await Promise.all([
    api.get<SupportTicketsResponse>("/api/v1/admin/support/tickets", {
      query,
      next: { tags: ["support"] },
    }),
    getAllCountries(),
  ]);

  const countryOf = countryLookup(countries);

  const tickets: SupportTicketRow[] = response.data.data.map((ticket) => ({
    ...ticket,
    countryInfo: countryOf(ticket.country),
  }));

  const pagination = completePagination(
    response.data.meta,
    tickets.length,
    query.per_page,
  );

  return { tickets, pagination };
}
