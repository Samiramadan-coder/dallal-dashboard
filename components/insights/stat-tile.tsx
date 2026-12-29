import type { ReactNode } from "react";

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

// A titled group of tiles, e.g. "Growth"
export function StatGroup({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  // The grid of tiles; two columns from sm up by default
  className?: string;
}) {
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      <div className={cn("grid flex-1 gap-3 sm:grid-cols-2", className)}>
        {children}
      </div>
    </section>
  );
}

// One headline number: label, value, an optional line under it. With
// `href` the whole tile links to the page behind the number
export function StatTile({
  label,
  value,
  hint,
  href,
}: {
  label: string;
  value: string;
  hint?: string;
  href?: string;
}) {
  const content = (
    <>
      <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
        {label}
      </span>
      <span className="mt-1.5 text-2xl leading-tight font-bold break-words text-foreground tabular-nums">
        {value}
      </span>
      {hint && (
        <span className="mt-1 text-xs text-muted-foreground">{hint}</span>
      )}
    </>
  );

  const className =
    "flex h-full flex-col rounded-xl border border-border bg-card px-4 py-3.5";

  return href ? (
    <Link
      href={href}
      className={cn(
        className,
        "transition-colors hover:border-secondary/40 focus-visible:border-secondary focus-visible:ring-3 focus-visible:ring-secondary/20 focus-visible:outline-none",
      )}
    >
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}

// A white card with a title, for charts and tables
export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  // Beside the title, e.g. an export button
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-3.5",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          {description && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
