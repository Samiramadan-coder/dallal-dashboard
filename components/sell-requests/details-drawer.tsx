"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ExternalLinkIcon, MessagesSquareIcon, StoreIcon } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { getSellRequest } from "@/lib/actions/sell-requests";
import type { Locale } from "@/types/shared";
import type {
  SellRequest,
  SellRequestDeal,
  SellRequestOffer,
  SellRequestRecipient,
  SellRequestRow,
} from "@/types/sell-requests";
import { Button } from "@/components/ui/button";
import DetailsDrawer, {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
  DrawerTimeline,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import { useVerificationLabels } from "@/components/verifications/use-verification-labels";
import { USER_ACTION_ICONS } from "@/components/users/user-action-dialog";
import {
  SELL_REQUEST_ACTION_ICONS,
  type SellRequestAction,
} from "./action-dialog";
import { Flags } from "./cells";

type State =
  | { status: "loading" }
  | { status: "ready"; detail: SellRequest }
  | { status: "error" };

const DATE_TIME = {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
} as const;

// The states an admin can still close: open, or a chosen offer's deal
const CLOSABLE = ["open", "offer_chosen"];

// Loaded on open (GET /sell-requests/{id}); the row fills the header
// meanwhile. Approve / Reject while under review; Extend / Close while it's
// with the stores, Close while a deal is running
export default function SellRequestDetailsDrawer({
  item,
  open,
  onOpenChange,
  canReview,
  canOpenChat,
  version,
  onAction,
  onConvert,
}: {
  item: SellRequestRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // listings.review
  canReview: boolean;
  // conversations.view: the deal links to its chat
  canOpenChat: boolean;
  // Bumped after an action that keeps the request in view: loads it again
  version: number;
  onAction: (action: SellRequestAction, item: SellRequestRow) => void;
  // users.edit: ask the seller to open a store
  onConvert?: (user: { id: number; name: string }) => void;
}) {
  const t = useTranslations("SellRequests");
  const [state, setState] = useState<State>({ status: "loading" });
  // Bumped by "Try again"
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getSellRequest(item.id).then((result) => {
      if (cancelled) return;
      setState(
        result.ok
          ? { status: "ready", detail: result.data }
          : { status: "error" },
      );
    });

    return () => {
      cancelled = true;
    };
  }, [item.id, attempt, version]);

  const current: SellRequestRow | undefined =
    state.status === "ready" ? { ...item, ...state.detail } : undefined;
  const shown = current ?? item;

  return (
    <DetailsDrawer
      size="lg"
      trigger={null}
      open={open}
      onOpenChange={onOpenChange}
      title={shown.type_name || shown.category_name}
      description={
        <span>
          <span className="font-mono">#{shown.id}</span> · {shown.category_name}
        </span>
      }
      headerActions={
        <StatusBadge status={shown.status} label={shown.status_label} />
      }
      status={state.status}
      onRetry={() => {
        setState({ status: "loading" });
        setAttempt((n) => n + 1);
      }}
      footer={
        current && canReview && current.status === "under_review" ? (
          <>
            <Button
              variant="outline"
              className="text-destructive hover:text-destructive"
              onClick={() => onAction("reject", current)}
            >
              <SELL_REQUEST_ACTION_ICONS.reject />
              {t("reject.button")}
            </Button>
            <Button onClick={() => onAction("approve", current)}>
              <SELL_REQUEST_ACTION_ICONS.approve />
              {t("approve.button")}
            </Button>
          </>
        ) : current && canReview && CLOSABLE.includes(current.status) ? (
          <>
            <Button
              variant="outline"
              className="text-destructive hover:text-destructive"
              onClick={() => onAction("close", current)}
            >
              <SELL_REQUEST_ACTION_ICONS.close />
              {t("close.button")}
            </Button>
            {current.status === "open" && (
              <Button onClick={() => onAction("extend", current)}>
                <SELL_REQUEST_ACTION_ICONS.extend />
                {t("extend.button")}
              </Button>
            )}
          </>
        ) : undefined
      }
    >
      {current && (
        <Body
          item={current}
          canOpenChat={canOpenChat}
          onConvert={onConvert}
        />
      )}
    </DetailsDrawer>
  );
}

