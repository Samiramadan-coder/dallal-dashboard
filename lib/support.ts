import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import { completePagination } from "@/lib/api/pagination";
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

  const byCode = new Map(
    countries.map((country) => [country.code.toUpperCase(), country]),
  );

  const tickets: SupportTicketRow[] = response.data.data.map((ticket) => ({
    ...ticket,
    countryInfo: ticket.country
      ? (byCode.get(ticket.country.toUpperCase()) ?? null)
      : null,
  }));

  const pagination = completePagination(
    response.data.meta,
    tickets.length,
    query.per_page,
  );

  return { tickets, pagination };
}
