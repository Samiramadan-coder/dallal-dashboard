"use client";

import { useEffect, useId, useState } from "react";
import { PlusIcon, SendIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { getAudience, sendBroadcast } from "@/lib/actions/notifications";
import type { Country } from "@/types/countries";
import {
  CHANNELS,
  LEVELS,
  LINK_SCREENS,
  needsLinkId,
  SEGMENTS,
  type Audience,
  type AudiencePayload,
  type Channel,
  type Level,
  type LinkScreen,
  type Segment,
} from "@/types/notifications";
import type { Locale } from "@/types/shared";
import type { Plan } from "@/types/subscriptions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { LabeledField } from "@/components/form/labeled-field";

// The API's limits
const TITLE_MAX = 80;
const BODY_MAX = 180;

// Stands for "no filter" / "no link": Radix Select can't hold ""
const NONE = "none";

const EMPTY = {
  segment: "all" as Segment,
  level: "phone_verified" as Level,
  plan: NONE,
  titleAr: "",
  titleEn: "",
  bodyAr: "",
  bodyEn: "",
  channels: ["push", "in_app"] as Channel[],
  link: NONE,
  linkId: "",
  scheduledAt: "",
};

export default function ComposeDialog({
  countries,
  plans,
}: {
  // The admin's countries
  countries: Country[];
  plans: Plan[];
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Notifications");
  const tCommon = useTranslations("Common");
  const id = useId();
  const [open, setOpen] = useState(false);
  const [country, setCountry] = useState(countries[0]?.id ?? 0);
  const [form, setForm] = useState(EMPTY);
  const [pending, setPending] = useState(false);
  const [counted, setCounted] = useState<{ key: string; value: Audience }>();

  const set = <K extends keyof typeof EMPTY>(
    key: K,
    value: (typeof EMPTY)[K],
  ) => setForm((current) => ({ ...current, [key]: value }));

  const waitlist = form.segment === "waitlist";
  const channels: Channel[] = waitlist ? ["email"] : form.channels;

  const audience: AudiencePayload = {
    country_id: country,
    segment: form.segment,
    level: form.segment === "level" ? form.level : undefined,
    plan:
      form.segment === "merchants" && form.plan !== NONE
        ? form.plan
        : undefined,
  };
  const audienceKey = JSON.stringify(audience);
  const count = counted?.key === audienceKey ? counted.value : undefined;

  // The reach of the chosen audience, asked again when it changes
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    getAudience(JSON.parse(audienceKey) as AudiencePayload).then((result) => {
      if (!cancelled && result.ok) {
        setCounted({ key: audienceKey, value: result.data });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open, audienceKey]);

  const link = form.link === NONE ? undefined : (form.link as LinkScreen);
  const ready =
    country > 0 &&
    [form.titleAr, form.titleEn, form.bodyAr, form.bodyEn].every((value) =>
      value.trim(),
    ) &&
    channels.length > 0 &&
    (!link || !needsLinkId(link) || Number(form.linkId) > 0);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready) return;
    setPending(true);
    const result = await sendBroadcast({
      ...audience,
      title: { ar: form.titleAr.trim(), en: form.titleEn.trim() },
      body: { ar: form.bodyAr.trim(), en: form.bodyEn.trim() },
      channels,
      link: link && {
        screen: link,
        id: needsLinkId(link) ? Number(form.linkId) : undefined,
      },
      scheduled_at: form.scheduledAt.replace("T", " ") || undefined,
    });
    setPending(false);
    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return;
    }
    toast.success(result.data.message || t("compose.success"));
    setForm(EMPTY);
    setOpen(false);
  }

  const select = (
    name: string,
    label: string,
    value: string,
    onChange: (value: string) => void,
    options: { value: string; label: string }[],
  ) => (
    <LabeledField id={`${id}-${name}`} label={label}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={`${id}-${name}`} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </LabeledField>
  );

  const text = (
    name: "titleAr" | "titleEn" | "bodyAr" | "bodyEn",
    max: number,
  ) => {
    const Control = name.startsWith("title") ? Input : Textarea;
    return (
      <LabeledField id={`${id}-${name}`} label={t(`compose.${name}`)} required>
        <Control
          id={`${id}-${name}`}
          dir={name.endsWith("Ar") ? "rtl" : "ltr"}
          maxLength={max}
          value={form[name]}
          onChange={(event) => set(name, event.target.value)}
        />
        <span
          aria-hidden
          className="text-end text-[11px] text-muted-foreground tabular-nums"
        >
          {form[name].length}/{max}
        </span>
      </LabeledField>
    );
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DialogTrigger asChild>
        <Button type="button" size="sm">
          <PlusIcon />
          {t("compose.button")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto p-6 sm:max-w-2xl">
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <DialogHeader>
            <DialogTitle>{t("compose.title")}</DialogTitle>
            <DialogDescription>{t("compose.description")}</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            {select(
              "country",
              t("compose.country"),
              String(country),
              (value) => setCountry(Number(value)),
              countries.map((item) => ({
                value: String(item.id),
                label: item.name[locale],
              })),
            )}
            {select(
              "segment",
              t("compose.segment"),
              form.segment,
              (value) => set("segment", value as Segment),
              SEGMENTS.map((value) => ({
                value,
                label: t(`segments.${value}`),
              })),
            )}
            {form.segment === "level" &&
              select(
                "level",
                t("compose.level"),
                form.level,
                (value) => set("level", value as Level),
                LEVELS.map((value) => ({ value, label: t(`levels.${value}`) })),
              )}
            {form.segment === "merchants" &&
              select(
                "plan",
                t("compose.plan"),
                form.plan,
                (value) => set("plan", value),
                [
                  { value: NONE, label: t("compose.allPlans") },
                  ...plans.map((plan) => ({
                    value: plan.key,
                    label: plan.name[locale],
                  })),
                ],
              )}
          </div>

          <p aria-live="polite" className="text-xs text-muted-foreground">
            {count
              ? t("compose.reach", {
                  recipients: count.recipients,
                  device: count.with_device,
                  email: count.with_email,
                })
              : t("compose.counting")}
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            {text("titleAr", TITLE_MAX)}
            {text("titleEn", TITLE_MAX)}
            {text("bodyAr", BODY_MAX)}
            {text("bodyEn", BODY_MAX)}
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">
              {t("compose.channels")}
            </legend>
            <div className="flex flex-wrap gap-4">
              {CHANNELS.map((value) => (
                <label key={value} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={channels.includes(value)}
                    disabled={waitlist}
                    onCheckedChange={(checked) =>
                      set(
                        "channels",
                        checked === true
                          ? [...form.channels, value]
                          : form.channels.filter((item) => item !== value),
                      )
                    }
                  />
                  {t(`channels.${value}`)}
                </label>
              ))}
            </div>
            {waitlist && (
              <p className="text-xs text-muted-foreground">
                {t("compose.emailOnly")}
              </p>
            )}
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            {select(
              "link",
              t("compose.link"),
              form.link,
              (value) => set("link", value),
              [
                { value: NONE, label: t("compose.noLink") },
                ...LINK_SCREENS.map((value) => ({
                  value,
                  label: t(`screens.${value}`),
                })),
              ],
            )}
            {link && needsLinkId(link) && (
              <LabeledField
                id={`${id}-linkId`}
                label={t("compose.linkId")}
                required
              >
                <Input
                  id={`${id}-linkId`}
                  inputMode="numeric"
                  value={form.linkId}
                  onChange={(event) =>
                    set("linkId", event.target.value.replace(/\D/g, ""))
                  }
                />
              </LabeledField>
            )}
            <LabeledField id={`${id}-when`} label={t("compose.when")}>
              <Input
                id={`${id}-when`}
                type="datetime-local"
                value={form.scheduledAt}
                onChange={(event) => set("scheduledAt", event.target.value)}
              />
              <span className="text-[11px] text-muted-foreground">
                {t("compose.whenHint")}
              </span>
            </LabeledField>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => setOpen(false)}
            >
              {tCommon("Cancel")}
            </Button>
            <Button type="submit" disabled={pending || !ready}>
              {pending ? <Spinner aria-hidden /> : <SendIcon />}
              {form.scheduledAt ? t("compose.schedule") : t("compose.send")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
