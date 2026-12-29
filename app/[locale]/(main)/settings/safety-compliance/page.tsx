import { getTranslations } from "next-intl/server";

import { getAllCountries } from "@/lib/admin";
import { getPlatformRules } from "@/lib/settings";
import CountryFlag from "@/components/reusable/country-flag";
import PlatformNote from "@/components/settings/platform-note";
import RuleCard from "@/components/settings/rule-card";

export default async function Page() {
  const [{ editable, safety }, countries, t] = await Promise.all([
    getPlatformRules(),
    // For the flags; empty without countries.view
    getAllCountries(),
    getTranslations("Settings.safetyCompliance"),
  ]);
  const flags = new Map(countries.map(({ code, flag }) => [code, flag]));

  return (
    <div className="flex flex-col gap-4">
      {!editable && <PlatformNote />}

      <RuleCard title={t("aml.title")} description={t("aml.description")}>
        {safety.aml_thresholds.length > 0 ? (
          <ul className="divide-y divide-border">
            {safety.aml_thresholds.map(({ country, amount }) => {
              const flag = flags.get(country.code);
              return (
                <li
                  key={country.code}
                  className="flex items-center justify-between gap-4 py-3 text-sm text-foreground first:pt-0 last:pb-0"
                >
                  <span className="flex items-center gap-1.5">
                    {flag && <CountryFlag src={flag} />}
                    {country.name}
                  </span>
                  <span className="font-semibold tabular-nums">
                    {amount.formatted}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{t("aml.empty")}</p>
        )}
      </RuleCard>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {(["listing", "chat"] as const).map((place) => (
          <RuleCard
            key={place}
            title={t(`tips.${place}.title`)}
            description={t(`tips.${place}.description`)}
          >
            <ul className="flex list-disc flex-col gap-2 ps-4 text-sm leading-relaxed text-pretty text-foreground marker:text-secondary">
              {safety.safety_tips[place].map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </RuleCard>
        ))}
      </div>

      <RuleCard title={t("scam.title")} description={t("scam.description")}>
        <ul className="flex flex-wrap gap-2">
          {safety.scam_phrases.map((phrase) => (
            <li
              key={phrase}
              dir="auto"
              className="rounded-full border border-border bg-background px-3 py-1 text-xs text-foreground"
            >
              {phrase}
            </li>
          ))}
        </ul>
      </RuleCard>
    </div>
  );
}
