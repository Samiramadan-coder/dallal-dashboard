"use client";

import Image from "next/image";
import { ExternalLinkIcon, PlayIcon } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import type { Locale } from "@/types/shared";
import type { Money } from "@/types/subscriptions";
import type {
  ListingAttributes,
  ListingRow,
  ListingWeight,
} from "@/types/listings";
import { Button } from "@/components/ui/button";
import DetailsDrawer, {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import { ReviewReasons } from "./cells";
import {
  LISTING_ACTION_ICONS,
  type ListingAction,
} from "./listing-action-dialog";

type Target = { id: number; title: string };

const DATE = { day: "numeric", month: "short", year: "numeric" } as const;
const DATE_TIME = { ...DATE, hour: "numeric", minute: "2-digit" } as const;

// Attributes shown in their own rows; any other the category adds is listed
// after them as it came
const KNOWN_ATTRIBUTES = new Set([
  "title",
  "description",
  "city_id",
  "karat",
  "hallmark",
  "condition",
  "gross_weight",
  "net_gold_weight",
  "making_charge_type",
  "making_charge_value",
]);

// "making_charge_type" → "Making charge type"
function humanize(key: string) {
  const text = key.replace(/[_-]+/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// One listing, from its row: there is no single-listing endpoint yet, and
// the row already carries every field. Approve / Reject while under review
export default function ListingDetailsDrawer({
  listing,
  open,
  onOpenChange,
  canReview,
  onAction,
}: {
  listing: ListingRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // listings.review: Approve / Reject
  canReview: boolean;
  onAction: (action: ListingAction, target: Target) => void;
}) {
  const t = useTranslations("Listings");
  const reviewable = canReview && listing.status === "under_review";

  return (
    <DetailsDrawer
      size="lg"
      trigger={null}
      open={open}
      onOpenChange={onOpenChange}
      title={listing.title}
      description={
        <span>
          <span className="font-mono">#{listing.id}</span> ·{" "}
          {listing.category_name}
        </span>
      }
      headerActions={
        <StatusBadge status={listing.status} label={listing.status_label} />
      }
      footer={
        reviewable && (
          <>
            <Button
              variant="outline"
              className="text-destructive hover:text-destructive"
              onClick={() => onAction("reject", listing)}
            >
              <LISTING_ACTION_ICONS.reject />
              {t("reject.button")}
            </Button>
            <Button onClick={() => onAction("approve", listing)}>
              <LISTING_ACTION_ICONS.approve />
              {t("approve.button")}
            </Button>
          </>
        )
      }
    >
      <Body listing={listing} />
    </DetailsDrawer>
  );
}

function Body({ listing }: { listing: ListingRow }) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const t = useTranslations("Listings.details");
  const tListings = useTranslations("Listings");

  const empty = <span className="text-muted-foreground">—</span>;
  const date = (value: string | null) =>
    value ? format.dateTime(new Date(value), DATE_TIME) : empty;
  const weight = (value: ListingWeight | undefined) =>
    value ? `${format.number(value.value)} ${value.unit}` : empty;

  const attributes: ListingAttributes = listing.attributes ?? {};
  const extra = Object.entries(attributes).filter(
    ([key, value]) =>
      !KNOWN_ATTRIBUTES.has(key) && value !== null && value !== undefined,
  );

  const making = listing.making
    ? listing.making.type === "per_gram"
      ? t("makingPerGram", { value: format.number(listing.making.value) })
      : `${format.number(listing.making.value)} · ${humanize(listing.making.type)}`
    : null;

  const country = listing.countryInfo;
  const seller = listing.seller;

  return (
    <>
      {listing.status === "under_review" && (
        <Section title={t("reviewReasons")}>
          <ReviewReasons reasons={listing.review_reasons} />
        </Section>
      )}

      {listing.reject_reason && (
        <Section title={t("rejectReason")}>
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-[13px] leading-relaxed text-pretty text-foreground">
            {listing.reject_reason}
          </p>
        </Section>
      )}

      {(listing.paused_reason_label || listing.paused_reason) && (
        <Section title={t("pausedReason")}>
          <p className="rounded-lg bg-muted px-3 py-2 text-[13px] leading-relaxed text-pretty text-foreground">
            {listing.paused_reason_label || listing.paused_reason}
          </p>
        </Section>
      )}

      <Section title={t("media")}>
        {listing.media.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t("noMedia")}</p>
        ) : (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {listing.media.map((item, index) => (
              <li key={item.id}>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  title={t("openMedia")}
                  className="relative block aspect-square overflow-hidden rounded-md border border-border bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  {item.kind === "video" ? (
                    <span className="flex size-full items-center justify-center text-muted-foreground">
                      <PlayIcon aria-hidden className="size-5" />
                    </span>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element -- listing photos come from the API's storage host
                    <img
                      src={item.thumb_url ?? item.url}
                      alt={t("photo", { n: index + 1 })}
                      className="size-full object-cover"
                    />
                  )}
                </a>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t("item")}>
        <DrawerDetails>
          <Detail label={t("category")}>{listing.category_name}</Detail>
          <Detail label={t("type")}>
            {listing.type ? humanize(listing.type) : empty}
          </Detail>
          <Detail label={t("karat")}>
            {(listing.karat ?? attributes.karat) || empty}
          </Detail>
          <Detail label={t("condition")}>
            {attributes.condition ? humanize(attributes.condition) : empty}
          </Detail>
          <Detail label={t("hallmark")}>
            {attributes.hallmark === undefined
              ? empty
              : attributes.hallmark
                ? t("yes")
                : t("no")}
          </Detail>
          <Detail label={t("grossWeight")}>
            {weight(attributes.gross_weight)}
          </Detail>
          <Detail label={t("netGoldWeight")}>
            {weight(attributes.net_gold_weight)}
          </Detail>
          <Detail label={t("making")}>{making ?? empty}</Detail>
          <Detail label={t("quantity")}>
            <span className="tabular-nums">
              {t("quantityValue", {
                available: listing.quantity_available,
                total: listing.quantity,
                sold: listing.sold_quantity,
              })}
            </span>
          </Detail>
          <Detail label={t("location")}>
            <span className="flex items-center gap-1.5">
              {country && (
                <Image
                  src={country.flag}
                  alt=""
                  width={20}
                  height={14}
                  className="h-3.5 w-5 rounded-xs object-cover"
                />
              )}
              {[listing.city?.name, country?.name[locale] ?? listing.country]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </Detail>
          {extra.map(([key, value]) => (
            <Detail key={key} label={humanize(key)}>
              {typeof value === "object"
                ? JSON.stringify(value)
                : String(value)}
            </Detail>
          ))}
        </DrawerDetails>
        {listing.description && (
          <p className="text-[13px] leading-relaxed text-pretty whitespace-pre-line text-foreground">
            {listing.description}
          </p>
        )}
      </Section>

      <Section title={t("price")}>
        <DrawerDetails>
          <Detail label={t("pricingMode")}>
            {listing.badge_label ||
              (listing.pricing_mode === "live" ||
              listing.pricing_mode === "fixed"
                ? t(`pricingModes.${listing.pricing_mode}`)
                : humanize(listing.pricing_mode))}
          </Detail>
          {listing.fixed_price && (
            <Detail label={t("fixedPrice")}>
              <MoneyValue money={listing.fixed_price} />
            </Detail>
          )}
          {listing.min_price && (
            <Detail label={t("minPrice")}>
              <MoneyValue money={listing.min_price} />
            </Detail>
          )}
          {listing.fair_price && (
            <Detail label={t("fairPrice")}>
              <MoneyValue money={listing.fair_price} />
            </Detail>
          )}
        </DrawerDetails>

        {listing.price_breakdown ? (
          <dl className="flex flex-col gap-1.5 rounded-lg border border-border p-3 text-[13px]">
            {(["gold_value", "making", "stones", "vat"] as const).map((key) => (
              <div key={key} className="flex items-center justify-between">
                <dt className="text-muted-foreground">
                  {t(`breakdown.${key}`)}
                </dt>
                <dd className="tabular-nums">
                  <MoneyValue money={listing.price_breakdown?.[key] ?? null} />
                </dd>
              </div>
            ))}
            <div className="mt-1 flex items-center justify-between border-t border-border pt-2 font-semibold text-foreground">
              <dt>{t("breakdown.total")}</dt>
              <dd className="tabular-nums">
                <MoneyValue
                  money={listing.price_breakdown.total ?? listing.price}
                />
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-[13px] font-semibold text-foreground">
            <MoneyValue money={listing.price} />
          </p>
        )}
        {(listing.price_breakdown?.updated_at || listing.price_updated_at) && (
          <p className="text-[11px] text-muted-foreground">
            {t("priceUpdated", {
              date: format.dateTime(
                new Date(
                  (listing.price_breakdown?.updated_at ||
                    listing.price_updated_at) as string,
                ),
                DATE_TIME,
              ),
            })}
          </p>
        )}
      </Section>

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
                {listing.user ? (
                  <span>
                    {listing.user.name}{" "}
                    <span className="text-muted-foreground">
                      #{listing.user.id}
                    </span>
                  </span>
                ) : (
                  empty
                )}
              </Detail>
            </DrawerDetails>
            <div className="flex flex-wrap gap-2">
              {seller.type === "store" && (
                <Button asChild variant="outline" size="sm">
                  <Link href={`/stores?q=${seller.id}`}>
                    <ExternalLinkIcon />
                    {t("openStore")}
                  </Link>
                </Button>
              )}
              {listing.user && (
                <Button asChild variant="outline" size="sm">
                  <Link href={`/users?q=${listing.user.id}`}>
                    <ExternalLinkIcon />
                    {t("openUser")}
                  </Link>
                </Button>
              )}
            </div>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">{t("noSeller")}</p>
        )}
      </Section>

      <Section title={t("activity")}>
        <DrawerDetails>
          <Detail label={t("published")}>{date(listing.published_at)}</Detail>
          {listing.reserved_until && (
            <Detail label={t("reservedUntil")}>
              {date(listing.reserved_until)}
            </Detail>
          )}
          <Detail label={t("expires")}>{date(listing.expires_at)}</Detail>
          <Detail label={t("views")}>
            <span className="tabular-nums">
              {format.number(listing.counts.views)}
            </span>
          </Detail>
          <Detail label={t("saves")}>
            <span className="tabular-nums">
              {format.number(listing.counts.saves)}
            </span>
          </Detail>
          <Detail label={t("offers")}>
            <span className="tabular-nums">
              {format.number(listing.counts.offers)}
            </span>
          </Detail>
        </DrawerDetails>
      </Section>
    </>
  );
}

// The API's own formatting ("1,600 د.إ"), or "—"
function MoneyValue({ money }: { money: Money | null | undefined }) {
  if (!money) return <span className="text-muted-foreground">—</span>;
  return <span className="tabular-nums">{money.formatted}</span>;
}
