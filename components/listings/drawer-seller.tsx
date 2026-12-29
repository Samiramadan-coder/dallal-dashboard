"use client";

import { ExternalLinkIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { DATE } from "@/lib/date-formats";
import { Button } from "@/components/ui/button";
import {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
  DrawerHint,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import { USER_ACTION_ICONS } from "@/components/users/user-action-dialog";
import Dash from "@/components/reusable/dash";
import DateText from "@/components/reusable/date-text";
import type { Current } from "./rules";

// Who sells it, with links to their store and account
export function Seller({
  listing,
  onConvert,
}: {
  listing: Current;
  onConvert?: (user: { id: number; name: string }) => void;
}) {
  const t = useTranslations("Listings.details");
  const tListings = useTranslations("Listings");
  const tUsers = useTranslations("Users");
  const { seller, user } = listing;

  return (
    <Section title={t("seller")}>
      {seller ? (
        <>
          <div className="flex items-center gap-3">
            {seller.logo_url && (
              // eslint-disable-next-line @next/next/no-img-element -- store logos come from the API's storage host
              <img
                src={seller.logo_url}
                alt=""
                className="size-10 rounded-lg border border-border object-cover"
              />
            )}
            <span className="flex flex-col gap-0.5">
              <span className="font-semibold text-foreground">
                {seller.name}
              </span>
              <span className="text-[12px] text-muted-foreground">
                {seller.type === "store" || seller.type === "individual"
                  ? tListings(`sellerTypes.${seller.type}`)
                  : seller.type}{" "}
                · #{seller.id}
              </span>
            </span>
          </div>
          <DrawerDetails>
            <Detail label={t("account")}>
              {user ? (
                <span>
                  {user.name}{" "}
                  <span className="text-muted-foreground">#{user.id}</span>
                </span>
              ) : (
                <Dash />
              )}
            </Detail>
          </DrawerDetails>
          <div className="flex flex-wrap gap-2">
            {seller.type === "store" && (
              <Button asChild variant="outline" size="sm">
                <Link href={`/stores?q=${encodeURIComponent(seller.name)}`}>
                  <ExternalLinkIcon />
                  {t("openStore")}
                </Link>
              </Button>
            )}
            {user && (
              <Button asChild variant="outline" size="sm">
                <Link href={`/users?q=${user.id}`}>
                  <ExternalLinkIcon />
                  {t("openUser")}
                </Link>
              </Button>
            )}
            {user && onConvert && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onConvert(user)}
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
  );
}

// The seller's record: reports, refused listings and sanctions
export function SellerHistory({
  history,
}: {
  history: NonNullable<Current["seller_history"]>;
}) {
  const format = useFormatter();
  const t = useTranslations("Listings.details");

  return (
    <Section title={t("sellerHistory.title")}>
      <DrawerDetails>
        <Detail label={t("sellerHistory.status")}>
          {history.status_label}
        </Detail>
        <Detail label={t("sellerHistory.accountAge")}>
          {t("sellerHistory.days", { count: history.account_age_days })}
        </Detail>
        <Detail label={t("sellerHistory.confirmedReports")}>
          <span className="tabular-nums">
            {format.number(history.confirmed_reports)}
          </span>
        </Detail>
        <Detail label={t("sellerHistory.rejectedListings")}>
          <span className="tabular-nums">
            {format.number(history.rejected_listings)}
          </span>
        </Detail>
        <Detail label={t("sellerHistory.removedListings")}>
          <span className="tabular-nums">
            {format.number(history.removed_listings)}
          </span>
        </Detail>
      </DrawerDetails>
      {history.sanctions.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {history.sanctions.map((sanction) => (
            <li
              key={`${sanction.action}-${sanction.at}`}
              className="rounded-lg border border-border px-3 py-2 text-[13px]"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-medium text-foreground">
                  {sanction.label}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  <DateText value={sanction.at} />
                </span>
              </span>
              {sanction.reason && (
                <span className="mt-0.5 block text-muted-foreground text-pretty">
                  {sanction.reason}
                </span>
              )}
              {sanction.until && (
                <span className="mt-0.5 block text-[11px] text-muted-foreground">
                  {t("sellerHistory.until", {
                    date: format.dateTime(new Date(sanction.until), DATE),
                  })}
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <DrawerHint>{t("sellerHistory.noSanctions")}</DrawerHint>
      )}
    </Section>
  );
}

export function ListingReports({
  reports,
}: {
  reports: NonNullable<Current["reports"]>;
}) {
  const t = useTranslations("Listings.details");

  return (
    <Section title={t("reports.title")}>
      {reports.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {reports.map((report) => (
            <li
              key={report.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-[13px]"
            >
              <span className="flex flex-col">
                <span className="font-medium text-foreground">
                  {report.reason_label}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  #{report.id} · <DateText value={report.created_at} />
                </span>
              </span>
              <StatusBadge status={report.status} label={report.status_label} />
            </li>
          ))}
        </ul>
      ) : (
        <DrawerHint>{t("reports.empty")}</DrawerHint>
      )}
    </Section>
  );
}