function Body({
  item,
  canOpenChat,
  onConvert,
}: {
  item: SellRequestRow;
  canOpenChat: boolean;
  onConvert?: (user: { id: number; name: string }) => void;
}) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const t = useTranslations("SellRequests.details");
  const tUsers = useTranslations("Users");
  const { label } = useVerificationLabels();

  const empty = <span className="text-muted-foreground">—</span>;
  const date = (value: string | null) =>
    value ? format.dateTime(new Date(value), DATE_TIME) : empty;

  const country = item.countryInfo;

  return (
    <>
      {item.reject_reason && (
        <Section title={t("rejectReason")}>
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-[13px] leading-relaxed text-pretty text-foreground">
            {item.reject_reason}
          </p>
        </Section>
      )}

      {item.close_reason && (
        <Section title={t("closeReason")}>
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-[13px] leading-relaxed text-pretty text-foreground">
            {item.close_reason}
          </p>
          {item.closed_at && (
            <p className="text-xs text-muted-foreground">
              {date(item.closed_at)}
            </p>
          )}
        </Section>
      )}

      {item.flags?.length > 0 && (
        <Section title={t("flags")}>
          <Flags flags={item.flags} />
          <p className="text-xs text-muted-foreground">{t("flagsHint")}</p>
        </Section>
      )}

      <Section title={t("photos")}>
        {item.photos.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t("noPhotos")}</p>
        ) : (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {item.photos.map((url, index) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  title={t("openPhoto")}
                  className="relative block aspect-square overflow-hidden rounded-md border border-border bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- signed photo URLs from the API's host */}
                  <img
                    src={url}
                    alt={t("photo", { n: index + 1 })}
                    className="size-full object-cover"
                  />
                </a>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t("item")}>
        <DrawerDetails>
          <Detail label={t("category")}>{item.category_name}</Detail>
          <Detail label={t("type")}>{item.type_name || empty}</Detail>
          {item.details.map((detail) => (
            <Detail key={detail.key} label={detail.label}>
              {detail.value_label ??
                (detail.value === null || typeof detail.value === "object"
                  ? empty
                  : String(detail.value))}
            </Detail>
          ))}
          <Detail label={t("location")}>
            <span className="flex items-center gap-1.5">
              {country && (
                <Image
                  src={country.flag}
                  alt=""
                  width={20}
                  height={14}
                  className="h-3.5 w-5 rounded-xs object-cover"
                />
              )}
              {[item.city?.name, country?.name[locale] ?? item.country]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </Detail>
        </DrawerDetails>
        {item.note && (
          <p className="text-[13px] leading-relaxed text-pretty whitespace-pre-line text-foreground">
            {item.note}
          </p>
        )}
      </Section>

      <Section title={t("price")}>
        <DrawerDetails>
          <Detail label={t("expectedPrice")}>
            {item.expected_price?.formatted ?? empty}
          </Detail>
          <Detail label={t("estimate")}>
            {item.estimate?.formatted ?? empty}
          </Detail>
        </DrawerDetails>
      </Section>

      <Section title={t("seller")}>
        {item.user ? (
          <>
            <DrawerDetails>
              <Detail label={t("account")}>
                {item.user.name}{" "}
                <span className="text-muted-foreground">#{item.user.id}</span>
              </Detail>
              <Detail label={t("accountLevel")}>
                {label("accountLevel", item.user.account_level)}
              </Detail>
            </DrawerDetails>
            <div>
              <Button asChild variant="outline" size="sm">
                <Link href={`/users?q=${item.user.id}`}>
                  <ExternalLinkIcon />
                  {t("openUser")}
                </Link>
              </Button>
              {onConvert && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onConvert(item.user!)}
                >
                  <USER_ACTION_ICONS.convert />
                  {tUsers("convert.button")}
                </Button>
              )}
            </div>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">{t("noSeller")}</p>
        )}
      </Section>

      <Section title={t("activity")}>
        <DrawerDetails>
          <Detail label={t("created")}>{date(item.created_at)}</Detail>
          <Detail label={t("reviewed")}>{date(item.reviewed_at)}</Detail>
          <Detail label={t("opened")}>{date(item.opened_at)}</Detail>
          <Detail label={t("expires")}>{date(item.expires_at)}</Detail>
          {item.widened_at && (
            <Detail label={t("widened")}>{date(item.widened_at)}</Detail>
          )}
          <Detail label={t("storesReached")}>
            <span className="tabular-nums">
              {format.number(item.merchants_reached)}
            </span>
          </Detail>
          <Detail label={t("offers")}>
            <span className="tabular-nums">
              {format.number(item.offers_count)}
            </span>
          </Detail>
        </DrawerDetails>
      </Section>

      {item.deal && (
        <Deal
          deal={item.deal}
          canOpenChat={canOpenChat}
          date={date}
          empty={empty}
        />
      )}

      {item.recipients && (
        <Recipients recipients={item.recipients} date={date} />
      )}

      {item.offers && <Offers offers={item.offers} date={date} />}

      {item.history && item.history.length > 0 && (
        <Section title={t("history")}>
          <DrawerTimeline
            items={item.history.map((event) => ({
              title: event.event_label,
              meta: [
                event.actor?.name,
                event.at && format.dateTime(new Date(event.at), DATE_TIME),
              ],
              note: event.reason,
            }))}
          />
        </Section>
      )}
    </>
  );
}

