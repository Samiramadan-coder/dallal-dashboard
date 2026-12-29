"use client";

import { useFormatter, useTranslations } from "next-intl";

import { humanize } from "@/lib/utils";
import { DATE_TIME } from "@/lib/date-formats";
import type { Money } from "@/types/subscriptions";
import {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
} from "@/components/reusable/details-drawer";
import Dash from "@/components/reusable/dash";
import type { Current } from "./rules";

// The price parts in order. Jewellery has gold value, making and stones;
// bullion has metal value and premium. VAT always shows
const BREAKDOWN_PARTS = [
  "gold_value",
  "metal_value",
  "making",
  "stones",
  "premium",
  "vat",
] as const;

// What it costs, and how the API got there
export function Price({ listing }: { listing: Current }) {
  const format = useFormatter();
  const t = useTranslations("Listings.details");

  return (
    <Section title={t("price")}>
      <DrawerDetails>
        <Detail label={t("pricingMode")}>
          {listing.badge_label ||
            (listing.pricing_mode === "live" || listing.pricing_mode === "fixed"
              ? t(`pricingModes.${listing.pricing_mode}`)
              : humanize(listing.pricing_mode))}
        </Detail>
        {listing.fixed_price && (
          <Detail label={t("fixedPrice")}>
            <MoneyValue money={listing.fixed_price} />
          </Detail>
        )}
        {listing.min_price && (
          <Detail label={t("minPrice")}>
            <MoneyValue money={listing.min_price} />
          </Detail>
        )}
        {listing.fair_price && (
          <Detail label={t("fairPrice")}>
            <MoneyValue money={listing.fair_price} />
          </Detail>
        )}
      </DrawerDetails>

      {listing.price_breakdown ? (
        <dl className="flex flex-col gap-1.5 rounded-lg border border-border p-3 text-[13px]">
          {BREAKDOWN_PARTS.filter(
            (key) => key === "vat" || listing.price_breakdown?.[key],
          ).map((key) => (
            <div key={key} className="flex items-center justify-between">
              <dt className="text-muted-foreground">{t(`breakdown.${key}`)}</dt>
              <dd className="tabular-nums">
                <MoneyValue money={listing.price_breakdown?.[key] ?? null} />
              </dd>
            </div>
          ))}
          <div className="mt-1 flex items-center justify-between border-t border-border pt-2 font-semibold text-foreground">
            <dt>{t("breakdown.total")}</dt>
            <dd className="tabular-nums">
              <MoneyValue
                money={listing.price_breakdown.total ?? listing.price}
              />
            </dd>
          </div>
        </dl>
      ) : (
        <p className="text-[13px] font-semibold text-foreground">
          <MoneyValue money={listing.price} />
        </p>
      )}
      {(listing.price_breakdown?.updated_at || listing.price_updated_at) && (
        <p className="text-[11px] text-muted-foreground">
          {t("priceUpdated", {
            date: format.dateTime(
              new Date(
                (listing.price_breakdown?.updated_at ||
                  listing.price_updated_at) as string,
              ),
              DATE_TIME,
            ),
          })}
        </p>
      )}
    </Section>
  );
}

// The API's own formatting ("1,600 د.إ"), or "—"
function MoneyValue({ money }: { money: Money | null | undefined }) {
  if (!money) return <Dash />;
  return <span className="tabular-nums">{money.formatted}</span>;
}
