import { GlobeIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { getSettings } from "@/lib/settings";
import { getCountries } from "@/lib/countries";
import { requirePageAccess } from "@/lib/permissions";
import EmptyState from "@/components/reusable/empty-state";
import CountrySelect from "@/components/settings/country-select";
import SettingsForm, {
  type SettingsSection,
} from "@/components/settings/settings-form";

// A card of the page and the setting keys it holds, in order
export type SectionLayout = {
  key: string;
  title: string;
  description: string;
  settings: readonly string[];
};

// A settings tab (durations, review rules…): a country select and the form
// for one group of GET /settings. The API sends a group as one flat list;
// `layout` splits it into cards, and keys it doesn't list land in "Other"
export default async function SettingsGroupView({
  country: countryParam,
  group: groupKey,
  layout,
}: {
  // Country code from the URL, e.g. "AE"; the first country when missing
  // or unknown
  country?: string;
  group: string;
  layout: SectionLayout[];
}) {
  // The settings layout already required settings.view; `can.edit` unlocks
  // the form
  const [{ can }, { countries }, t] = await Promise.all([
    requirePageAccess("settings"),
    // Every country fits in one page of the API's per_page cap
    getCountries({ per_page: 100 }),
    getTranslations("Settings.form"),
  ]);

  const country =
    countries.find((c) => c.code === countryParam?.toUpperCase()) ??
    countries[0];

  if (!country) {
    return <EmptyState framed icon={GlobeIcon} title={t("noCountries")} />;
  }

  const { groups } = await getSettings(country.code);
  const group = groups.find((g) => g.key === groupKey);
  const settings = group?.settings ?? [];
  const byKey = new Map(settings.map((setting) => [setting.key, setting]));
  const known = new Set(layout.flatMap((section) => section.settings));

  const sections: SettingsSection[] = [
    ...layout.map((section) => ({
      ...section,
      settings: section.settings.flatMap((key) => byKey.get(key) ?? []),
    })),
    {
      key: "other",
      title: t("other.title"),
      description: t("other.description"),
      settings: settings.filter((setting) => !known.has(setting.key)),
    },
  ].filter((section) => section.settings.length > 0);

  return (
    <div className="flex flex-col gap-4">
      <CountrySelect countries={countries} country={country.code} />

      {sections.length > 0 ? (
        <SettingsForm
          // A new country is a new form: no edits carried over
          key={country.code}
          country={country.code}
          sections={sections}
          canEdit={can.edit}
        />
      ) : (
        <EmptyState framed icon={GlobeIcon} title={t("noSettings")} />
      )}
    </div>
  );
}
