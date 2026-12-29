"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

import { getConversation } from "@/lib/actions/conversations";
import type { ConversationDetail } from "@/types/conversations";
import DetailsDrawer from "@/components/reusable/details-drawer";
import type { ReportSanction } from "@/components/reports/sanctions";
import UserActionDialog from "@/components/users/user-action-dialog";
import { useDetail } from "@/components/reusable/use-detail";
import DrawerBody from "./drawer-body";

// The chat, read only (GET /conversations/{id}). Loaded on open, and every
// load is written to the audit log
export default function ConversationDrawer({
  id,
  open,
  onOpenChange,
  canSanction,
}: {
  id: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // users.sanction
  canSanction: boolean;
}) {
  const t = useTranslations("Conversations");
  const tCommon = useTranslations("Common");
  // Closed, it only animates out: reading it again would be audited
  const { status, detail, retry, reload, setDetail } = useDetail(
    getConversation,
    [id],
    { enabled: open },
  );
  const [loadingMore, setLoadingMore] = useState(false);
  const [sanctioning, setSanctioning] = useState<{
    action: ReportSanction;
    user: { id: number; name: string };
  }>();

  // The next page of messages goes under the ones on screen
  async function loadMore(current: ConversationDetail) {
    setLoadingMore(true);
    const result = await getConversation(
      id,
      current.messages.meta.current_page + 1,
    );
    setLoadingMore(false);
    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return;
    }
    setDetail({
      ...result.data,
      messages: {
        data: [...current.messages.data, ...result.data.messages.data],
        meta: result.data.messages.meta,
      },
    });
  }

  return (
    <>
      <DetailsDrawer
        size="lg"
        trigger={null}
        open={open}
        onOpenChange={onOpenChange}
        title={detail?.subject?.title ?? t("details.title")}
        description={<span className="font-mono">#{id}</span>}
        status={status}
        onRetry={retry}
      >
        {detail && (
          <DrawerBody
            detail={detail}
            loadingMore={loadingMore}
            onLoadMore={() => void loadMore(detail)}
            onSanction={
              canSanction
                ? (action, user) => setSanctioning({ action, user })
                : undefined
            }
          />
        )}
      </DetailsDrawer>

      {canSanction && (
        <UserActionDialog
          action={sanctioning?.action}
          user={sanctioning?.user}
          onOpenChange={(next) => !next && setSanctioning(undefined)}
          onDone={reload}
        />
      )}
    </>
  );
}
