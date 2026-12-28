"use client";

import { MapPinIcon } from "lucide-react";
import { useFormatter, useLocale, useNow, useTranslations } from "next-intl";

import { cn, regionName, humanize } from "@/lib/utils";
import { DAY, MOMENT } from "@/lib/date-formats";
import type { Translated } from "@/types/categories";
import type { Locale } from "@/types/shared";
import type {
  StoreApplicationDetail,
  StoreApplicationRow,
} from "@/types/store-applications";
import {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
  DrawerHint,
  DrawerNote,
} from "@/components/reusable/details-drawer";
import Dash from "@/components/reusable/dash";
import CountryLabel from "@/components/reusable/country-label";
import {
  OpenRequest,
  ReviewFiles,
  ReviewHistory,
} from "../review/review-parts";
import WaitingTime from "../review/waiting-time";
import { useVerificationLabels } from "../use-verification-labels";

export default function DrawerBody({
  detail,
  row,
  categoryNames,
}: {
  detail: StoreApplicationDetail;
  // The list row: its country is already matched to the country list
  row: StoreApplicationRow;
  categoryNames: Record<string, Translated>;
}) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const now = useNow();
  const t = useTranslations("Verifications.merchants.details");
  const { label } = useVerificationLabels();

  const expired =
    detail.licence_expires_at !== null &&
    new Date(detail.licence_expires_at).getTime() < now.getTime();
  const country = row.countryInfo;
  const pinned = detail.lat !== null && detail.lng !== null;
  // "gold" → "ذهب"; an activity added later shows as its slug
  const activity = (slug: string) =>
    t.has(`activities.${slug}` as never)
      ? t(`activities.${slug}` as never)
      : humanize(slug);

  return (
    <>
      {detail.request && (
        <Section title={t("openRequest")}>
          <OpenRequest request={detail.request} />
        </Section>
      )}

      {detail.reason && (
        <Section title={t("reason")}>
          <DrawerNote tone="destructive">{detail.reason}</DrawerNote>
        </Section>
      )}

      <Section title={t("store")}>
        <DrawerDetails>
          <Detail label={t("nameAr")}>
            <span dir="rtl">{detail.names.ar ?? <Dash />}</span>
          </Detail>
          <Detail label={t("nameEn")}>
            <span dir="ltr">{detail.names.en ?? <Dash />}</span>
          </Detail>

          <Detail label={t("country")}>
            {country ? (
              <CountryLabel country={country} />
            ) : (
              regionName(detail.country, locale)
            )}
          </Detail>
          <Detail label={t("city")}>{detail.city?.name ?? <Dash />}</Detail>

          {detail.description && (
            <Detail label={t("storeDescription")} className="col-span-2">
              <span className="text-pretty">{detail.description}</span>
            </Detail>
          )}

          <Detail label={t("categories")} className="col-span-2">
            {detail.categories.length > 0 ? (
              <ul className="flex flex-wrap gap-1.5">
                {detail.categories.map((category) => (
                  <li
                    key={category}
                    className="rounded-md bg-muted px-2 py-0.5 text-[11px]"
                  >
                    {categoryNames[category]?.[locale] ?? humanize(category)}
                  </li>
                ))}
              </ul>
            ) : (
              <Dash />
            )}
          </Detail>

          <Detail label={t("address")} className="col-span-2">
            <span className="flex flex-col gap-1">
              {detail.address ?? <Dash />}
              {pinned && (
                <a
                  href={`https://www.google.com/maps?q=${detail.lat},${detail.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-fit items-center gap-1 text-[12px] text-secondary underline-offset-2 hover:underline"
                >
                  <MapPinIcon aria-hidden className="size-3.5" />
                  {t("openMap")}
                  <span
                    dir="ltr"
                    className="text-muted-foreground tabular-nums"
                  >
                    ({detail.lat!.toFixed(5)}, {detail.lng!.toFixed(5)})
                  </span>
                </a>
              )}
            </span>
          </Detail>
        </DrawerDetails>
      </Section>

      <Section title={t("licence")}>
        <DrawerDetails>
          <Detail label={t("licenceNumber")}>
            {detail.licence_number ? (
              <span dir="ltr" className="font-mono text-xs">
                {detail.licence_number}
              </span>
            ) : (
              <Dash />
            )}
          </Detail>
          <Detail label={t("licenceExpires")}>
            {detail.licence_expires_at ? (
              <span className={cn(expired && "font-semibold text-destructive")}>
                {format.dateTime(new Date(detail.licence_expires_at), DAY)}
                {expired && ` · ${t("expired")}`}
              </span>
            ) : (
              <Dash />
            )}
          </Detail>
          <Detail label={t("licenceAuthority")}>
            {detail.licence_authority ?? <Dash />}
          </Detail>
          <Detail label={t("licenceActivities")}>
            {detail.licence_activities.length > 0 ? (
              detail.licence_activities.map(activity).join(" · ")
            ) : (
              <Dash />
            )}
          </Detail>
          <Detail label={t("vat")}>
            {detail.vat_registered ? (
              detail.vat_number ? (
                <span dir="ltr" className="font-mono text-xs">
                  {detail.vat_number}
                </span>
              ) : (
                t("vatRegistered")
              )
            ) : (
              t("vatNotRegistered")
            )}
          </Detail>
          <Detail label={t("owner")}>
            {detail.is_owner ? t("isOwner") : t("notOwner")}
          </Detail>
        </DrawerDetails>
      </Section>

      <Section title={t("documents")}>
        {detail.documents_hidden ? (
          <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
            {t("documentsHidden")}
          </p>
        ) : detail.documents.length === 0 ? (
          <DrawerHint>{t("noDocuments")}</DrawerHint>
        ) : (
          <ReviewFiles
            files={detail.documents}
            hrefFor={(file) =>
              `/api/store-applications/${detail.id}/files/${file.index}`
            }
          />
        )}
      </Section>

      <Section title={t("review")}>
        <DrawerDetails>
          <Detail label={t("applicant")}>
            <span className="flex flex-col">
              {detail.user.name}
              <span className="text-[11px] text-muted-foreground">
                #{detail.user.id} ·{" "}
                {label("accountLevel", detail.user.account_level)}
              </span>
            </span>
          </Detail>
          <Detail label={t("submitted")}>
            {format.dateTime(new Date(detail.created_at), MOMENT)}
          </Detail>
          {detail.waiting_hours !== null && (
            <Detail label={t("waiting")}>
              <WaitingTime hours={detail.waiting_hours} kind="merchant" />
            </Detail>
          )}
          <Detail label={t("reviewer")}>
            {detail.reviewed_by?.name ?? <Dash />}
          </Detail>
          {detail.decided_at && (
            <Detail label={t("decided")}>
              {format.dateTime(new Date(detail.decided_at), MOMENT)}
            </Detail>
          )}
          {detail.store_id !== null && (
            <Detail label={t("createdStore")}>
              <span className="font-mono text-xs">#{detail.store_id}</span>
            </Detail>
          )}
        </DrawerDetails>
      </Section>

      {detail.history.length > 0 && (
        <Section title={t("timeline")}>
          <ReviewHistory entries={detail.history} />
        </Section>
      )}
    </>
  );
}
