"use client";

import { useFormatter } from "next-intl";

import { cn } from "@/lib/utils";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type FilterTab<T extends string> = {
  value: T;
  label: string;
  // Rows behind the tab, when the API reports it
  count?: number;
};

// Underlined tabs for the table's `tabs` slot (e.g. All / Active /
// Inactive), above its card. Look only: the caller keeps the value (usually
// in the URL)
export default function FilterTabs<T extends string>({
  tabs,
  value,
  onValueChange,
  className,
}: {
  tabs: FilterTab<T>[];
  value: T;
  onValueChange: (value: T) => void;
  className?: string;
}) {
  const format = useFormatter();

  return (
    <Tabs
      value={value}
      onValueChange={(next) => onValueChange(next as T)}
      // Scrolls sideways on phones instead of wrapping onto two lines
      className={cn("overflow-x-auto", className)}
    >
      <TabsList className="h-auto w-max group-data-horizontal/tabs:h-auto justify-start gap-6 rounded-none bg-transparent p-0">
        {tabs.map((tab) => (
          <TabsTrigger
            key={tab.value}
            value={tab.value}
            className="h-10 flex-none gap-2 focus-visible:border-b-primary focus-visible:ring-0 focus-visible:outline-none rounded-none border-0 border-b-2 border-transparent bg-transparent px-0.5 text-sm font-medium text-muted-foreground shadow-none transition-colors after:hidden hover:bg-transparent hover:text-foreground data-active:border-primary data-active:bg-transparent data-active:font-semibold data-active:text-foreground data-active:shadow-none group-data-[variant=default]/tabs-list:data-active:shadow-none dark:data-active:border-primary dark:data-active:bg-transparent dark:data-active:text-foreground"
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className="min-w-5 rounded-full bg-muted px-1.5 py-px text-[10px] text-muted-foreground tabular-nums">
                {format.number(tab.count)}
              </span>
            )}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
