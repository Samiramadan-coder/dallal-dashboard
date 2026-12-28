"use client";

import { MapPinIcon, TriangleAlertIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { DATE_TIME } from "@/lib/date-formats";
import type {
  ConversationMessage,
  ConversationParticipant,
} from "@/types/conversations";

// Which side wrote it; undefined for the system's own messages
export function senderRole(
  { sender }: ConversationMessage,
  participants: ConversationParticipant[],
): ConversationParticipant["role"] | undefined {
  return participants.find((participant) =>
    sender.type === "person"
      ? participant.type === "person" && participant.id === sender.user_id
      : participant.type === sender.type,
  )?.role;
}

// The buyer's messages at the start, the seller's at the end, the system's
// in the middle
export function Message({
  message,
  role,
  reported,
}: {
  message: ConversationMessage;
  role: ConversationParticipant["role"] | undefined;
  reported: boolean;
}) {
  const format = useFormatter();
  const t = useTranslations("Conversations");
  const time = format.dateTime(new Date(message.created_at), DATE_TIME);

  if (message.sender.type === "system") {
    return (
      <li className="flex flex-col items-center gap-0.5 px-6 text-center text-[11px] text-pretty text-muted-foreground">
        <span dir="auto">{message.body}</span>
        <time dateTime={message.created_at}>{time}</time>
      </li>
    );
  }

  const { location } = message;
  const flagged = message.flags.length > 0 || reported;

  return (
    <li
      className={cn(
        "flex max-w-[85%] flex-col gap-1",
        role === "seller" ? "items-end self-end" : "items-start self-start",
      )}
    >
      <span className="text-[11px] text-muted-foreground">
        {[message.sender.name, role && t(`table.${role}`)]
          .filter(Boolean)
          .join(" · ")}
      </span>
      <div
        className={cn(
          "flex flex-col gap-2 rounded-lg border px-3 py-2 text-[13px] leading-relaxed text-foreground",
          role === "seller" ? "bg-secondary/10" : "bg-muted",
          flagged ? "border-destructive" : "border-transparent",
          message.type === "offer" && "font-semibold",
        )}
      >
        {message.body && (
          <p dir="auto" className="wrap-anywhere whitespace-pre-line">
            {message.body}
          </p>
        )}
        {message.photos.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {message.photos.map((url, index) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  title={t("details.openPhoto")}
                  className="block size-24 overflow-hidden rounded-md border border-border outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- signed photo URLs from the API's host */}
                  <img
                    src={url}
                    alt={t("details.photo", { n: index + 1 })}
                    className="size-full object-cover"
                  />
                </a>
              </li>
            ))}
          </ul>
        )}
        {location && (
          <a
            href={`https://www.google.com/maps?q=${location.lat},${location.lng}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 underline underline-offset-2"
          >
            <MapPinIcon aria-hidden className="size-3.5 shrink-0" />
            {location.label || t("details.location")}
          </a>
        )}
      </div>
      {flagged && (
        <span className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-destructive">
          <TriangleAlertIcon aria-hidden className="size-3" />
          {[
            ...message.flags.map((flag) => flag.label),
            ...(reported ? [t("details.reported")] : []),
          ].join(" · ")}
        </span>
      )}
      <time
        dateTime={message.created_at}
        className="text-[11px] text-muted-foreground"
      >
        {time}
      </time>
    </li>
  );
}
