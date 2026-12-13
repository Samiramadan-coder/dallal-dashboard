"use client";

import { useState } from "react";
import { BanknoteIcon, XIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export type PriceRange = { min: number | null; max: number | null };

const toNumber = (text: string) => {
  const value = Number(text);
  return text.trim() === "" || !Number.isFinite(value) || value < 0
    ? null
    : Math.floor(value);
};

// The current price between two amounts, in each listing's own currency.
// Applied with the button, so typing doesn't reload the table per digit
export default function PriceFilter({
  value,
  onChange,
}: {
  value: PriceRange;
  onChange: (value: PriceRange) => void;
}) {
  const t = useTranslations("Listings.filters");
  const format = useFormatter();
  const active = value.min !== null || value.max !== null;

  const [open, setOpen] = useState(false);
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");

  function openChange(next: boolean) {
    // Start from the URL's range each time it opens
    if (next) {
      setMin(value.min?.toString() ?? "");
      setMax(value.max?.toString() ?? "");
    }
    setOpen(next);
  }

  const summary = active
    ? value.min !== null && value.max !== null
      ? `${format.number(value.min)} – ${format.number(value.max)}`
      : value.min !== null
        ? t("priceFrom", { value: format.number(value.min) })
        : t("priceTo", { value: format.number(value.max!) })
    : t("price");

  const next = { min: toNumber(min), max: toNumber(max) };
  const invalid = next.min !== null && next.max !== null && next.min > next.max;

  return (
    <Popover open={open} onOpenChange={openChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={active ? `${t("price")}: ${summary}` : t("price")}
          className={cn(
            "max-w-56",
            active &&
              "border-primary/50 bg-primary/10 text-foreground hover:bg-primary/15",
          )}
        >
          <BanknoteIcon />
          <span className="truncate">{summary}</span>
        </Button>
      </PopoverTrigger>

      <PopoverContent align="start" className="w-64 p-3">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (invalid) return;
            onChange(next);
            setOpen(false);
          }}
        >
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              {t("priceMin")}
              <Input
                type="number"
                inputMode="numeric"
                min={0}
                value={min}
                onChange={(event) => setMin(event.target.value)}
                className="h-8 text-xs"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              {t("priceMax")}
              <Input
                type="number"
                inputMode="numeric"
                min={0}
                value={max}
                onChange={(event) => setMax(event.target.value)}
                aria-invalid={invalid || undefined}
                className="h-8 text-xs"
              />
            </label>
          </div>
          {invalid && (
            <p className="mt-1.5 text-[11px] text-destructive">
              {t("priceInvalid")}
            </p>
          )}

          <div className="mt-3 flex gap-2">
            {active && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                onClick={() => {
                  onChange({ min: null, max: null });
                  setOpen(false);
                }}
              >
                <XIcon />
                {t("priceClear")}
              </Button>
            )}
            <Button
              type="submit"
              size="sm"
              className="ms-auto"
              disabled={invalid}
            >
              {t("priceApply")}
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}
