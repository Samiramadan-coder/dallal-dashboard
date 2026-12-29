import { getTranslations } from "next-intl/server";

import { getPlatformRules } from "@/lib/settings";
import StatusBadge from "@/components/reusable/status-badge";
import PlatformNote from "@/components/settings/platform-note";
import RuleCard from "@/components/settings/rule-card";

// The account status each sanction leads to, for the pill's colour
const STATUS: Record<string, string> = {
  warning: "warned",
  suspension: "suspended",
  ban: "banned",
};

const ROW =
  "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 text-sm text-foreground first:pt-0 last:pb-0";

export default async function Page() {
  const [{ editable, penalties }, t] = await Promise.all([
    getPlatformRules(),
    getTranslations("Settings.penalties"),
  ]);
  const { ladder, ban_at_once: ban } = penalties;

  return (
    <div className="flex flex-col gap-4">
      {!editable && <PlatformNote />}

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <RuleCard
          title={t("ladder.title")}
          description={t("ladder.description")}
        >
          <ol className="divide-y divide-border">
            {ladder.map((step) => (
              <li key={step.confirmed_reports} className={ROW}>
                {t("ladder.reports", { count: step.confirmed_reports })}
                <StatusBadge
                  status={STATUS[step.sanction] ?? step.sanction}
                  label={step.sanction_label}
                />
              </li>
            ))}
          </ol>
        </RuleCard>

        <RuleCard title={t("ban.title")} description={t("ban.description")}>
          <ul className="divide-y divide-border">
            {ban.violations.map((violation) => (
              <li key={violation.key} className={ROW}>
                {violation.label}
                <StatusBadge
                  status={STATUS[ban.sanction] ?? ban.sanction}
                  label={ban.sanction_label}
                />
              </li>
            ))}
          </ul>
        </RuleCard>
      </div>
    </div>
  );
}
