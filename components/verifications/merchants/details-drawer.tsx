"use client";

import {
  CheckIcon,
  FileQuestionIcon,
  PlayIcon,
  VideoIcon,
  XIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { getStoreApplication } from "@/lib/actions/store-applications";
import { cn } from "@/lib/utils";
import type { Translated } from "@/types/categories";
import type { Locale } from "@/types/shared";
import type {
  StoreApplicationDetail,
  StoreApplicationRow,
} from "@/types/store-applications";
import { Button } from "@/components/ui/button";
import DetailsDrawer from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import { useDetail } from "@/components/reusable/use-detail";
import { merchantDecisionsFor, type MerchantDecision } from "./decisions";
import DrawerBody from "./drawer-body";

// The footer's buttons, in reading order: ask for more, then decide
const FOOTER: {
  decision: MerchantDecision;
  icon: typeof CheckIcon;
  tone: "outline" | "destructive" | "primary";
}[] = [
  { decision: "start_review", icon: PlayIcon, tone: "primary" },
  { decision: "request_document", icon: FileQuestionIcon, tone: "outline" },
  { decision: "request_video_call", icon: VideoIcon, tone: "outline" },
  { decision: "reject", icon: XIcon, tone: "destructive" },
  { decision: "approve", icon: CheckIcon, tone: "primary" },
];

// One merchant application: the store, its licence and VAT, the map pin,
// the documents, the open request and what happened. Opened by the table;
// the row's data shows in the header at once, the rest loads on open
export default function MerchantApplicationDrawer({
  application,
  open,
  onOpenChange,
  canReview,
  categoryNames,
  onDecide,
}: {
  application: StoreApplicationRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // verifications.review: the footer's buttons
  canReview: boolean;
  categoryNames: Record<string, Translated>;
  onDecide: (
    decision: MerchantDecision,
    application: StoreApplicationDetail,
  ) => void;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Verifications.merchants");
  const { status, detail, retry } = useDetail(getStoreApplication, [
    application.id,
  ]);

  const decisions =
    canReview && detail ? merchantDecisionsFor(detail.status) : [];

  return (
    <DetailsDrawer
      size="lg"
      trigger={null}
      open={open}
      onOpenChange={onOpenChange}
      title={application.names[locale] || application.name}
      description={
        <span className="font-mono">
          #{application.id} · {application.user.name}
        </span>
      }
      headerActions={
        <StatusBadge
          status={detail?.status ?? application.status}
          label={detail?.status_label ?? application.status_label}
        />
      }
      status={status}
      onRetry={retry}
      footer={
        detail &&
        decisions.length > 0 &&
        FOOTER.filter(({ decision }) => decisions.includes(decision)).map(
          ({ decision, icon: Icon, tone }) => (
            <Button
              key={decision}
              variant={tone === "primary" ? "default" : "outline"}
              className={cn(
                tone === "destructive" &&
                  "text-destructive hover:text-destructive",
                tone === "primary" &&
                  "bg-secondary text-primary-foreground hover:bg-secondary/90",
              )}
              onClick={() => onDecide(decision, detail)}
            >
              <Icon />
              {t(`${decision}.button`)}
            </Button>
          ),
        )
      }
    >
      {detail && (
        <DrawerBody
          detail={detail}
          row={application}
          categoryNames={categoryNames}
        />
      )}
    </DetailsDrawer>
  );
}
