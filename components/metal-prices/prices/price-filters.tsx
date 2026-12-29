"use client";

import { useId } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";

import { useQueryParam } from "./use-set-query";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  MARKET_TIME_ZONES,
  PRICE_UNITS,
  isPriceUnit,
  type PriceUnit,
} from "@/constants/metal-prices";
import type { MetalSource } from "@/types/metal-prices";

// Market and unit live in the URL (?country=AE&unit=tola), so the server
// page renders the matching prices and the view can be shared as a link
export default function PriceFilters({
  countries,
  country,
  unit,
}: {
  countries: MetalSource["country"][];
  country: string;
  unit: PriceUnit;
}) {
  const id = useId();
  const format = useFormatter();
  const t = useTranslations("MetalPrices.prices");
  // Re-renders every minute so the clock stays current
  const now = useNow({ updateInterval: 60_000 });

  const [market, setMarket, marketPending] = useQueryParam("country", country);
  const [weight, setWeight, weightPending] = useQueryParam("unit", unit);
  const pending = marketPending || weightPending;

  const current = countries.find((c) => c.code === market);

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex items-center gap-2">
        <Label
          htmlFor={`${id}-market`}
          className="text-xs text-muted-foreground"
        >
          {t("filters.market")}
        </Label>
        <Select value={market} onValueChange={setMarket}>
          <SelectTrigger id={`${id}-market`} className="h-9 w-52 bg-card">
            {/* Children so the server HTML already shows the choice:
                Radix fills an empty SelectValue only after hydration */}
            <SelectValue>{current?.name}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {countries.map((c) => (
              <SelectItem key={c.id} value={c.code}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-2">
        <Label htmlFor={`${id}-unit`} className="text-xs text-muted-foreground">
          {t("filters.unit")}
        </Label>
        <Select value={weight} onValueChange={setWeight}>
          <SelectTrigger id={`${id}-unit`} className="h-9 w-36 bg-card">
            <SelectValue>
              {isPriceUnit(weight) && t(`units.${weight}`)}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(PRICE_UNITS) as PriceUnit[]).map((u) => (
              <SelectItem key={u} value={u}>
                {t(`units.${u}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <p className="text-xs text-muted-foreground">
        {t("filters.note", {
          currency: current?.currency ?? "",
          time: format.dateTime(now, {
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23",
            // undefined (unknown market) falls back to the viewer's zone
            timeZone: MARKET_TIME_ZONES[market],
          }),
        })}
      </p>

      {/* The server is rendering the new market or unit */}
      {pending && <Spinner className="size-3.5 text-muted-foreground" />}
    </div>
  );
}
