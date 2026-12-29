"use client";

import { MessagesSquareIcon, StoreIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import type {
  SellRequestDeal,
  SellRequestOffer,
  SellRequestRecipient,
} from "@/types/sell-requests";
import { Button } from "@/components/ui/button";
import {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
  DrawerHint,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import Dash from "@/components/reusable/dash";
import DateText from "@/components/reusable/date-text";

// The offer the seller chose: store, amounts, appointment and where it stands
export function Deal({
  deal,
  canOpenChat,
}: {
  deal: SellRequestDeal;
  canOpenChat: boolean;
}) {
  const t = useTranslations("SellRequests.details");
  const appointment = deal.appointment;
  const change = deal.price_change;

  return (
    <Section title={t("deal")}>
      <DrawerDetails>
        <Detail label={t("dealStore")}>{deal.store?.name ?? <Dash />}</Detail>
        <Detail label={t("dealStatus")}>
          <StatusBadge status={deal.status} label={deal.status_label} />
        </Detail>
        <Detail label={t("acceptedAmount")}>
          {deal.offer_amount?.formatted ?? <Dash />}
        </Detail>
        <Detail label={t("finalPrice")}>
          {deal.final_amount?.formatted ?? <Dash />}
        </Detail>
        {change &&
          change.difference &&
          Number(change.difference.amount) > 0 && (
            <Detail label={t("priceChange")} className="col-span-2">
              <span className="tabular-nums">
                {change.lowered ? "−" : "+"}
                {change.difference.formatted}
                {change.percent !== null && ` (${change.percent}%)`}
              </span>
              {change.reason_label && (
                <span className="text-muted-foreground">
                  {" "}
                  · {change.reason_label}
                </span>
              )}
            </Detail>
          )}
        <Detail label={t("appointment")} className="col-span-2">
          {appointment ? (
            <span className="flex flex-col gap-0.5">
              <span>
                <DateText value={appointment.at} />
              </span>
              <span className="text-xs text-muted-foreground">
                {[appointment.branch?.address, appointment.note]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </span>
          ) : (
            <Dash />
          )}
        </Detail>
        {deal.cancel_reason && (
          <Detail label={t("cancelReason")} className="col-span-2">
            {deal.cancel_reason}
          </Detail>
        )}
        <Detail label={t("purchasedAt")}>
          <DateText value={deal.purchased_at} />
        </Detail>
        <Detail label={t("completedAt")}>
          <DateText value={deal.completed_at} />
        </Detail>
      </DrawerDetails>
      {canOpenChat && deal.chat_thread_id && (
        <div>
          <Button asChild variant="outline" size="sm">
            <Link href={`/conversations?thread=${deal.chat_thread_id}`}>
              <MessagesSquareIcon />
              {t("openChat")}
            </Link>
          </Button>
        </div>
      )}
    </Section>
  );
}

// Every store the request reached, and when each could see it: VIP stores
// first (the head start)
export function Recipients({
  recipients,
}: {
  recipients: SellRequestRecipient[];
}) {
  const t = useTranslations("SellRequests.details");

  return (
    <Section title={t("recipients")}>
      {recipients.length === 0 ? (
        <DrawerHint>{t("noRecipients")}</DrawerHint>
      ) : (
        <ul className="flex flex-col gap-2">
          {recipients.map((recipient) => (
            <li
              key={recipient.store.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2"
            >
              <span className="flex min-w-0 items-center gap-2 text-[13px] font-medium text-foreground">
                <StoreIcon aria-hidden className="size-3.5 shrink-0" />
                <span className="truncate">{recipient.store.name}</span>
                {recipient.widened && (
                  <StatusBadge status="pending" label={t("widenedBadge")} />
                )}
              </span>
              <span className="flex flex-col items-end gap-0.5 text-[11px] text-muted-foreground">
                <span>
                  {t("visibleFrom")}:{" "}
                  <DateText value={recipient.visible_from} />
                </span>
                <span>
                  {t("notifiedAt")}: <DateText value={recipient.notified_at} />
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

// The stores' offers: amount, note and where each one stands
export function Offers({ offers }: { offers: SellRequestOffer[] }) {
  const t = useTranslations("SellRequests.details");

  return (
    <Section title={t("offersList")}>
      {offers.length === 0 ? (
        <DrawerHint>{t("noOffers")}</DrawerHint>
      ) : (
        <ul className="flex flex-col gap-2">
          {offers.map((offer) => (
            <li
              key={offer.id}
              className="flex flex-col gap-1.5 rounded-lg border border-border px-3 py-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[13px] font-medium text-foreground">
                  {offer.store.name}
                </span>
                <StatusBadge status={offer.status} label={offer.status_label} />
              </div>
              <span className="text-sm font-semibold text-foreground tabular-nums">
                {offer.amount.formatted}
              </span>
              {offer.note && (
                <p className="text-xs leading-relaxed text-pretty text-muted-foreground">
                  {offer.note}
                </p>
              )}
              <span className="text-[11px] text-muted-foreground">
                <DateText value={offer.sent_at} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
