"use client";

import {
  ExternalLinkIcon,
  FileTextIcon,
  FileQuestionIcon,
  VideoIcon,
} from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import type {
  ReviewFile,
  ReviewHistoryEntry,
  ReviewRequest,
} from "@/types/verifications";

const MOMENT = {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
} as const;

// The open ask for another document or a video call, as the user sees it
export function OpenRequest({ request }: { request: ReviewRequest }) {
  const format = useFormatter();
  const t = useTranslations("Verifications.review");
  const Icon = request.type === "video_call" ? VideoIcon : FileQuestionIcon;

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-primary/30 bg-primary/8 px-3 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
          <Icon aria-hidden className="size-3.5 text-primary" />
          {request.document_label
            ? `${request.type_label} · ${request.document_label}`
            : request.type_label}
        </span>
        <span className="text-[11px] text-muted-foreground tabular-nums">
          {format.dateTime(new Date(request.requested_at), MOMENT)}
        </span>
      </div>

      <p className="text-[13px] leading-relaxed text-pretty text-foreground">
        {request.note}
      </p>

      {request.answered_at && (
        <span className="text-[11px] font-semibold text-secondary">
          {t("answered", {
            time: format.dateTime(new Date(request.answered_at), MOMENT),
          })}
        </span>
      )}

      {Boolean(request.proposed_times?.length) && (
        <div className="flex flex-col gap-1">
          <span className="text-[11px] text-muted-foreground">
            {t("proposedTimes")}
          </span>
          <ul className="flex flex-wrap gap-1.5">
            {request.proposed_times?.map((time) => (
              <li
                key={time}
                className="rounded-md bg-card px-2 py-0.5 text-[11px] text-foreground tabular-nums"
              >
                {format.dateTime(new Date(time), MOMENT)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// Uploaded files, opened through the dashboard's file route (the API's own
// url needs the admin's token). Images show a preview
export function ReviewFiles({
  files,
  hrefFor,
}: {
  files: ReviewFile[];
  hrefFor: (file: ReviewFile) => string;
}) {
  const format = useFormatter();
  const t = useTranslations("Verifications.review");

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {files.map((file) => {
        const href = hrefFor(file);
        const image = file.mime.startsWith("image/");
        return (
          <li key={file.index} className="flex min-w-0 flex-col gap-1.5">
            <span className="truncate text-[11px] text-muted-foreground">
              {file.type_label}
            </span>
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              title={t("openFile", { name: file.name || file.type_label })}
              className="group relative flex aspect-4/3 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element -- private scans: not sent through (and cached by) the image optimizer
                <img
                  src={href}
                  alt={file.type_label}
                  className="size-full object-cover transition-transform group-hover:scale-105"
                />
              ) : (
                <span className="flex flex-col items-center gap-1.5 px-2 text-center">
                  <FileTextIcon
                    aria-hidden
                    className="size-6 text-muted-foreground"
                  />
                  <span className="line-clamp-2 text-[11px] break-all text-foreground">
                    {file.name || file.type_label}
                  </span>
                </span>
              )}
              <ExternalLinkIcon
                aria-hidden
                className="absolute inset-e-1.5 top-1.5 size-5 rounded bg-card/80 p-1 text-foreground opacity-0 transition-opacity group-hover:opacity-100"
              />
            </a>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {format.dateTime(new Date(file.uploaded_at), MOMENT)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

// What happened, oldest first: who did it, when, and the note or reason
export function ReviewHistory({ entries }: { entries: ReviewHistoryEntry[] }) {
  const format = useFormatter();
  const t = useTranslations("Verifications.review");

  return (
    <ol className="relative flex flex-col gap-3 border-s border-border ps-4">
      {entries.map((entry, index) => (
        <li key={`${entry.action}-${entry.at}-${index}`} className="relative">
          <span
            aria-hidden
            className={
              entry.by?.type === "admin"
                ? "absolute -inset-s-[21px] top-1.5 size-2.5 rounded-full bg-secondary ring-4 ring-card"
                : "absolute -inset-s-[21px] top-1.5 size-2.5 rounded-full bg-muted-foreground/60 ring-4 ring-card"
            }
          />
          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
            <span className="text-[13px] font-semibold text-foreground">
              {entry.label}
            </span>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {format.dateTime(new Date(entry.at), MOMENT)}
            </span>
          </div>
          {entry.by && (
            <span className="text-[11px] text-muted-foreground">
              {entry.by.type === "admin"
                ? t("byAdmin", { name: entry.by.name })
                : t("byUser", { name: entry.by.name })}
            </span>
          )}
          {entry.reason && (
            <p className="mt-1 text-[13px] leading-relaxed text-pretty text-foreground">
              {entry.reason}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
