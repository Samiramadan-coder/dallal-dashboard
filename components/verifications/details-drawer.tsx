"use client";

import {
  CheckIcon,
  FileQuestionIcon,
  ShieldOffIcon,
  VideoIcon,
  XIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { getVerification } from "@/lib/actions/verifications";
import type {
  VerificationDetail,
  VerificationRow,
} from "@/types/verifications";
import { Button } from "@/components/ui/button";
import DetailsDrawer from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import { useDetail } from "@/components/reusable/use-detail";
import { decisionsFor, type Decision } from "./decisions";
import DrawerBody from "./drawer-body";

// One verification: who, the ID's data, the provider's checks, the document
// images and the decision. Opened by the table (row click or ⋯ menu); the
// row's data shows in the header at once, the rest loads on open
export default function VerificationDetailsDrawer({
  verification,
  open,
  onOpenChange,
  canReview,
  onDecide,
}: {
  verification: VerificationRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // verifications.review: the footer's decision buttons
  canReview: boolean;
  onDecide: (decision: Decision, verification: VerificationDetail) => void;
}) {
  const t = useTranslations("Verifications.details");
  const tDecisions = useTranslations("Verifications");
  const { status, detail, retry } = useDetail(getVerification, [
    verification.id,
  ]);

  const decisions =
    canReview && detail ? decisionsFor(detail.status) : ([] as Decision[]);

  return (
    <DetailsDrawer
      size="lg"
      trigger={null}
      open={open}
      onOpenChange={onOpenChange}
      title={verification.user.name}
      description={
        <span className="font-mono">
          #{verification.id} · {t("user")} #{verification.user.id}
        </span>
      }
      headerActions={
        <StatusBadge
          status={detail?.status ?? verification.status}
          label={detail?.status_label ?? verification.status_label}
        />
      }
      status={status}
      onRetry={retry}
      footer={
        detail &&
        decisions.length > 0 && (
          <>
            {decisions.includes("request_document") && (
              <Button
                variant="outline"
                onClick={() => onDecide("request_document", detail)}
              >
                <FileQuestionIcon />
                {tDecisions("request_document.button")}
              </Button>
            )}
            {decisions.includes("request_video_call") && (
              <Button
                variant="outline"
                onClick={() => onDecide("request_video_call", detail)}
              >
                <VideoIcon />
                {tDecisions("request_video_call.button")}
              </Button>
            )}
            {decisions.includes("reject") && (
              <Button
                variant="outline"
                className="text-destructive hover:text-destructive"
                onClick={() => onDecide("reject", detail)}
              >
                <XIcon />
                {tDecisions("reject.button")}
              </Button>
            )}
            {decisions.includes("revoke") && (
              <Button
                variant="outline"
                className="text-destructive hover:text-destructive"
                onClick={() => onDecide("revoke", detail)}
              >
                <ShieldOffIcon />
                {tDecisions("revoke.button")}
              </Button>
            )}
            {decisions.includes("approve") && (
              <Button
                className="bg-secondary text-primary-foreground hover:bg-secondary/90"
                onClick={() => onDecide("approve", detail)}
              >
                <CheckIcon />
                {tDecisions("approve.button")}
              </Button>
            )}
          </>
        )
      }
    >
      {detail && <DrawerBody detail={detail} row={verification} />}
    </DetailsDrawer>
  );
}
