"use client";

import { useId, useState } from "react";
import { RotateCcwIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { resetTemplate, saveTemplate } from "@/lib/actions/notifications";
import type { ActionResult } from "@/lib/api/errors";
import type { NotificationTemplate } from "@/types/notifications";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { LabeledField } from "@/components/form/labeled-field";

// The API's limits
const TITLE_MAX = 120;
const BODY_MAX = 500;

// Mounted per template (key)
export default function TemplateDialog({
  template,
  canEdit,
  onClose,
}: {
  template: NotificationTemplate;
  // notifications.edit
  canEdit: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("Notifications");
  const tCommon = useTranslations("Common");
  const id = useId();
  const [form, setForm] = useState({
    titleAr: template.title.ar,
    titleEn: template.title.en,
    bodyAr: template.body?.ar ?? "",
    bodyEn: template.body?.en ?? "",
  });
  const [pending, setPending] = useState(false);
  const withBody = template.body_editable;

  const ready = [
    form.titleAr,
    form.titleEn,
    ...(withBody ? [form.bodyAr, form.bodyEn] : []),
  ].every((value) => value.trim());

  async function run(
    action: () => Promise<ActionResult<{ message?: string }>>,
  ) {
    setPending(true);
    const result = await action();
    setPending(false);
    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return;
    }
    toast.success(result.data.message || t("templates.saved"));
    onClose();
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready) return;
    void run(() =>
      saveTemplate(template.type, {
        title: { ar: form.titleAr.trim(), en: form.titleEn.trim() },
        body: withBody
          ? { ar: form.bodyAr.trim(), en: form.bodyEn.trim() }
          : undefined,
      }),
    );
  }

  const field = (name: keyof typeof form, max: number) => {
    const Control = name.startsWith("title") ? Input : Textarea;
    return (
      <LabeledField id={`${id}-${name}`} label={t(`compose.${name}`)}>
        <Control
          id={`${id}-${name}`}
          dir={name.endsWith("Ar") ? "rtl" : "ltr"}
          maxLength={max}
          readOnly={!canEdit}
          value={form[name]}
          onChange={(event) =>
            setForm((current) => ({ ...current, [name]: event.target.value }))
          }
        />
      </LabeledField>
    );
  };

  return (
    <Dialog open onOpenChange={(next) => !next && !pending && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto p-6 sm:max-w-2xl">
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <DialogHeader>
            <DialogTitle>{t("templates.title")}</DialogTitle>
            <DialogDescription>
              <span dir="ltr">{template.type}</span> ·{" "}
              {t("templates.everyCountry")}
            </DialogDescription>
          </DialogHeader>

          {template.placeholders.length > 0 && (
            <p className="text-xs text-muted-foreground">
              {t("templates.placeholders")}:{" "}
              <span dir="ltr" className="font-mono text-foreground">
                {template.placeholders.map((name) => `:${name}`).join("  ")}
              </span>
            </p>
          )}
          {!withBody && (
            <p className="text-xs text-muted-foreground">
              {t("templates.titleOnly")}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {field("titleAr", TITLE_MAX)}
            {field("titleEn", TITLE_MAX)}
            {withBody && field("bodyAr", BODY_MAX)}
            {withBody && field("bodyEn", BODY_MAX)}
          </div>

          {canEdit && (
            <DialogFooter>
              {template.is_changed && (
                <Button
                  type="button"
                  variant="outline"
                  className="sm:me-auto"
                  disabled={pending}
                  title={t("templates.resetDescription")}
                  onClick={() => void run(() => resetTemplate(template.type))}
                >
                  <RotateCcwIcon />
                  {t("templates.reset")}
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={onClose}
              >
                {tCommon("Cancel")}
              </Button>
              <Button type="submit" disabled={pending || !ready}>
                {pending && <Spinner aria-hidden />}
                {t("templates.save")}
              </Button>
            </DialogFooter>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
