import type { SearchParams } from "nuqs/server";

import { getAdminCountries } from "@/lib/admin";
import { getConversations } from "@/lib/conversations";
import { hasPermission, requirePageAccess } from "@/lib/permissions";
import DataPreview from "@/components/conversations/data-preview";
import { ConversationsFilters } from "@/components/conversations/filters";
import {
  conversationsApiQuery,
  hasConversationFilters,
  loadConversationsSearchParams,
} from "@/components/conversations/search-params";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [params, { admin }] = await Promise.all([
    loadConversationsSearchParams(searchParams),
    requirePageAccess("conversations"),
  ]);

  const [{ conversations, pagination }, countries] = await Promise.all([
    getConversations(conversationsApiQuery(params)),
    getAdminCountries(admin),
  ]);

  return (
    <DataPreview
      conversations={conversations}
      meta={pagination}
      filtered={hasConversationFilters(params)}
      toolbar={<ConversationsFilters countries={countries} />}
      canSanction={hasPermission(admin.permissions, "users.sanction")}
    />
  );
}
