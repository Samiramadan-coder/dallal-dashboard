import { getTranslations } from "next-intl/server";
import { getCategories } from "@/lib/categories";
import { getCountries, getCountryCities } from "@/lib/countries";
import { hasPermission, requirePageAccess } from "@/lib/permissions";
import CategoryTypes from "@/components/cms/lists/types/category-types";
import CountryCities from "@/components/cms/lists/cities/country-cities";

// The dropdown lists sellers and buyers pick from: each category's item
// types, then each country's cities
export default async function Page() {
  const [{ admin, can }, categories, t] = await Promise.all([
    requirePageAccess("catalog"),
    getCategories(),
    getTranslations("Cms.lists"),
  ]);

  // Cities need countries.view; without it the section is left out. The
  // countries list is paginated; its first page holds every country so far
  const countries = hasPermission(admin.permissions, "countries.view")
    ? await getCountries({ page: 1 }).then(({ countries }) =>
        Promise.all(
          countries.map(async (country) => ({
            country,
            cities: await getCountryCities(country.id),
          })),
        ),
      )
    : [];

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="lists-types" className="flex flex-col gap-3">
        <h2
          id="lists-types"
          className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
        >
          {t("types.title")}
        </h2>
        {categories.map((category) => (
          <CategoryTypes key={category.id} category={category} can={can} />
        ))}
      </section>

      {countries.length > 0 && (
        <section aria-labelledby="lists-cities" className="flex flex-col gap-3">
          <h2
            id="lists-cities"
            className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
          >
            {t("cities.title")}
          </h2>
          {countries.map(({ country, cities }) => (
            <CountryCities key={country.id} country={country} cities={cities} />
          ))}
        </section>
      )}
    </div>
  );
}