type DateCell = (value: string | null) => React.ReactNode;

// The offer the seller chose: store, amounts, appointment and where it stands
function Deal({
  deal,
  canOpenChat,
  date,
  empty,
}: {
  deal: SellRequestDeal;
  canOpenChat: boolean;
  date: DateCell;
  empty: React.ReactNode;
}) {
  const t = useTranslations("SellRequests.details");
  const appointment = deal.appointment;
  const change = deal.price_change;

  return (
    <Section title={t("deal")}>
      <DrawerDetails>
        <Detail label={t("dealStore")}>{deal.store?.name ?? empty}</Detail>
        <Detail label={t("dealStatus")}>
          <StatusBadge status={deal.status} label={deal.status_label} />
        </Detail>
        <Detail label={t("acceptedAmount")}>
          {deal.offer_amount?.formatted ?? empty}
        </Detail>
        <Detail label={t("finalPrice")}>
          {deal.final_amount?.formatted ?? empty}
        </Detail>
        {change && change.difference && Number(change.difference.amount) > 0 && (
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
              <span>{date(appointment.at)}</span>
              <span className="text-xs text-muted-foreground">
                {[appointment.branch?.address, appointment.note]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </span>
          ) : (
            empty
          )}
        </Detail>
        {deal.cancel_reason && (
          <Detail label={t("cancelReason")} className="col-span-2">
            {deal.cancel_reason}
          </Detail>
        )}
        <Detail label={t("purchasedAt")}>{date(deal.purchased_at ?? null)}</Detail>
        <Detail label={t("completedAt")}>{date(deal.completed_at ?? null)}</Detail>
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
function Recipients({
  recipients,
  date,
}: {
  recipients: SellRequestRecipient[];
  date: DateCell;
}) {
  const t = useTranslations("SellRequests.details");

  return (
    <Section title={t("recipients")}>
      {recipients.length === 0 ? (
        <p className="text-xs text-muted-foreground">{t("noRecipients")}</p>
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
                  {t("visibleFrom")}: {date(recipient.visible_from)}
                </span>
                <span>
                  {t("notifiedAt")}: {date(recipient.notified_at)}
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
function Offers({
  offers,
  date,
}: {
  offers: SellRequestOffer[];
  date: DateCell;
}) {
  const t = useTranslations("SellRequests.details");

  return (
    <Section title={t("offersList")}>
      {offers.length === 0 ? (
        <p className="text-xs text-muted-foreground">{t("noOffers")}</p>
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
                <StatusBadge
                  status={offer.status}
                  label={offer.status_label}
                />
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
                {date(offer.sent_at)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
