"use client";

import { useId, useState } from "react";
import {
  CircleCheckIcon,
  LockIcon,
  MessageSquareIcon,
  SendIcon,
  UserCheckIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { addTicketNote, replyToTicket } from "@/lib/actions/support";
import type { SupportTicketRow } from "@/types/support";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useResultToast } from "@/components/reusable/use-result-toast";

// The API's limit is not in Apidog yet; a generous one keeps a paste from
// running away
const REPLY_MAX = 5000;

type Mode = "reply" | "note";

// Pinned under the thread: the answer, with the option to close with it, or
// a note only the team sees
export function ReplyForm({
  ticket,
  canLiftSanction,
  onAssign,
  onClose,
  onReplied,
}: {
  ticket: SupportTicketRow;
  canLiftSanction: boolean;
  onAssign: () => void;
  onClose: () => void;
  onReplied: () => void;
}) {
  const t = useTranslations("Support.reply");
  const showResult = useResultToast();
  const id = useId();
  const [mode, setMode] = useState<Mode>("reply");
  const [body, setBody] = useState("");
  const [close, setClose] = useState(false);
  const [lift, setLift] = useState(false);
  // An appeal whose sanction still holds: the reply may lift it
  const canLift =
    canLiftSanction &&
    ticket.category === "appeal" &&
    ticket.sanction?.in_force === true;
  const [sending, setSending] = useState(false);

  const text = body.trim();
  const note = mode === "note";

  async function send() {
    if (!text || sending) return;

    setSending(true);
    const result = note
      ? await addTicketNote(ticket.id, text)
      : await replyToTicket(ticket.id, text, close, canLift && lift);
    setSending(false);

    if (!showResult(result, note ? t("noteSuccess") : t("success"))) return;
    // The form stays on screen for the next message
    setBody("");
    setClose(false);
    setLift(false);
    onReplied();
  }

  const modes = [
    { value: "reply", label: t("modeReply"), icon: MessageSquareIcon },
    { value: "note", label: t("modeNote"), icon: LockIcon },
  ] as const;

  return (
    <div className="flex w-full flex-col gap-2">
      {/* The draft carries over between the two, so a reply started in the
          wrong mode isn't lost */}
      <div role="group" aria-label={t("mode")} className="flex gap-1">
        {modes.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={mode === value}
            onClick={() => setMode(value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors [&_svg]:size-3.5",
              mode === value
                ? value === "note"
                  ? "bg-primary/15 text-primary"
                  : "bg-secondary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon aria-hidden />
            {label}
          </button>
        ))}
      </div>

      <Textarea
        aria-label={note ? t("noteLabel") : t("label")}
        placeholder={note ? t("notePlaceholder") : t("placeholder")}
        value={body}
        maxLength={REPLY_MAX}
        rows={3}
        disabled={sending}
        onChange={(event) => setBody(event.target.value)}
        className={cn(
          "max-h-40 min-h-20 bg-card text-[13px]",
          note && "border-dashed border-primary/50",
        )}
      />
      <p className="text-[11px] text-muted-foreground">
        {note ? t("noteHint") : t("hint")}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-2">
        {note ? (
          // Keeps the buttons on the end side
          <span />
        ) : (
          <label
            htmlFor={id}
            className="flex cursor-pointer items-center gap-2 text-xs text-foreground"
          >
            <Checkbox
              id={id}
              checked={close}
              onCheckedChange={(checked) => setClose(checked === true)}
            />
            {t("closeAfter")}
          </label>
        )}
        {!note && canLift && (
          <label
            htmlFor={`${id}-lift`}
            className="flex cursor-pointer items-center gap-2 text-xs font-medium text-destructive"
          >
            <Checkbox
              id={`${id}-lift`}
              checked={lift}
              onCheckedChange={(checked) => setLift(checked === true)}
            />
            {t("liftSanction", { status: ticket.sanction?.status_label ?? "" })}
          </label>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onAssign}>
            <UserCheckIcon />
            {t("assign")}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            <CircleCheckIcon />
            {t("close")}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!text || sending}
            onClick={() => void send()}
          >
            {sending ? (
              <Spinner />
            ) : note ? (
              <LockIcon />
            ) : (
              <SendIcon className="rtl:-scale-x-100" />
            )}
            {note ? t("addNote") : t("send")}
          </Button>
        </div>
      </div>
    </div>
  );
}
