"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Check, Copy, Megaphone, Plus } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import type { Campaign } from "@/types/site";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import EmptyState from "@/components/reusable/empty-state";
import CampaignForm from "./campaign-form";

const DATE = { day: "numeric", month: "short", year: "numeric" } as const;

// Campaign codes for links (utm_campaign), with the sign-ups each brought.
// The API has no edit or delete yet
export default function Campaigns({
  campaigns,
  total,
  countries,
  canPickAll,
  canEdit,
}: {
  campaigns: Campaign[];
  // All campaigns; more than `campaigns` when the list was cut at 100
  total: number;
  countries: Country[];
  canPickAll: boolean;
  // marketing.edit
  canEdit: boolean;
}) {
  const t = useTranslations("Site.campaigns");
  const format = useFormatter();
  const locale = useLocale() as Locale;
  const [creating, setCreating] = useState(false);

  const byCode = new Map(
    countries.map((country) => [country.code.toUpperCase(), country]),
  );
  const countryName = (code: string | null) =>
    code
      ? (byCode.get(code.toUpperCase())?.name[locale] ?? code)
      : t("allCountries");

  const addButton = canEdit && (
    <Button
      type="button"
      size="sm"
      onClick={() => setCreating(true)}
      className="bg-secondary text-primary-foreground hover:bg-secondary/90"
    >
      <Plus />
      {t("add")}
    </Button>
  );

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-foreground">
            {t("title")}
          </h2>
          <p className="text-xs text-muted-foreground">{t("description")}</p>
        </div>
        {campaigns.length > 0 && addButton}
      </header>

      {campaigns.length === 0 ? (
        <EmptyState
          size="compact"
          icon={Megaphone}
          title={t("empty")}
          action={addButton || undefined}
        />
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("table.campaign")}</TableHead>
                <TableHead>{t("table.sourceMedium")}</TableHead>
                <TableHead>{t("table.country")}</TableHead>
                <TableHead className="text-end">{t("table.signups")}</TableHead>
                <TableHead>{t("table.created")}</TableHead>
                <TableHead>{t("table.query")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaigns.map((campaign) => (
                <TableRow key={campaign.id}>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-[13px] font-medium text-foreground">
                        {campaign.name}
                      </span>
                      <span
                        dir="ltr"
                        className="text-start font-mono text-[11px] text-muted-foreground"
                      >
                        {campaign.code}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span dir="ltr" className="font-mono text-xs">
                      {campaign.utm_source} / {campaign.utm_medium}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs">
                    {countryName(campaign.country)}
                  </TableCell>
                  <TableCell className="text-end text-[13px] font-semibold tabular-nums">
                    {format.number(campaign.signups_count)}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {format.dateTime(new Date(campaign.created_at), DATE)}
                  </TableCell>
                  <TableCell>
                    <CopyQuery query={campaign.query} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {total > campaigns.length && (
        <p className="text-xs text-muted-foreground">
          {t("truncated", { shown: campaigns.length, total })}
        </p>
      )}

      {canEdit && creating && (
        <CampaignForm
          countries={countries}
          canPickAll={canPickAll}
          onClose={() => setCreating(false)}
        />
      )}
    </section>
  );
}

// The query string to add to a link, copied in one click
function CopyQuery({ query }: { query: string }) {
  const t = useTranslations("Site.campaigns");
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(query);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("copyFailed"));
    }
  };

  return (
    <div className="flex max-w-72 items-center gap-1">
      <code
        dir="ltr"
        title={query}
        className="min-w-0 flex-1 truncate rounded bg-muted px-1.5 py-0.5 text-start text-[11px] text-muted-foreground"
      >
        {query}
      </code>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={copied ? t("copied") : t("copy")}
        onClick={() => void copy()}
        className="text-muted-foreground hover:text-foreground [&_svg]:size-3.5"
      >
        {copied ? <Check className="text-secondary" /> : <Copy />}
      </Button>
    </div>
  );
}
