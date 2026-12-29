"use client";

import { useId, useState } from "react";
import { FileQuestionIcon, PlusIcon, VideoIcon, XIcon } from "lucide-react";
import { useNow, useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LabeledField } from "@/components/form/labeled-field";
import ConfirmDialog from "@/components/reusable/confirm-dialog";

// Every document_type the API takes: an identity verification asks for the
// first seven, a merchant application for the last four (with "other").
// Labels in Verifications.review.documentTypes
export type ReviewDocumentType =
  | "id_front"
  | "id_back"
  | "selfie"
  | "passport"
  | "residence_permit"
  | "proof_of_address"
  | "licence"
  | "authorisation_letter"
  | "storefront"
  | "other";

// The API takes up to 5 times, all in the future
const MAX_TIMES = 5;

// The note is 3–500 characters (500 is the dialog's own limit)
const NOTE_MIN = 3;

type Submit<A extends unknown[]> = (...args: A) => Promise<boolean | void>;

// The note is read by the user (and saved as the audit log's reason)
function useNoteText() {
  const t = useTranslations("Verifications.review");
  return {
    label: t("note.label"),
    placeholder: t("note.placeholder"),
    hint: t("note.hint"),
  };
}

// "Request another document": which one, and a note to the user
export function RequestDocumentDialog({
  open,
  onOpenChange,
  name,
  documentTypes,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // The user's (or the store's) name, for the description
  name: string;
  // The API's document_type values, first one preselected
  documentTypes: readonly ReviewDocumentType[];
  onSubmit: Submit<[documentType: ReviewDocumentType, note: string]>;
}) {
  const t = useTranslations("Verifications.review");
  const noteText = useNoteText();
  const typeId = `${useId()}-type`;
  const [documentType, setDocumentType] = useState(documentTypes[0]);

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setDocumentType(documentTypes[0]);
      }}
      icon={FileQuestionIcon}
      title={t("requestDocument.title")}
      description={t("requestDocument.description", { name })}
      confirmLabel={t("requestDocument.button")}
      reasonText={noteText}
      reasonMin={NOTE_MIN}
      onConfirm={(note) => onSubmit(documentType, note)}
    >
      <LabeledField id={typeId} label={t("requestDocument.type")} required>
        <Select
          value={documentType}
          onValueChange={(value) =>
            setDocumentType(value as ReviewDocumentType)
          }
        >
          <SelectTrigger id={typeId} className="w-full bg-background">
            <SelectValue>{t(`documentTypes.${documentType}`)}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {documentTypes.map((type) => (
              <SelectItem key={type} value={type}>
                {t(`documentTypes.${type}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </LabeledField>
    </ConfirmDialog>
  );
}

// "Request a video call": a note and, optionally, times to offer
export function RequestVideoCallDialog({
  open,
  onOpenChange,
  name,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  onSubmit: Submit<[note: string, proposedTimes: string[]]>;
}) {
  const t = useTranslations("Verifications.review");
  const noteText = useNoteText();
  const now = useNow({ updateInterval: 60_000 });
  const timesId = `${useId()}-times`;
  // datetime-local values ("2026-12-04T11:00"), in the admin's time zone
  const [times, setTimes] = useState<string[]>([]);

  const filled = times.filter(Boolean);
  const past = filled.some(
    (value) => new Date(value).getTime() <= now.getTime(),
  );
  const error = past
    ? { type: "validate", message: t("requestVideoCall.pastTime") }
    : undefined;

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setTimes([]);
      }}
      icon={VideoIcon}
      title={t("requestVideoCall.title")}
      description={t("requestVideoCall.description", { name })}
      confirmLabel={t("requestVideoCall.button")}
      reasonText={noteText}
      reasonMin={NOTE_MIN}
      confirmDisabled={past}
      onConfirm={(note) =>
        onSubmit(
          note,
          // ISO 8601 in UTC: the same moment wherever the user is
          filled.map((value) => new Date(value).toISOString()),
        )
      }
    >
      <LabeledField
        id={timesId}
        label={t("requestVideoCall.times")}
        tip={t("requestVideoCall.timesTip", { max: MAX_TIMES })}
        error={error}
      >
        <div id={timesId} className="flex flex-col gap-2">
          {times.map((value, index) => (
            <div key={index} className="flex items-center gap-2">
              <Input
                type="datetime-local"
                aria-label={t("requestVideoCall.time", { n: index + 1 })}
                value={value}
                onChange={(event) =>
                  setTimes((current) =>
                    current.map((item, i) =>
                      i === index ? event.target.value : item,
                    ),
                  )
                }
                className="bg-background tabular-nums"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t("requestVideoCall.removeTime")}
                title={t("requestVideoCall.removeTime")}
                onClick={() =>
                  setTimes((current) => current.filter((_, i) => i !== index))
                }
              >
                <XIcon />
              </Button>
            </div>
          ))}
          {times.length < MAX_TIMES && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-fit"
              onClick={() => setTimes((current) => [...current, ""])}
            >
              <PlusIcon />
              {t("requestVideoCall.addTime")}
            </Button>
          )}
        </div>
      </LabeledField>
    </ConfirmDialog>
  );
}
