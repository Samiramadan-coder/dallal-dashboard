import { Watch } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { getCategories } from "@/lib/categories";
import { getCountries } from "@/lib/countries";
import { getMarketRules } from "@/lib/market-rules";
import { getBannedWords } from "@/lib/banned-words";
import PagePlaceholder from "@/components/reusable/page-placeholder";
import { toSection } from "@/components/cms/categories/sections";
import SectionsSwitcher from "@/components/cms/categories/sections-switcher";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ section?: string | string[] }>;
}) {
  // The countries list is paginated; its first page holds every country so far
  const [{ section }, categories, marketRules, { countries }, bannedWords, t] =
    await Promise.all([
      searchParams,
      getCategories(),
      getMarketRules(),
      getCountries({ page: 1 }),
      getBannedWords(),
      getTranslations("Cms.categories.sections"),
    ]);

  return (
    <SectionsSwitcher
      initialSection={toSection(section)}
      categories={categories}
      countries={countries}
      marketRules={marketRules}
      bannedWords={bannedWords}
      // No endpoint for luxury watch brands yet
      luxuryWatchBrands={
        <PagePlaceholder
          inline
          title={t("luxuryWatchBrands")}
          icon={Watch}
        />
      }
    />
  );
}
