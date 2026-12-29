"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Radix Select can't hold an empty value; this one stands for "no filter"
const ALL = "all";

export type FilterOption<T extends string> = {
  value: T;
  label: string;
  // Beside the label in the list, e.g. a flag
  icon?: ReactNode;
};

// One choice in a table's toolbar; null is "no filter"
export default function FilterSelect<T extends string>({
  label,
  allLabel,
  value,
  options,
  onChange,
  fallback,
  className,
}: {
  label: string;
  // The "no filter" choice; left out when there is always a value
  allLabel?: string;
  value: T | null;
  options: FilterOption<T>[];
  onChange: (value: T | null) => void;
  // Names a value from a link that isn't in the options (default: as is)
  fallback?: string;
  // The trigger's width (default w-40)
  className?: string;
}) {
  const selected =
    value === null
      ? allLabel
      : (options.find((option) => option.value === value)?.label ??
        fallback ??
        value);

  return (
    <Select
      value={value ?? ALL}
      onValueChange={(next) =>
        onChange(options.find((option) => option.value === next)?.value ?? null)
      }
    >
      <SelectTrigger
        aria-label={label}
        className={cn("h-8 w-40 bg-card text-xs", className)}
      >
        {/* As children, so the server HTML already shows the choice (Radix
            fills an empty SelectValue only after hydration) */}
        <SelectValue>{selected}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {allLabel !== undefined && (
          <SelectItem value={ALL}>{allLabel}</SelectItem>
        )}
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.icon ? (
              <span className="flex items-center gap-1.5">
                {option.icon}
                {option.label}
              </span>
            ) : (
              option.label
            )}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
