"use client";

import { useState } from "react";
import Image from "next/image";
import { CheckIcon, MinusIcon, SlidersHorizontalIcon } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { dynamicMessages } from "@/lib/dynamic-messages";
import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import {
  BILLING_CYCLES,
  type BillingCycle,
  type BoostPrice,
  type Plan,
  type PlanPrice,
} from "@/types/subscriptions";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import EditBtn from "@/components/reusable/edit-btn";
import StatusBadge from "@/components/reusable/status-badge";
import BoostPricesCard from "./boost-prices-card";
import LimitsDialog, { isLimitFlag } from "./limits-dialog";
import PriceDialog, { type PriceTarget } from "./price-dialog";

// Every plan as a card: its limits, then its price per country and cycle.
// Boost prices close the page
export default function PlansView({
  plans,
  boostPrices,
  countries,
  canEdit,
  canEditLimits,
}: {
  plans: Plan[];
  boostPrices: BoostPrice[];
  // The admin's countries: one price row each, set or not
  countries: Country[];
  // subscriptions.edit: prices
  canEdit: boolean;
  // subscriptions.edit and an admin of every country: limits
  canEditLimits: boolean;
}) {
  // Kept after closing, so the dialogs animate out with their content
  const [price, setPrice] = useState<PriceTarget>();
  const [priceOpen, setPriceOpen] = useState(false);
  const [limitsPlan, setLimitsPlan] = useState<Plan>();
  const [limitsOpen, setLimitsOpen] = useState(false);
  // Bumped on every open: a reopened dialog starts from the saved values
  const [opened, setOpened] = useState(0);

  return (
    <div className="flex flex-col gap-4">
      {plans.map((plan) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          countries={countries}
          canEdit={canEdit}
          canEditLimits={canEditLimits}
          onEditPrice={(target) => {
            setPrice(target);
            setOpened((n) => n + 1);
            setPriceOpen(true);
          }}
          onEditLimits={() => {
            setLimitsPlan(plan);
            setOpened((n) => n + 1);
            setLimitsOpen(true);
          }}
        />
      ))}

      <BoostPricesCard
        prices={boostPrices}
        countries={countries}
        canEdit={canEdit}
      />

      {price && (
        <PriceDialog
          key={`price-${opened}`}
          target={price}
          open={priceOpen}
          onOpenChange={setPriceOpen}
        />
      )}

      {limitsPlan && (
        <LimitsDialog
          key={`limits-${opened}`}
          plan={limitsPlan}
          open={limitsOpen}
          onOpenChange={setLimitsOpen}
        />
      )}
    </div>
  );
}

function PlanCard({
  plan,
  countries,
  canEdit,
  canEditLimits,
  onEditPrice,
  onEditLimits,
}: {
  plan: Plan;
  countries: Country[];
  canEdit: boolean;
  canEditLimits: boolean;
  onEditPrice: (target: PriceTarget) => void;
  onEditLimits: () => void;
}) {
  const t = useTranslations("Settings.plansPricing");
  const tLimits = dynamicMessages(
    useTranslations("Settings.plansPricing.limits"),
  );
  const tCycle = useTranslations("Subscriptions.cycles");
  const locale = useLocale() as Locale;
  const format = useFormatter();

  // country id → cycle → price
  const prices = new Map<number, Partial<Record<string, PlanPrice>>>();
  for (const item of plan.prices) {
    prices.set(item.country_id, {
      ...prices.get(item.country_id),
      [item.cycle]: item,
    });
  }

  // The admin's countries first, then any priced country not in that list
  // (shown read-only by code)
  const known = new Set(countries.map((country) => country.id));
  const extra = plan.prices.filter(
    (item, index, all) =>
      !known.has(item.country_id) &&
      all.findIndex((other) => other.country_id === item.country_id) === index,
  );

  const limitValue = (key: string, value: number | null) => {
    if (isLimitFlag(key)) {
      return value ? (
        <CheckIcon aria-label={t("yes")} className="size-4 text-secondary" />
      ) : (
        <MinusIcon
          aria-label={t("no")}
          className="size-4 text-muted-foreground"
        />
      );
    }
    return value === null ? t("unlimited") : format.number(value);
  };

  const priceCell = (
    country: Country | null,
    cycle: BillingCycle,
    row?: PlanPrice,
  ) => (
    <span className="inline-flex items-center gap-1">
      {row ? (
        <span className="font-medium tabular-nums">{row.amount.formatted}</span>
      ) : (
        <span className="text-muted-foreground">{t("notSet")}</span>
      )}
      {canEdit && country && (
        <EditBtn
          aria-label={t("editPrice", { cycle: tCycle(cycle) })}
          onClick={() =>
            onEditPrice({
              plan,
              country,
              cycle,
              amount: row?.amount.amount ?? null,
            })
          }
        />
      )}
    </span>
  );

  return (
    <section
      aria-labelledby={`plan-${plan.id}`}
      className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5"
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <h2 id={`plan-${plan.id}`} className="text-base font-semibold">
              {plan.name[locale]}
            </h2>
            <StatusBadge status={plan.is_active ? "active" : "inactive"} />
          </div>
          <p className="text-xs text-muted-foreground">
            {plan.trial_days > 0
              ? t("trial", { days: plan.trial_days })
              : t("noTrial")}
          </p>
        </div>

        {canEditLimits && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onEditLimits}
          >
            <SlidersHorizontalIcon />
            {t("editLimits")}
          </Button>
        )}
      </header>

      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold">{t("limitsTitle")}</h3>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(plan.limits).map(([key, value]) => (
            <div
              key={key}
              className="flex items-center justify-between gap-3 border-b border-border pb-2 text-sm"
            >
              <dt className="text-muted-foreground">
                {tLimits.has(key) ? tLimits(key) : key}
              </dt>
              <dd className="font-medium tabular-nums">
                {limitValue(key, value)}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-sm font-semibold">{t("pricesTitle")}</h3>
          <p className="text-xs text-muted-foreground">{t("pricesHint")}</p>
        </div>

        {countries.length === 0 && extra.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noCountries")}</p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("country")}</TableHead>
                  {BILLING_CYCLES.map((cycle) => (
                    <TableHead key={cycle}>{tCycle(cycle)}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {countries.map((country) => {
                  const row = prices.get(country.id);
                  return (
                    <TableRow key={country.id}>
                      <TableCell>
                        <span className="flex items-center gap-2">
                          <Image
                            src={country.flag}
                            alt=""
                            width={20}
                            height={14}
                            className="h-3.5 w-5 rounded-xs object-cover"
                          />
                          {country.name[locale]}
                        </span>
                      </TableCell>
                      {BILLING_CYCLES.map((cycle) => (
                        <TableCell key={cycle}>
                          {priceCell(country, cycle, row?.[cycle])}
                        </TableCell>
                      ))}
                    </TableRow>
                  );
                })}
                {extra.map((item) => {
                  const row = prices.get(item.country_id);
                  return (
                    <TableRow key={`extra-${item.country_id}`}>
                      <TableCell>{item.country}</TableCell>
                      {BILLING_CYCLES.map((cycle) => (
                        <TableCell key={cycle}>
                          {priceCell(null, cycle, row?.[cycle])}
                        </TableCell>
                      ))}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </section>
  );
}
