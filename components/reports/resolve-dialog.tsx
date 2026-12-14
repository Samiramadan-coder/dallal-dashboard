"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { GavelIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { resolveReport } from "@/lib/actions/reports";
import {
  REPORT_VIOLATIONS,
  type Report,
  type ReportResolution,
  type ReportViolation,
} from "@/types/reports";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ConfirmDialog from "@/components/reusable/confirm-dialog";

const OUTCOMES = ["confirmed", "dismissed"] as const;

const NONE = "none";

// Violations that ban the account on the first confirmation
const BAN_AT_ONCE: ReportViolation[] = ["forged_karat_weight", "stolen"];

// What confirming will do to the account, per the API's sanctions ladder
function sanctionPreview(
  report: Report,
  violation: ReportViolation | undefined,
) {
  const account = report.target_user;
  if (!account) return null;
  if (account.status === "banned") return "alreadyBanned";
  if (violation && BAN_AT_ONCE.includes(violation)) return "ban";

  const count = account.confirmed_reports + 1;
  if (count >= 5) return "suspension";
  return count === 3 ? "warning" : "none";
}

// Upholds or drops a report, with a note. Upholding can name the violation
// and take the listing down
export default function ResolveReportDialog({
  report,
  onOpenChange,
  onDone,
}: {
  // undefined: closed
  report: Report | undefined;
  onOpenChange: (open: boolean) => void;
  onDone?: () => void;
}) {
  const t = useTranslations("Reports");
  const tCommon = useTranslations("Common");
  const id = useId();
  const [outcome, setOutcome] = useState<ReportResolution["outcome"]>();
  const [violation, setViolation] = useState<ReportViolation>();
  const [removeListing, setRemoveListing] = useState(false);

  const confirming = outcome === "confirmed";
  const dismissing = outcome === "dismissed";

  // Keeps the last report's text while the dialog animates out
  const [shown, setShown] = useState(report);
  if (report && report !== shown) setShown(report);

  const preview =
    shown && confirming ? sanctionPreview(shown, violation) : null;
  const removable = shown?.target.type === "listing" && !shown.target.removed;

  function changeOpen(open: boolean) {
    if (!open) {
      setOutcome(undefined);
      setViolation(undefined);
      setRemoveListing(false);
    }
    onOpenChange(open);
  }

  // Returns false on failure, so the dialog stays open to retry
  async function confirm(note: string) {
    if (!report || !outcome) return false;

    const result = await resolveReport(report.id, {
      outcome,
      note,
      ...(confirming && {
        violation,
        remove_listing: removable && removeListing,
      }),
    });
    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t("resolve.success"));
    onDone?.();
  }

  return (
    <ConfirmDialog
      open={report !== undefined}
      onOpenChange={changeOpen}
      tone={confirming ? "destructive" : "default"}
      icon={GavelIcon}
      title={t("resolve.title")}
      description={t("resolve.description", {
        name: shown?.target_user?.name ?? "—",
      })}
      confirmLabel={t("resolve.button")}
      confirmDisabled={!outcome}
      reasonText={{
        label: dismissing
          ? t("resolve.noteLabelDismiss")
          : t("resolve.noteLabel"),
        placeholder: t("resolve.notePlaceholder"),
        hint: dismissing
          ? t("resolve.noteHintDismiss")
          : t("resolve.noteHint"),
      }}
      onConfirm={confirm}
    >
      <div
        role="group"
        aria-label={t("resolve.outcome")}
        className="grid grid-cols-2 gap-3"
      >
        {OUTCOMES.map((value) => (
          <Button
            key={value}
            type="button"
            variant={outcome === value ? "default" : "outline"}
            aria-pressed={outcome === value}
            onClick={() => setOutcome(value)}
          >
            {t(`resolve.${value}`)}
          </Button>
        ))}
      </div>

      {confirming && (
        <div className="flex flex-col gap-3">
          <Select
            value={violation ?? NONE}
            onValueChange={(v) =>
              setViolation(v === NONE ? undefined : (v as ReportViolation))
            }
          >
            <SelectTrigger
              aria-label={t("resolve.violation")}
              className="w-full bg-card"
            >
              <SelectValue>
                {violation
                  ? t(`violations.${violation}`)
                  : t("resolve.noViolation")}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>{t("resolve.noViolation")}</SelectItem>
              {REPORT_VIOLATIONS.map((value) => (
                <SelectItem key={value} value={value}>
                  {t(`violations.${value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {removable && (
            <label
              htmlFor={id}
              className="flex cursor-pointer items-center gap-2 text-[13px] text-foreground"
            >
              <Checkbox
                id={id}
                checked={removeListing}
                onCheckedChange={(checked) =>
                  setRemoveListing(checked === true)
                }
              />
              {t("resolve.removeListing")}
            </label>
          )}

          {preview && (
            <p
              role="status"
              className="rounded-lg bg-destructive/10 px-3 py-2 text-xs leading-relaxed text-pretty text-foreground"
            >
              {t(`resolve.preview.${preview}`)}
            </p>
          )}
        </div>
      )}
    </ConfirmDialog>
  );
}
