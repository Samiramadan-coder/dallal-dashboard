"use client";

import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { dynamicMessages } from "@/lib/dynamic-messages";
import { Link } from "@/i18n/navigation";
import type { LocalizedText, PageGuide } from "@/constants/page-guides";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      {children}
    </section>
  );
}

// The body of one page's guide: purpose, who uses it, steps, rules, terms
// and related pages. Shared by the "How does this page work?" drawer and
// the user guide. `wrapLink` lets the drawer close when a link is followed
export default function GuideContent({
  guide,
  wrapLink = (link) => link,
}: {
  guide: PageGuide;
  wrapLink?: (link: ReactNode) => ReactNode;
}) {
  const t = useTranslations("pageHeaders.guide");
  // Role names come from the API
  const tRoles = dynamicMessages(useTranslations("layout.header.roles"));
  const locale = useLocale();

  const text = (value: LocalizedText) =>
    locale === "ar" ? value.ar : value.en;

  return (
    <>
      <Section title={t("purpose")}>
        <p className="text-[13px] leading-relaxed text-pretty text-foreground">
          {text(guide.purpose)}
        </p>
      </Section>

      <Section title={t("whoUses")}>
        <ul className="flex flex-wrap gap-1.5">
          {guide.whoUses.map((role) => (
            <li
              key={role}
              className="rounded-full bg-secondary/10 px-2.5 py-1 text-[11px] font-semibold text-secondary"
            >
              {tRoles.has(role) ? tRoles(role) : role}
            </li>
          ))}
        </ul>
      </Section>

      {guide.steps.length > 0 && (
        <Section title={t("steps")}>
          <ol className="flex flex-col gap-2.5">
            {guide.steps.map((step, index) => (
              <li key={step.en} className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-secondary text-[10px] font-bold tabular-nums text-card"
                >
                  {index + 1}
                </span>
                <span className="text-[13px] leading-relaxed text-pretty text-foreground">
                  {text(step)}
                </span>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {guide.rules.length > 0 && (
        <Section title={t("rules")}>
          <ul className="flex flex-col gap-2">
            {guide.rules.map((rule) => (
              <li
                key={rule.en}
                className="rounded-lg bg-primary/12 px-3 py-2 text-[13px] leading-relaxed text-pretty text-foreground"
              >
                {text(rule)}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {guide.terms.length > 0 && (
        <Section title={t("terms")}>
          <dl className="flex flex-col gap-2.5">
            {guide.terms.map(({ term, meaning }) => (
              <div key={term.en}>
                <dt className="text-[13px] font-bold text-foreground">
                  {text(term)}
                </dt>
                <dd className="text-xs leading-relaxed text-pretty text-muted-foreground">
                  {text(meaning)}
                </dd>
              </div>
            ))}
          </dl>
        </Section>
      )}

      {guide.related.length > 0 && (
        <Section title={t("related")}>
          <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
            {guide.related.map((link) => (
              <li key={link.href}>
                {wrapLink(
                  <Link
                    href={link.href}
                    className="inline-flex items-center gap-1 rounded text-xs font-semibold text-secondary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary"
                  >
                    {text(link.label)}
                    <ArrowUpRight
                      className="size-3 rtl:-scale-x-100"
                      aria-hidden
                    />
                  </Link>,
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
