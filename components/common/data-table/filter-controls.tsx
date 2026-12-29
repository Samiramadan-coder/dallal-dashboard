"use client";

import { useId } from "react";
import { XIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";

// The small pieces of a table's toolbar, beside FilterSelect

// A yes/no filter
export function FilterSwitch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  // null when off, so the URL drops the key
  onChange: (value: true | null) => void;
}) {
  const id = useId();

  return (
    <label
      htmlFor={id}
      className="flex h-8 cursor-pointer items-center gap-2 text-xs text-foreground"
    >
      <Switch
        id={id}
        size="sm"
        checked={checked}
        onCheckedChange={(next) => onChange(next || null)}
      />
      {label}
    </label>
  );
}

// A filter set from a row's menu (one store, one seller), cleared from here
export function FilterChip({
  label,
  clearLabel,
  onClear,
}: {
  label: string;
  clearLabel: string;
  onClear: () => void;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-label={clearLabel}
      title={clearLabel}
      onClick={onClear}
    >
      {label}
      <XIcon />
    </Button>
  );
}

export function ClearFilters({ onClear }: { onClear: () => void }) {
  const t = useTranslations("Common.filters");
  return (
    <Button type="button" variant="ghost" size="sm" onClick={onClear}>
      <XIcon />
      {t("clear")}
    </Button>
  );
}

// The server is rendering the new filters
export function FilterSpinner() {
  const t = useTranslations("Common.filters");
  return (
    <Spinner
      aria-label={t("loading")}
      className="size-3.5 text-muted-foreground"
    />
  );
}
