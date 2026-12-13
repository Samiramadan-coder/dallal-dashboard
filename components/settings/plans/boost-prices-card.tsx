"use client";

import { useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";

import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import {
  BOOST_KINDS,
  type BoostKind,
  type BoostPrice,
} from "@/types/subscriptions";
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
import BoostPriceDialog, { type BoostTarget } from "./boost-price-dialog";

// What bump, featured and pinned cost in each of the admin's countries,
// each editable on its own
export default function BoostPricesCard({
  prices,
  countries,
  canEdit,
}: {
  prices: BoostPrice[];
  // The admin's countries: one row each, set or not
  countries: Country[];
  // subscriptions.edit
  canEdit: boolean;
}) {
  const t = useTranslations("Settings.plansPricing");
  const tBoost = useTranslations("Settings.plansPricing.boost");
  const locale = useLocale() as Locale;

  // Kept after closing, so the dialog animates out with its content
  const [target, setTarget] = useState<BoostTarget>();
  const [open, setOpen] = useState(false);
  // Bumped on every open: a reopened dialog starts from the saved values
  const [opened, setOpened] = useState(0);

  // country id → kind → price
  const byCountry = new Map<number, Partial<Record<string, BoostPrice>>>();
  for (const item of prices) {
    byCountry.set(item.country_id, {
      ...byCountry.get(item.country_id),
      [item.kind]: item,
    });
  }

  const cell = (country: Country, kind: BoostKind) => {
    const price = byCountry.get(country.id)?.[kind];
    return (
      <span className="inline-flex flex-wrap items-center gap-1.5">
        {price ? (
          <span className="flex flex-col gap-0.5">
            <span className="font-medium tabular-nums">
              {price.amount.formatted}
            </span>
            {price.duration_days !== null && (
              <span className="text-[11px] text-muted-foreground">
                {tBoost("days", { count: price.duration_days })}
              </span>
            )}
          </span>
        ) : (
          <span className="text-muted-foreground">{t("notSet")}</span>
        )}
        {price && !price.is_active && (
          <StatusBadge status="inactive" label={tBoost("inactive")} />
        )}
        {canEdit && (
          <EditBtn
            aria-label={tBoost("edit", { kind: tBoost(`kinds.${kind}`) })}
            onClick={() => {
              setTarget({ country, kind, current: price });
              setOpened((n) => n + 1);
              setOpen(true);
            }}
          />
        )}
      </span>
    );
  };

  return (
    <section
      aria-labelledby="boost-prices"
      className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-col gap-0.5">
        <h2 id="boost-prices" className="text-base font-semibold">
          {tBoost("title")}
        </h2>
        <p className="text-xs text-muted-foreground">{tBoost("hint")}</p>
      </div>

      {countries.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("noCountries")}</p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("country")}</TableHead>
                {BOOST_KINDS.map((kind) => (
                  <TableHead key={kind}>{tBoost(`kinds.${kind}`)}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {countries.map((country) => (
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
                  {BOOST_KINDS.map((kind) => (
                    <TableCell key={kind}>{cell(country, kind)}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {target && (
        <BoostPriceDialog
          key={opened}
          target={target}
          open={open}
          onOpenChange={setOpen}
        />
      )}
    </section>
  );
}
