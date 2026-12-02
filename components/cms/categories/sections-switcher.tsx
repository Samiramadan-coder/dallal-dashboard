"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Country } from "@/types/countries";
import CategoriesList from "./list/categories-list";
import MarketRules from "./market-rules/market-rules";
import BannedWords from "./banned-words/banned-words";
import { SECTIONS, toSection, type Section } from "./sections";
import type { BannedWord, Category, MarketRule } from "@/types/categories";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function SectionsSwitcher({
  initialSection,
  categories,
  countries,
  marketRules,
  bannedWords,
  luxuryWatchBrands,
}: {
  initialSection: Section;
  categories: Category[];
  countries: Country[];
  marketRules: MarketRule[];
  bannedWords: BannedWord[];
  luxuryWatchBrands: ReactNode;
}) {
  const t = useTranslations("Cms.categories.sections");
  const [section, setSection] = useState(initialSection);

  // Switching only writes ?section= to the address bar (no server render,
  // so the four lists aren't refetched); a reload or shared link opens the
  // same section
  const select = (value: string) => {
    const next = toSection(value);
    setSection(next);
    const url = new URL(window.location.href);
    url.searchParams.set("section", next);
    window.history.replaceState(null, "", url);
  };

  return (
    <Tabs value={section} onValueChange={select} className="gap-4">
      <TabsList
        variant="line"
        aria-label={t("label")}
        className="h-auto group-data-horizontal/tabs:h-auto w-full justify-start overflow-x-auto overflow-y-hidden rounded-none p-0 shadow-[inset_0_-1px_0_var(--color-border)]"
      >
        {SECTIONS.map((section) => (
          <TabsTrigger
            key={section}
            value={section}
            className="h-auto flex-none px-3 pt-1 pb-3 text-muted-foreground data-active:text-secondary dark:data-active:text-secondary after:bg-secondary group-data-horizontal/tabs:after:-bottom-px"
          >
            {t(section)}
          </TabsTrigger>
        ))}
      </TabsList>

      <TabsContent value="categoriesAndFields">
        <CategoriesList categories={categories} />
      </TabsContent>

      <TabsContent value="marketRules">
        <MarketRules
          categories={categories}
          countries={countries}
          rules={marketRules}
        />
      </TabsContent>

      <TabsContent value="bannedKeywords">
        <BannedWords
          words={bannedWords}
          countries={countries}
          categories={categories}
        />
      </TabsContent>

      <TabsContent value="luxuryWatchBrands">{luxuryWatchBrands}</TabsContent>
    </Tabs>
  );
}
