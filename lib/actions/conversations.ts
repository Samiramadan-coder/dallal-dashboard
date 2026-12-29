"use server";

import { runRead } from "@/lib/api/action";
import type { ActionResult } from "@/lib/api/errors";
import type { ConversationDetail } from "@/types/conversations";

// One chat with a page of its messages, for the drawer. Read only: nothing
// is marked read, but the API writes every call to the audit log
// (conversation.viewed). conversations.view
export async function getConversation(
  id: number,
  page = 1,
): Promise<ActionResult<ConversationDetail>> {
  return runRead<ConversationDetail>(`/api/v1/admin/conversations/${id}`, {
    query: { page },
  });
}
