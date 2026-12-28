import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import { completePagination } from "@/lib/api/pagination";
import { countryLookup } from "@/lib/country-lookup";
import type {
  ConversationRow,
  ConversationsResponse,
} from "@/types/conversations";

// The API pages by 25, whatever per_page asks for
export const CONVERSATIONS_PAGE_SIZE = 25;

// One page of chats, latest message first, with countries resolved. No
// message text here. `query` comes from conversationsApiQuery
// (components/conversations/search-params). conversations.view
export async function getConversations(query: QueryParams) {
  const [response, countries] = await Promise.all([
    api.get<ConversationsResponse>("/api/v1/admin/conversations", {
      query,
      next: { tags: ["conversations"] },
    }),
    getAllCountries(),
  ]);

  const countryOf = countryLookup(countries);

  const conversations: ConversationRow[] = response.data.data.map((item) => ({
    ...item,
    countryInfo: countryOf(item.country),
  }));

  const pagination = completePagination(
    response.data.meta,
    conversations.length,
    CONVERSATIONS_PAGE_SIZE,
  );

  return { conversations, pagination };
}
