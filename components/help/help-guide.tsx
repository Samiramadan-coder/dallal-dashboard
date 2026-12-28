"use client";

import { useState } from "react";
import { ArrowUpRight, ChevronRight, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { pageGuides, type LocalizedText } from "@/constants/page-guides";
import { helpWorkflows } from "@/constants/help-workflows";
import { guideText } from "@/lib/guide-text";
import type { GuideFigures, GuideRole } from "@/types/guide";
import type { PageHeaderKey } from "@/components/reusable/page-header";
import GuideContent from "@/components/reusable/guide-content";
import EmptyState from "@/components/reusable/empty-state";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

// One page with a guide, in the order to learn it, with its translated name
export type HelpPage = { key: PageHeaderKey; href: string; label: string };

const TABS = ["start", "pages", "workflows", "glossary"] as const;
type Tab = (typeof TABS)[number];

const matches = (query: string, ...texts: string[]) =>
  !query || texts.some((text) => text.toLowerCase().includes(query));

const LINK =
  "inline-flex items-center gap-1 rounded font-semibold text-secondary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary";

// The in-dashboard guide for new admins. Page text is the same as each
// page's "How does this page work?" drawer (constants/page-guides); the
// journeys come from constants/help-workflows
export default function HelpGuide({
  pages,
  roles,
  figures,
  currentRoles,
}: {
  pages: HelpPage[];
  // Every role, or the admin's own when they can't see the others
  roles: GuideRole[];
  // The numbers and names the texts state
  figures: GuideFigures;
  // The signed-in admin's roles, marked "Your role"
  currentRoles: string[];
}) {
  const t = useTranslations("Help");
  const locale = useLocale() as "en" | "ar";
  const [tab, setTab] = useState<Tab>("start");
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();

  const text = (value: LocalizedText) => guideText(value, locale, figures);

  const empty = <EmptyState variant="filtered" framed title={t("noResults")} />;

  return (
    <div className="flex flex-col gap-4">
      <div className="relative w-full sm:w-64">
        <Search
          aria-hidden
          className="pointer-events-none absolute inset-s-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("search")}
          aria-label={t("search")}
          className="h-8 bg-card ps-8 text-xs"
        />
      </div>

      <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
        <TabsList
          variant="line"
          className="h-auto w-full justify-start gap-1 border-b border-border p-0"
        >
          {TABS.map((value) => (
            <TabsTrigger
              key={value}
              value={value}
              className="-mb-px h-9 flex-none rounded-none border-0 border-b-2 border-transparent px-2.5 text-[13px] text-muted-foreground data-active:border-secondary data-active:font-semibold data-active:text-secondary"
            >
              {t(`tabs.${value}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {tab === "start" && (
        <StartHere
          pages={pages}
          roles={roles}
          currentRoles={currentRoles}
          query={query}
          locale={locale}
          empty={empty}
        />
      )}

      {tab === "pages" && (
        <PageGuides
          pages={pages}
          roles={roles}
          figures={figures}
          query={query}
          text={text}
          empty={empty}
        />
      )}

      {tab === "workflows" && (
        <Workflows query={query} text={text} empty={empty} />
      )}

      {tab === "glossary" && (
        <Glossary
          pages={pages}
          query={query}
          text={text}
          locale={locale}
          empty={empty}
        />
      )}
    </div>
  );
}

function StartHere({
  pages,
  roles,
  currentRoles,
  query,
  locale,
  empty,
}: {
  pages: HelpPage[];
  roles: GuideRole[];
  currentRoles: string[];
  query: string;
  locale: "en" | "ar";
  empty: React.ReactNode;
}) {
  const t = useTranslations("Help");

  const columns = roles
    .map((role) => ({
      role,
      pages: pages.filter(
        (page) =>
          role.pages.includes(page.key) &&
          matches(query, page.label, role.label[locale]),
      ),
    }))
    .filter((column) => column.pages.length > 0);

  if (columns.length === 0) return empty;

  return (
    <section className="flex flex-col gap-3">
      <p className="text-xs text-muted-foreground">{t("startHint")}</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {columns.map(({ role, pages: rolePages }) => {
          const isYou = currentRoles.includes(role.name);
          return (
            <article
              key={role.name}
              className={cn(
                "flex flex-col gap-3 rounded-xl border bg-card p-4",
                isYou ? "border-secondary" : "border-border",
              )}
            >
              <header className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-foreground">
                  {role.label[locale]}
                </h2>
                {isYou && (
                  <span className="rounded-full bg-secondary/10 px-2 py-0.5 text-[10px] font-semibold text-secondary">
                    {t("you")}
                  </span>
                )}
              </header>
              <ol className="flex flex-col gap-1">
                {rolePages.map((page, index) => (
                  <li key={page.key} className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className="w-5 text-end text-[11px] tabular-nums text-muted-foreground"
                    >
                      {index + 1}
                    </span>
                    <Link href={page.href} className={cn(LINK, "text-xs")}>
                      {page.label}
                      <ArrowUpRight
                        className="size-3 rtl:-scale-x-100"
                        aria-hidden
                      />
                    </Link>
                  </li>
                ))}
              </ol>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function PageGuides({
  pages,
  roles,
  figures,
  query,
  text,
  empty,
}: {
  pages: HelpPage[];
  roles: GuideRole[];
  figures: GuideFigures;
  query: string;
  text: (value: LocalizedText) => string;
  empty: React.ReactNode;
}) {
  const shown = pages.filter((page) => {
    const guide = pageGuides[page.key]!;
    return matches(
      query,
      page.label,
      text(guide.purpose),
      ...guide.steps.map(text),
      ...guide.rules.map(text),
      ...guide.terms.flatMap((entry) => [
        text(entry.term),
        text(entry.meaning),
      ]),
    );
  });

  if (shown.length === 0) return empty;

  return (
    <div className="flex flex-col gap-2.5">
      {shown.map((page) => (
        <details
          // Opens by itself while searching, so the match is visible
          key={`${page.key}-${!!query}`}
          open={!!query}
          className="group rounded-xl border border-border bg-card"
        >
          <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl px-4 py-3 focus-visible:outline-2 focus-visible:outline-secondary [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-foreground">
                {page.label}
              </span>
              <span className="block text-xs text-muted-foreground">
                {text(pageGuides[page.key]!.purpose)}
              </span>
            </span>
            <ChevronRight
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90 rtl:-scale-x-100 rtl:group-open:-rotate-90"
            />
          </summary>

          <div className="flex flex-col gap-5 border-t border-border px-4 py-4">
            <GuideContent
              guide={pageGuides[page.key]!}
              roles={roles.filter((role) => role.pages.includes(page.key))}
              figures={figures}
            />
          </div>
        </details>
      ))}
    </div>
  );
}

function Workflows({
  query,
  text,
  empty,
}: {
  query: string;
  text: (value: LocalizedText) => string;
  empty: React.ReactNode;
}) {
  const t = useTranslations("Help");

  const shown = helpWorkflows.filter((flow) =>
    matches(
      query,
      text(flow.title),
      text(flow.summary),
      ...flow.steps.map((step) => text(step.text)),
    ),
  );

  if (shown.length === 0) return empty;

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {shown.map((flow) => (
        <article
          key={flow.key}
          className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4"
        >
          <header>
            <h2 className="text-sm font-bold text-foreground">
              {text(flow.title)}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {text(flow.summary)}
            </p>
          </header>

          <ol className="flex flex-col">
            {flow.steps.map((step, index) => (
              <li key={step.text.en} className="relative flex gap-3 pb-3">
                {/* The line joining this step to the next */}
                {index < flow.steps.length - 1 && (
                  <span
                    aria-hidden
                    className="absolute inset-s-2.5 top-6 bottom-0 w-px -translate-x-1/2 bg-border rtl:translate-x-1/2"
                  />
                )}
                <span
                  aria-hidden
                  className="relative flex size-5 shrink-0 items-center justify-center rounded-full bg-secondary text-[10px] font-bold tabular-nums text-card"
                >
                  {index + 1}
                </span>
                <span className="flex flex-col gap-1 pt-px">
                  <span className="text-[13px] text-foreground">
                    {text(step.text)}
                  </span>
                  {step.href && (
                    <Link href={step.href} className={cn(LINK, "text-xs")}>
                      {t("openPage")}
                      <ArrowUpRight
                        className="size-3 rtl:-scale-x-100"
                        aria-hidden
                      />
                    </Link>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </article>
      ))}
    </div>
  );
}

function Glossary({
  pages,
  query,
  text,
  locale,
  empty,
}: {
  pages: HelpPage[];
  query: string;
  text: (value: LocalizedText) => string;
  locale: "en" | "ar";
  empty: React.ReactNode;
}) {
  // A term used on several pages is listed once
  const entries = new Map<string, string>();
  for (const page of pages) {
    for (const entry of pageGuides[page.key]!.terms) {
      const term = text(entry.term);
      if (!entries.has(term) && matches(query, term, text(entry.meaning))) {
        entries.set(term, text(entry.meaning));
      }
    }
  }

  const sorted = [...entries].sort(([a], [b]) => a.localeCompare(b, locale));
  if (sorted.length === 0) return empty;

  // Grouped by first letter, like an index
  const groups = new Map<string, [string, string][]>();
  for (const entry of sorted) {
    const letter = entry[0].charAt(0).toLocaleUpperCase(locale);
    groups.set(letter, [...(groups.get(letter) ?? []), entry]);
  }

  return (
    <div className="flex flex-col gap-4">
      {[...groups].map(([letter, group]) => (
        <section key={letter} className="flex flex-col gap-2">
          <h2 className="text-xs font-bold text-secondary">{letter}</h2>
          <dl className="divide-y divide-border rounded-xl border border-border bg-card">
            {group.map(([term, meaning]) => (
              <div key={term} className="px-4 py-3">
                <dt className="text-[13px] font-bold text-foreground">
                  {term}
                </dt>
                <dd className="mt-0.5 text-xs leading-relaxed text-pretty text-muted-foreground">
                  {meaning}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
