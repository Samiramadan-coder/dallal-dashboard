"use client";

import { ExternalLinkIcon } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { DATE_TIME } from "@/lib/date-formats";
import type { Locale } from "@/types/shared";
import type { SellRequestRow } from "@/types/sell-requests";
import CountryFlag from "@/components/reusable/country-flag";
import { Button } from "@/components/ui/button";
import {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
  DrawerTimeline,
  DrawerHint,
  DrawerNote,
  DrawerPhotos,
} from "@/components/reusable/details-drawer";
import { useVerificationLabels } from "@/components/verifications/use-verification-labels";
import { USER_ACTION_ICONS } from "@/components/users/user-action-dialog";
import Dash from "@/components/reusable/dash";
import DateText from "@/components/reusable/date-text";
import { Flags } from "./cells";
import { Deal, Recipients, Offers } from "./drawer-deal";

export default function DrawerBody({
  item,
  canOpenChat,
  onConvert,
}: {
  item: SellRequestRow;
  canOpenChat: boolean;
  onConvert?: (user: { id: number; name: string }) => void;
}) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const t = useTranslations("SellRequests.details");
  const tUsers = useTranslations("Users");
  const { label } = useVerificationLabels();

  const country = item.countryInfo;

  return (
    <>
      {item.reject_reason && (
        <Section title={t("rejectReason")}>
          <DrawerNote tone="destructive">{item.reject_reason}</DrawerNote>
        </Section>
      )}

      {item.close_reason && (
        <Section title={t("closeReason")}>
          <DrawerNote tone="destructive">{item.close_reason}</DrawerNote>
          {item.closed_at && (
            <DrawerHint>
              <DateText value={item.closed_at} />
            </DrawerHint>
          )}
        </Section>
      )}

      {item.flags?.length > 0 && (
        <Section title={t("flags")}>
          <Flags flags={item.flags} />
          <DrawerHint>{t("flagsHint")}</DrawerHint>
        </Section>
      )}

      <Section title={t("photos")}>
        {item.photos.length === 0 ? (
          <DrawerHint>{t("noPhotos")}</DrawerHint>
        ) : (
          <DrawerPhotos
            photos={item.photos.map((url) => ({ key: url, url }))}
            openLabel={t("openPhoto")}
            alt={(n) => t("photo", { n })}
          />
        )}
      </Section>

      <Section title={t("item")}>
        <DrawerDetails>
          <Detail label={t("category")}>{item.category_name}</Detail>
          <Detail label={t("type")}>{item.type_name || <Dash />}</Detail>
          {item.details.map((detail) => (
            <Detail key={detail.key} label={detail.label}>
              {detail.value_label ??
                (detail.value === null || typeof detail.value === "object" ? (
                  <Dash />
                ) : (
                  String(detail.value)
                ))}
            </Detail>
          ))}
          <Detail label={t("location")}>
            <span className="flex items-center gap-1.5">
              {country && <CountryFlag src={country.flag} />}
              {[item.city?.name, country?.name[locale] ?? item.country]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </Detail>
        </DrawerDetails>
        {item.note && (
          <p className="text-[13px] leading-relaxed text-pretty whitespace-pre-line text-foreground">
            {item.note}
          </p>
        )}
      </Section>

      <Section title={t("price")}>
        <DrawerDetails>
          <Detail label={t("expectedPrice")}>
            {item.expected_price?.formatted ?? <Dash />}
          </Detail>
          <Detail label={t("estimate")}>
            {item.estimate?.formatted ?? <Dash />}
          </Detail>
        </DrawerDetails>
      </Section>

      <Section title={t("seller")}>
        {item.user ? (
          <>
            <DrawerDetails>
              <Detail label={t("account")}>
                {item.user.name}{" "}
                <span className="text-muted-foreground">#{item.user.id}</span>
              </Detail>
              <Detail label={t("accountLevel")}>
                {label("accountLevel", item.user.account_level)}
              </Detail>
            </DrawerDetails>
            <div>
              <Button asChild variant="outline" size="sm">
                <Link href={`/users?q=${item.user.id}`}>
                  <ExternalLinkIcon />
                  {t("openUser")}
                </Link>
              </Button>
              {onConvert && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onConvert(item.user!)}
                >
                  <USER_ACTION_ICONS.convert />
                  {tUsers("convert.button")}
                </Button>
              )}
            </div>
          </>
        ) : (
          <DrawerHint>{t("noSeller")}</DrawerHint>
        )}
      </Section>

      <Section title={t("activity")}>
        <DrawerDetails>
          <Detail label={t("created")}>
            <DateText value={item.created_at} />
          </Detail>
          <Detail label={t("reviewed")}>
            <DateText value={item.reviewed_at} />
          </Detail>
          <Detail label={t("opened")}>
            <DateText value={item.opened_at} />
          </Detail>
          <Detail label={t("expires")}>
            <DateText value={item.expires_at} />
          </Detail>
          {item.widened_at && (
            <Detail label={t("widened")}>
              <DateText value={item.widened_at} />
            </Detail>
          )}
          <Detail label={t("storesReached")}>
            <span className="tabular-nums">
              {format.number(item.merchants_reached)}
            </span>
          </Detail>
          <Detail label={t("offers")}>
            <span className="tabular-nums">
              {format.number(item.offers_count)}
            </span>
          </Detail>
        </DrawerDetails>
      </Section>

      {item.deal && <Deal deal={item.deal} canOpenChat={canOpenChat} />}

      {item.recipients && <Recipients recipients={item.recipients} />}

      {item.offers && <Offers offers={item.offers} />}

      {item.history && item.history.length > 0 && (
        <Section title={t("history")}>
          <DrawerTimeline
            items={item.history.map((event) => ({
              title: event.event_label,
              meta: [
                event.actor?.name,
                event.at && format.dateTime(new Date(event.at), DATE_TIME),
              ],
              note: event.reason,
            }))}
          />
        </Section>
      )}
    </>
  );
}
