"use client";

import { ExternalLinkIcon, LockIcon } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import { DATE_TIME } from "@/lib/date-formats";
import type { Locale } from "@/types/shared";
import type { SupportMessage, SupportTicketRow } from "@/types/support";
import CountryFlag from "@/components/reusable/country-flag";
import { Button } from "@/components/ui/button";
import {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
  DrawerHint,
} from "@/components/reusable/details-drawer";
import Dash from "@/components/reusable/dash";
import DateText from "@/components/reusable/date-text";
import { isClosed, ReplyDue } from "./cells";

export default function DrawerBody({
  ticket,
  messages,
}: {
  ticket: SupportTicketRow;
  messages: SupportMessage[];
}) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const t = useTranslations("Support.details");
  const tSupport = useTranslations("Support");

  const { user, store, countryInfo: country } = ticket;

  const sanction = ticket.sanction;

  return (
    <>
      {sanction && (
        <Section title={t("sanction.title")}>
          <div
            className={cn(
              "flex flex-col gap-1 rounded-lg px-3 py-2 text-[13px] leading-relaxed text-pretty text-foreground",
              sanction.in_force ? "bg-destructive/10" : "bg-muted",
            )}
          >
            <span className="flex flex-wrap items-center gap-x-2 font-semibold">
              {sanction.status_label}
              <span className="text-[11px] font-medium text-muted-foreground">
                {sanction.in_force
                  ? t("sanction.inForce")
                  : t("sanction.lifted")}
              </span>
            </span>
            {sanction.reason && <span>{sanction.reason}</span>}
            <span className="text-[12px] text-muted-foreground">
              {[
                sanction.decided_at &&
                  t("sanction.decided", {
                    date: format.dateTime(
                      new Date(sanction.decided_at),
                      DATE_TIME,
                    ),
                  }),
                sanction.until &&
                  t("sanction.until", {
                    date: format.dateTime(new Date(sanction.until), DATE_TIME),
                  }),
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </div>
          {sanction.report_id && (
            <div>
              <Button asChild variant="outline" size="sm">
                <Link
                  href={`/reports?status=all${ticket.user ? `&user=${ticket.user.id}` : ""}`}
                >
                  <ExternalLinkIcon />
                  {t("sanction.openReport", { id: sanction.report_id })}
                </Link>
              </Button>
            </div>
          )}
        </Section>
      )}

      <Section title={t("conversation")}>
        <ol className="flex flex-col gap-3">
          {messages.map((message) => (
            <Message key={message.id} message={message} />
          ))}
        </ol>
      </Section>

      <Section title={t("user")}>
        {user ? (
          <>
            <DrawerDetails>
              <Detail label={t("name")}>{user.name}</Detail>
              <Detail label={t("email")}>
                <span dir="ltr" className="break-all">
                  {user.email}
                </span>
              </Detail>
              {store && <Detail label={t("store")}>{store.name}</Detail>}
              <Detail label={t("country")}>
                <span className="flex items-center gap-1.5">
                  {country && <CountryFlag src={country.flag} />}
                  {country?.name[locale] ?? ticket.country ?? <Dash />}
                </span>
              </Detail>
            </DrawerDetails>
            <div>
              <Button asChild variant="outline" size="sm">
                <Link href={`/users?q=${user.id}`}>
                  <ExternalLinkIcon />
                  {t("openUser")}
                </Link>
              </Button>
            </div>
          </>
        ) : (
          <DrawerHint>{t("noUser")}</DrawerHint>
        )}
      </Section>

      <Section title={t("handling")}>
        <DrawerDetails>
          <Detail label={t("assignedTo")}>
            {ticket.assigned_to?.name ?? tSupport("unassigned")}
          </Detail>
          <Detail label={t("replyDue")}>
            {isClosed(ticket) ? <Dash /> : <ReplyDue ticket={ticket} />}
          </Detail>
          <Detail label={t("opened")}>
            <DateText value={ticket.created_at} />
          </Detail>
          <Detail label={t("firstReply")}>
            <DateText value={ticket.first_replied_at} />
          </Detail>
          <Detail label={t("lastMessage")}>
            <DateText value={ticket.last_message_at} />
          </Detail>
          {isClosed(ticket) && (
            <Detail label={t("closedAt")}>
              <DateText value={ticket.closed_at} />
            </Detail>
          )}
          {ticket.related_id && (
            <Detail label={t("related")}>
              <span className="font-mono">#{ticket.related_id}</span>
            </Detail>
          )}
        </DrawerDetails>
      </Section>
    </>
  );
}

// The user's messages sit at the start, the team's at the end. An internal
// note is the team's too, framed so it can't pass for a reply
function Message({ message }: { message: SupportMessage }) {
  const format = useFormatter();
  const t = useTranslations("Support.details");
  const fromSupport = message.from === "support";
  const internal = message.internal === true;

  return (
    <li
      className={cn(
        "flex max-w-[85%] flex-col gap-1",
        fromSupport ? "items-end self-end" : "items-start self-start",
      )}
    >
      {internal && (
        <span className="flex items-center gap-1 text-[11px] font-semibold text-primary">
          <LockIcon aria-hidden className="size-3" />
          {t("internalNote")}
        </span>
      )}
      <p
        className={cn(
          "rounded-xl px-3 py-2 text-[13px] leading-relaxed text-pretty whitespace-pre-line text-foreground",
          internal
            ? "border border-dashed border-primary/50 bg-card"
            : fromSupport
              ? "bg-primary/10"
              : "bg-muted",
        )}
      >
        {message.body}
      </p>
      <span className="text-[11px] text-muted-foreground">
        {fromSupport ? (message.author ?? t("support")) : t("userMessage")} ·{" "}
        {format.dateTime(new Date(message.created_at), DATE_TIME)}
      </span>
    </li>
  );
}
