"use client";

import { useEffect, useState } from "react";
import { ExternalLinkIcon, MessagesSquareIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { getDeal } from "@/lib/actions/deals";
import type { DealDetail, DealParty, DealType } from "@/types/deals";
import { Button } from "@/components/ui/button";
import DetailsDrawer, {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";

type State =
  | { status: "loading" }
  | { status: "ready"; detail: DealDetail }
  | { status: "error" };

const DATE_TIME = {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
} as const;

// One offer or deal, read only: nobody changes a deal from the dashboard
export default function DealDrawer({
  type,
  id,
  open,
  onOpenChange,
  canViewChat,
}: {
  type: DealType;
  id: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // conversations.view
  canViewChat: boolean;
}) {
  const t = useTranslations("Deals");
  const [state, setState] = useState<State>({ status: "loading" });
  // Bumped by "Try again"
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getDeal(type, id).then((result) => {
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
  }, [type, id, attempt]);

  const detail = state.status === "ready" ? state.detail : undefined;

  return (
    <DetailsDrawer
      size="lg"
      trigger={null}
      open={open}
      onOpenChange={onOpenChange}
      title={
        detail?.listing?.title ??
        detail?.sell_request?.category ??
        t("details.title")
      }
      description={
        <span className="font-mono">
          {t(`types.${type}`)} #{id}
        </span>
      }
      headerActions={
        detail && (
          <StatusBadge status={detail.status} label={detail.status_label} />
        )
      }
      status={state.status}
      onRetry={() => {
        setState({ status: "loading" });
        setAttempt((n) => n + 1);
      }}
    >
      {detail && <Body detail={detail} canViewChat={canViewChat} />}
    </DetailsDrawer>
  );
}

function Body({
  detail,
  canViewChat,
}: {
  detail: DealDetail;
  canViewChat: boolean;
}) {
  const t = useTranslations("Deals");
  const format = useFormatter();
  const date = (value: string) => format.dateTime(new Date(value), DATE_TIME);

  const {
    end,
    listing,
    sell_request,
    appointment,
    counters,
    offer_amount,
    final_amount,
  } = detail;

  return (
    <>
      {canViewChat && detail.chat_thread_id !== null && (
        <Button asChild variant="outline" size="sm" className="self-start">
          <Link href={`/conversations?thread=${detail.chat_thread_id}`}>
            <MessagesSquareIcon />
            {t("openChat")}
          </Link>
        </Button>
      )}

      <Section title={t("details.about")}>
        <DrawerDetails>
          <Detail label={t("details.source")}>{detail.source_label}</Detail>
          {listing && (
            <Detail label={t("details.listing")}>
              <Link
                href={`/listings?status=${listing.status}&q=${encodeURIComponent(listing.title)}`}
                className="underline underline-offset-2"
              >
                #{listing.id}
              </Link>{" "}
              <StatusBadge
                status={listing.status}
                label={listing.status_label}
              />
            </Detail>
          )}
          {sell_request && (
            <Detail label={t("details.sellRequest")}>
              #{sell_request.id}{" "}
              <StatusBadge
                status={sell_request.status}
                label={sell_request.status_label}
              />
            </Detail>
          )}
          <Detail label={t("details.location")}>
            {[detail.city, detail.country].filter(Boolean).join(" · ") || "—"}
          </Detail>
          <Detail label={t("details.quantity")}>
            {format.number(detail.quantity)}
          </Detail>
          {offer_amount && (
            <Detail label={t("details.offerAmount")}>
              {offer_amount.formatted}
            </Detail>
          )}
          {final_amount && (
            <Detail label={t("details.finalAmount")}>
              {final_amount.formatted}
            </Detail>
          )}
          {detail.price_reason_label && (
            <Detail label={t("details.priceReason")}>
              {detail.price_reason_label}
            </Detail>
          )}
          {counters && (
            <Detail label={t("details.counters")}>
              {t("details.countersValue", {
                buyer: counters.buyer,
                seller: counters.seller,
              })}
            </Detail>
          )}
          {detail.note && (
            <Detail label={t("details.note")}>
              <span dir="auto">{detail.note}</span>
            </Detail>
          )}
          {detail.offer_expires_at && (
            <Detail label={t("details.offerExpires")}>
              {date(detail.offer_expires_at)}
            </Detail>
          )}
          {detail.reserved_until && (
            <Detail label={t("details.reservedUntil")}>
              {date(detail.reserved_until)}
            </Detail>
          )}
          {detail.confirm_by && (
            <Detail label={t("details.confirmBy")}>
              {date(detail.confirm_by)}
            </Detail>
          )}
        </DrawerDetails>
      </Section>

      {appointment && (
        <Section title={t("details.appointment")}>
          <DrawerDetails>
            <Detail label={t("details.appointmentAt")}>
              {date(appointment.at)}
            </Detail>
            {appointment.branch && (
              <Detail label={t("details.branch")}>
                {appointment.branch.name}
              </Detail>
            )}
            {appointment.note && (
              <Detail label={t("details.note")}>
                <span dir="auto">{appointment.note}</span>
              </Detail>
            )}
          </DrawerDetails>
        </Section>
      )}

      {end && (
        <Section title={t("details.end")}>
          <DrawerDetails>
            <Detail label={t("details.endReason")}>{end.label}</Detail>
            <Detail label={t("details.endBy")}>
              {end.auto ? t("table.auto") : (end.by_label ?? "—")}
            </Detail>
            {end.at && (
              <Detail label={t("details.endAt")}>{date(end.at)}</Detail>
            )}
            {end.note && (
              <Detail label={t("details.note")}>
                <span dir="auto">{end.note}</span>
              </Detail>
            )}
          </DrawerDetails>
        </Section>
      )}

      <Section title={t("details.parties")}>
        <ul className="flex flex-col gap-2">
          {detail.buyer && <PartyCard role="buyer" party={detail.buyer} />}
          {detail.seller && <PartyCard role="seller" party={detail.seller} />}
        </ul>
      </Section>

      <Section title={t("details.timeline")}>
        <ol className="flex flex-col gap-3 border-s border-border ps-4">
          {detail.timeline.map((event, index) => (
            <li
              key={`${event.event}-${index}`}
              className="relative flex flex-col gap-0.5"
            >
              <span
                aria-hidden
                className="absolute -start-[21px] top-1.5 size-2.5 rounded-full bg-secondary"
              />
              <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="text-[13px] font-medium text-foreground">
                  {event.event_label}
                </span>
                {event.amount && (
                  <span className="text-[13px] text-foreground tabular-nums">
                    {event.amount.formatted}
                  </span>
                )}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {[event.by_label, event.at ? date(event.at) : null]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              {event.note && (
                <span dir="auto" className="text-xs text-muted-foreground">
                  {event.note}
                </span>
              )}
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}

function PartyCard({
  role,
  party,
}: {
  role: "buyer" | "seller";
  party: DealParty;
}) {
  const t = useTranslations("Deals");
  const person = party.type === "person";

  return (
    <li className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5">
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[11px] text-muted-foreground">
          {t(`table.${role}`)} · {t(`parties.${party.type}`)}
        </span>
        <span className="text-[13px] text-foreground">
          {party.name}{" "}
          <span className="text-muted-foreground">#{party.id}</span>
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {person && (
          <StatusBadge status={party.status} label={party.status_label} />
        )}
        <Button asChild variant="outline" size="sm">
          <Link
            href={
              person
                ? `/users?q=${party.id}`
                : `/stores?q=${encodeURIComponent(party.name)}`
            }
          >
            <ExternalLinkIcon />
            {t("details.view")}
          </Link>
        </Button>
      </span>
    </li>
  );
}
