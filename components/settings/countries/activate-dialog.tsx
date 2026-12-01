"use client";

import {
  CircleCheckIcon,
  CircleHelpIcon,
  CircleXIcon,
  Rocket,
  TriangleAlertIcon,
} from "lucide-react";

import { toast } from "sonner";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import { toFormData } from "@/lib/api/form-data";
import type { Locale } from "@/types/shared";
import { Skeleton } from "@/components/ui/skeleton";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import { getCountryReadiness, saveCountry } from "@/lib/actions/countries";
import {
  READINESS_ITEMS,
  type Country,
  type ReadinessItem,
} from "@/types/countries";

type Readiness =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; items: ReadinessItem[] };

// Confirms making a country Live, with a checklist of what it needs first:
// gold prices, cities, ID types and terms. Missing items only warn: the
// backend decides whether the country is ready (refusing with a message if
// not), clears its cache and notifies the waitlist. Mounted fresh per
// opening (see data-preview), so the checklist is always current
export default function ActivateDialog({
  country,
  open,
  onOpenChange,
}: {
  country: Country;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Settings.Countries.Activate");
  const tCommon = useTranslations("Common");
  const countryName = country.name[locale];

  const [readiness, setReadiness] = useState<Readiness>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    // useEffect can't take an async callback, so it runs one inside
    async function load() {
      const result = await getCountryReadiness({
        id: country.id,
        gold_price_source_id: country.gold_price_source_id,
        terms_page_id: country.terms_page_id,
      });
      if (cancelled) return;
      setReadiness(
        result.ok
          ? { status: "ready", items: result.data }
          : { status: "error" },
      );
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [country.id, country.gold_price_source_id, country.terms_page_id]);

  const missing =
    readiness.status === "ready"
      ? readiness.items.filter((item) => item.state === "missing").length
      : 0;

  async function activate() {
    // A full update with the country's current settings, so nothing but
    // the status changes even if the API treats missing fields as cleared
    const result = await saveCountry(
      toFormData({
        name: country.name,
        code: country.code,
        currency: country.currency,
        vat_rate: country.vat_rate,
        rounding_step: country.rounding_step,
        gold_price_source_id: country.gold_price_source_id,
        sort: country.sort,
        status: "live",
        is_active: true,
      }),
      country.id,
    );

    if (!result.ok) {
      toast.error(result.message || tCommon("UpdateFailed"));
      return false;
    }

    toast.success(
      result.data.message || t("activated", { country: countryName }),
    );
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      icon={Rocket}
      title={t("title", { country: countryName })}
      description={`${t("description")} ${t("waitlist", {
        count: country.waitlist_count ?? 0,
      })}`}
      confirmLabel={missing > 0 ? t("confirmAnyway") : t("confirm")}
      confirmDisabled={readiness.status === "loading"}
      requireReason={false}
      onConfirm={activate}
    >
      <section
        aria-labelledby={`readiness-${country.id}`}
        aria-busy={readiness.status === "loading"}
        className="flex flex-col gap-3"
      >
        <h3
          id={`readiness-${country.id}`}
          className="text-sm font-semibold text-foreground"
        >
          {t("Checklist.title")}
        </h3>

        {readiness.status === "error" ? (
          <p className="rounded-lg bg-muted px-3 py-2.5 text-sm text-muted-foreground">
            {t("Checklist.loadFailed")}
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
            {readiness.status === "loading"
              ? READINESS_ITEMS.map((key) => (
                  <li key={key} className="flex items-center gap-3 px-3 py-2.5">
                    <Skeleton className="size-5 rounded-full" />
                    <Skeleton className="h-4 w-40" />
                  </li>
                ))
              : readiness.items.map((item) => (
                  <ChecklistRow
                    key={item.key}
                    item={item}
                    countryId={country.id}
                  />
                ))}
          </ul>
        )}

        {missing > 0 && (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
          >
            <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
            {t("Checklist.missingWarning", { count: missing })}
          </p>
        )}
      </section>
    </ConfirmDialog>
  );
}

const STATE_ICONS = {
  ready: { icon: CircleCheckIcon, className: "text-secondary" },
  missing: { icon: CircleXIcon, className: "text-destructive" },
  unknown: { icon: CircleHelpIcon, className: "text-muted-foreground" },
} as const;

// Where each item is fixed, for the ones with a page of their own. The
// gold price source is set in the country's edit form; terms have no
// screen in the dashboard yet
const FIX_LINKS: Partial<Record<ReadinessItem["key"], string>> = {
  cities: "cities",
  idTypes: "id-types",
};

function ChecklistRow({
  item,
  countryId,
}: {
  item: ReadinessItem;
  countryId: number;
}) {
  const t = useTranslations("Settings.Countries.Activate.Checklist");
  const { icon: Icon, className } = STATE_ICONS[item.state];
  const fix = FIX_LINKS[item.key];

  function describe() {
    if (item.state === "unknown") return t("unknown");
    if (item.key === "goldPrices") {
      if (item.reason === "noPrices") return t("goldPrices.noPrices");
      if (item.state === "missing") return t("goldPrices.missing");
      // No name without metal_prices.view
      return item.source
        ? t("goldPrices.ready", { source: item.source })
        : t("goldPrices.assigned");
    }
    if (item.key === "terms") return t(`terms.${item.state}`);
    return t(`${item.key}.${item.state}`, { count: item.count ?? 0 });
  }

  return (
    <li className="flex items-center gap-3 px-3 py-2.5">
      <Icon className={cn("size-5 shrink-0", className)} aria-hidden />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-medium text-foreground">
          {t(`${item.key}.label`)}
          <span className="sr-only">: {t(`state.${item.state}`)}</span>
        </span>
        <span className="text-xs text-muted-foreground">{describe()}</span>
      </span>
      {fix && item.state === "missing" && (
        <Link
          href={`/settings/countries/${countryId}/${fix}`}
          className="shrink-0 text-xs font-medium text-secondary underline-offset-4 hover:underline"
        >
          {t("fix")}
        </Link>
      )}
    </li>
  );
}
