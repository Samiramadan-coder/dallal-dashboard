"use client";

import { useId } from "react";
import { Collapsible } from "radix-ui";
import { ChevronDown } from "lucide-react";

// One managed list: an icon, a title, a line saying where the list is used,
// its item count and an optional action (e.g. "Add type", usable while
// closed). The content is mounted by the caller, which can load it on the
// first open through onOpenChange
export default function ListCard({
  icon,
  title,
  description,
  count,
  action,
  onOpenChange,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  count?: number;
  action?: React.ReactNode;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}) {
  const id = useId();

  return (
    <Collapsible.Root
      onOpenChange={onOpenChange}
      className="group/list rounded-xl border bg-card transition-shadow data-[state=open]:shadow-sm"
    >
      <section aria-labelledby={`${id}-title`}>
        <header className="flex items-center gap-2 p-3 sm:ps-4">
          <Collapsible.Trigger className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-md text-start outline-none focus-visible:ring-2 focus-visible:ring-secondary/40">
            <span
              aria-hidden
              className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary/10 text-secondary [&_svg]:size-4"
            >
              {icon}
            </span>

            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span
                id={`${id}-title`}
                className="truncate text-sm font-semibold text-foreground"
              >
                {title}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {description}
              </span>
            </span>

            {count !== undefined && (
              <span className="shrink-0 rounded-md bg-secondary/10 px-2 py-0.5 text-xs font-semibold text-secondary tabular-nums">
                {count}
              </span>
            )}

            <ChevronDown
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]/list:rotate-180"
            />
          </Collapsible.Trigger>

          {action}
        </header>

        {/* Kept mounted while closed, so what was loaded isn't refetched */}
        <Collapsible.Content
          forceMount
          className="border-t px-3 py-3 data-[state=closed]:hidden sm:px-4"
        >
          {children}
        </Collapsible.Content>
      </section>
    </Collapsible.Root>
  );
}
