"use client";

import { useId, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";
import { useDialogOpen } from "./use-dialog-open";

// Same limit as the other audit-log reasons (types/roles, types/metal-prices)
const REASON_MAX = 500;

// Asks before an action that changes or removes data, with a reason the
// action sends on for the audit log:
//   <ConfirmDialog
//     trigger={<Button>Suspend</Button>}
//     title="Suspend this store?"
//     onConfirm={async (reason) => (await suspend(id, reason)).ok}
//   />
// onConfirm returns false to keep the dialog open (e.g. the API failed and
// a toast said why), so the admin can retry without retyping the reason
export default function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel,
  icon: Icon,
  tone = "default",
  requireReason = true,
  reasonMin,
  reasonText,
  onConfirm,
  open: controlledOpen,
  onOpenChange,
  confirmDisabled = false,
  children,
}: {
  // Omit when the dialog is opened through `open` (e.g. from a row menu)
  trigger?: React.ReactNode;
  title: string;
  description?: string;
  // Defaults to "Confirm"
  confirmLabel?: string;
  icon?: LucideIcon;
  // "destructive" for deletes and other actions that can't be undone
  tone?: "default" | "destructive";
  // Off only for actions the audit log doesn't need a reason for
  requireReason?: boolean;
  // The fewest characters the API takes (e.g. 3 for a note to the user)
  reasonMin?: number;
  // Relabels the reason field, e.g. for a note the user will read
  reasonText?: { label?: string; placeholder?: string; hint?: string };
  onConfirm: (reason: string) => Promise<boolean | void>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  // e.g. while something the admin should see first is still loading
  confirmDisabled?: boolean;
  // Shown between the description and the reason field (e.g. a checklist)
  children?: React.ReactNode;
}) {
  const t = useTranslations("Common");
  const id = useId();
  const reasonId = `${id}-reason`;
  const reasonRef = useRef<HTMLTextAreaElement>(null);

  const [open, setOpen] = useDialogOpen(controlledOpen, onOpenChange);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const destructive = tone === "destructive";

  function changeOpen(next: boolean) {
    // Closing mid-request would hide whether it worked
    if (pending) return;
    setOpen(next);
    if (!next) {
      setReason("");
      setError(null);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = reason.trim();

    if (requireReason && !trimmed) {
      setError(t("reason.required"));
      return;
    }
    if (requireReason && reasonMin && trimmed.length < reasonMin) {
      setError(t("reason.tooShort", { min: reasonMin }));
      return;
    }

    setPending(true);
    try {
      const done = await onConfirm(trimmed);
      if (done === false) return;
      setOpen(false);
      setReason("");
      setError(null);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}

      <DialogContent
        showCloseButton={false}
        // Focus goes to the reason field, or to the dialog itself without one,
        // instead of the first field or button. Not autoFocus: a drawer open
        // behind the dialog would take that back
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (reasonRef.current ?? (event.currentTarget as HTMLElement)).focus();
        }}
        className="gap-5 p-6 ring-0 sm:max-w-md"
      >
        <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
          <DialogHeader className="items-center gap-3 text-center">
            {Icon && (
              <div
                aria-hidden
                className={cn(
                  "flex size-12 items-center justify-center rounded-full ring-8",
                  destructive
                    ? "bg-destructive/10 text-destructive ring-destructive/5"
                    : "bg-secondary/10 text-secondary ring-secondary/5",
                )}
              >
                <Icon className="size-5" />
              </div>
            )}
            <DialogTitle className="mt-1 text-lg font-semibold">
              {title}
            </DialogTitle>
            {description && (
              <DialogDescription className="leading-relaxed">
                {description}
              </DialogDescription>
            )}
          </DialogHeader>

          {children}

          {requireReason && (
            <LabeledField
              id={reasonId}
              label={reasonText?.label ?? t("reason.label")}
              required
              error={error ? { type: "required", message: error } : undefined}
            >
              <Textarea
                {...fieldA11yProps(
                  reasonId,
                  error ? { type: "required", message: error } : undefined,
                )}
                ref={reasonRef}
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  if (error) setError(null);
                }}
                rows={3}
                maxLength={REASON_MAX}
                disabled={pending}
                placeholder={reasonText?.placeholder ?? t("reason.placeholder")}
                className="min-h-20 bg-background"
              />
              <p className="flex justify-between gap-3 text-xs text-muted-foreground">
                <span>{reasonText?.hint ?? t("reason.hint")}</span>
                <span className="tabular-nums" aria-hidden>
                  {reason.length}/{REASON_MAX}
                </span>
              </p>
            </LabeledField>
          )}

          <DialogFooter className="mx-0 mb-0 grid grid-cols-2 gap-3 rounded-none border-0 bg-transparent p-0">
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={pending}
              >
                {t("Cancel")}
              </Button>
            </DialogClose>
            <Button
              type="submit"
              size="lg"
              disabled={pending || confirmDisabled}
              className={
                destructive
                  ? "bg-destructive text-background hover:bg-destructive/90 focus-visible:ring-destructive/30"
                  : "bg-secondary text-primary-foreground hover:bg-secondary/90"
              }
            >
              {pending ? <Spinner /> : (confirmLabel ?? t("Confirm"))}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
