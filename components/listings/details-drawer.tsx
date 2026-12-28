"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  ExternalLinkIcon,
  FileCheckIcon,
  FileTextIcon,
  FolderInputIcon,
  MoreHorizontalIcon,
  PlayIcon,
} from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { getListing } from "@/lib/actions/listings";
import type { Locale } from "@/types/shared";
import type { Money } from "@/types/subscriptions";
import type {
  AttributeDetail,
  ListingDetail,
  ListingRow,
} from "@/types/listings";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import DetailsDrawer, {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import { ReviewReasons } from "./cells";
import type { CategoryOption } from "./filters";
import {
  LISTING_ACTION_ICONS,
  type ListingAction,
} from "./listing-action-dialog";
import { USER_ACTION_ICONS } from "@/components/users/user-action-dialog";
import { useCategory } from "./use-category";

type Target = { id: number; title: string };

// A listing as the drawer shows it: its row, with what GET /listings/{id}
// adds on top
type Current = ListingRow & ListingDetail;

type State =
  | { status: "loading" }
  | { status: "ready"; detail: ListingDetail }
  | { status: "error" };

const DATE = { day: "numeric", month: "short", year: "numeric" } as const;
const DATE_TIME = { ...DATE, hour: "numeric", minute: "2-digit" } as const;

// The price parts in order. Jewellery has gold value, making and stones;
// bullion has metal value and premium. VAT always shows
const BREAKDOWN_PARTS = [
  "gold_value",
  "metal_value",
  "making",
  "stones",
  "premium",
  "vat",
] as const;

// Attributes the drawer shows elsewhere: the title in the header, the
// description under the item, the city in Location
const SHOWN_ELSEWHERE = new Set(["title", "description", "city_id"]);

// "like_new" → "Like new": for a key the catalog has no name for
function humanize(key: string) {
  const text = key.replace(/[_-]+/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Only a live listing can be paused (the API answers not_live), and only
// one an admin paused can be resumed (not_paused_by_admin)
export function pauseAction(
  listing: Pick<ListingRow, "status" | "paused_reason">,
): "pause" | "resume" | null {
  if (listing.status === "active") return "pause";
  if (listing.status === "paused" && listing.paused_reason === "admin") {
    return "resume";
  }
  return null;
}

// A certificate waits for a check, or one was checked
export function hasMaterialCheck(
  listing: Pick<ListingRow, "material_status" | "has_material_certificate">,
) {
  return Boolean(listing.material_status || listing.has_material_certificate);
}

// One listing, loaded on open (GET /admin/listings/{id}) for its labelled
// attributes; the row fills the header meanwhile. Approve / Reject while
// under review; pause / resume, change category and remove with
// listings.edit; the material check with listings.review
export default function ListingDetailsDrawer({
  listing,
  categories,
  version,
  open,
  onOpenChange,
  canReview,
  canEdit,
  onAction,
  onChangeCategory,
  onCheckMaterial,
  onConvert,
}: {
  listing: ListingRow;
  // The catalog's categories: type names, and whether "Change category"
  // can show. Empty when the admin can't read the catalog
  categories: CategoryOption[];
  // Bumped after an action that changes the listing: loads it again
  version: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // listings.review: Approve / Reject, material check
  canReview: boolean;
  // listings.edit: pause / resume, change category, remove
  canEdit: boolean;
  onAction: (action: ListingAction, target: Target) => void;
  onChangeCategory: (listing: Current) => void;
  onCheckMaterial: (listing: Current) => void;
  // Set when the admin may ask the seller to open a store
  onConvert?: (user: { id: number; name: string }) => void;
}) {
  const t = useTranslations("Listings");
  const [state, setState] = useState<State>({ status: "loading" });
  // Bumped by "Try again"
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getListing(listing.id).then((result) => {
      if (cancelled) return;
      setState(
        result.ok
          ? { status: "ready", detail: result.data }
          : { status: "error" },
      );
    });

    return () => {
      cancelled = true;
    };
  }, [listing.id, version, attempt]);

  const current: Current | undefined =
    state.status === "ready" ? { ...listing, ...state.detail } : undefined;
  const shown = current ?? listing;

  const reviewable = canReview && shown.status === "under_review";
  const pause = canEdit ? pauseAction(shown) : null;
  const canMove = canEdit && categories.length > 0;

  return (
    <DetailsDrawer
      size="lg"
      trigger={null}
      open={open}
      onOpenChange={onOpenChange}
      title={shown.title}
      description={
        <span>
          <span className="font-mono">#{shown.id}</span> · {shown.category_name}
        </span>
      }
      headerActions={
        <>
          <StatusBadge status={shown.status} label={shown.status_label} />
          {current && canEdit && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("moreActions")}
                  title={t("moreActions")}
                >
                  <MoreHorizontalIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {canMove && (
                  <DropdownMenuItem onSelect={() => onChangeCategory(current)}>
                    <FolderInputIcon />
                    {t("changeCategory.button")}
                  </DropdownMenuItem>
                )}
                {canMove && <DropdownMenuSeparator />}
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => onAction("remove", current)}
                >
                  <LISTING_ACTION_ICONS.remove />
                  {t("remove.button")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </>
      }
      status={state.status}
      onRetry={() => {
        setState({ status: "loading" });
        setAttempt((n) => n + 1);
      }}
      footer={
        current &&
        (reviewable ? (
          <>
            <Button
              variant="outline"
              className="text-destructive hover:text-destructive"
              onClick={() => onAction("reject", current)}
            >
              <LISTING_ACTION_ICONS.reject />
              {t("reject.button")}
            </Button>
            <Button onClick={() => onAction("approve", current)}>
              <LISTING_ACTION_ICONS.approve />
              {t("approve.button")}
            </Button>
          </>
        ) : (
          pause && (
            <PauseButton
              action={pause}
              onClick={() => onAction(pause, current)}
            />
          )
        ))
      }
    >
      {current && (
        <Body
          listing={current}
          categories={categories}
          canReview={canReview}
          onCheckMaterial={() => onCheckMaterial(current)}
          onConvert={onConvert}
        />
      )}
    </DetailsDrawer>
  );
}

function PauseButton({
  action,
  onClick,
}: {
  action: "pause" | "resume";
  onClick: () => void;
}) {
  const t = useTranslations("Listings");
  const Icon = LISTING_ACTION_ICONS[action];
  return (
    <Button variant="outline" onClick={onClick}>
      <Icon />
      {t(`${action}.button`)}
    </Button>
  );
}

function Body({
  listing,
  categories,
  canReview,
  onCheckMaterial,
  onConvert,
}: {
  listing: Current;
  categories: CategoryOption[];
  canReview: boolean;
  onCheckMaterial: () => void;
  onConvert?: (user: { id: number; name: string }) => void;
}) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const t = useTranslations("Listings.details");
  const tListings = useTranslations("Listings");

  // The type's name comes from the catalog; the API sends only its key
  const category = useCategory(
    listing.type
      ? categories.find((item) => item.key === listing.category)?.id
      : undefined,
  );
  const typeName =
    category.status === "ready" && listing.type
      ? category.category.types.find((type) => type.key === listing.type)?.name[
          locale
        ]
      : undefined;

  const empty = <span className="text-muted-foreground">—</span>;
  const date = (value: string | null) =>
    value ? format.dateTime(new Date(value), DATE_TIME) : empty;

  // value_label when the API sends one ("Yes", "21 karat", "5.2 g"),
  // otherwise the value as it reads
  const attributeValue = ({ value, value_label }: AttributeDetail) => {
    if (value_label) return value_label;
    if (value === null || value === undefined || value === "") return empty;
    if (typeof value === "boolean") return value ? t("yes") : t("no");
    if (typeof value === "number") {
      return <span className="tabular-nums">{format.number(value)}</span>;
    }
    if (Array.isArray(value)) return value.join(locale === "ar" ? "، " : ", ");
    if (typeof value === "object" && "value" in value) {
      const { value: amount, unit } = value as {
        value: unknown;
        unit?: string;
      };
      return (
        <span className="tabular-nums">
          {typeof amount === "number" ? format.number(amount) : String(amount)}{" "}
          {unit}
        </span>
      );
    }
    return typeof value === "object" ? JSON.stringify(value) : String(value);
  };

  const attributes = (listing.attribute_details ?? []).filter(
    (item) => !SHOWN_ELSEWHERE.has(item.key),
  );

  const country = listing.countryInfo;
  const seller = listing.seller;
  const user = listing.user;
  const history = listing.seller_history;
  const ConvertIcon = USER_ACTION_ICONS.convert;
  const tUsers = useTranslations("Users");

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

      {hasMaterialCheck(listing) && (
        <Section title={t("material")}>
          <div className="flex flex-wrap items-center gap-2">
            {listing.material_status_label && (
              <StatusBadge
                status={listing.material_status ?? ""}
                label={listing.material_status_label}
              />
            )}
            {listing.has_material_certificate && (
              <Button asChild variant="outline" size="sm">
                <a
                  href={`/api/listings/${listing.id}/certificate`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <FileTextIcon />
                  {t("openCertificate")}
                </a>
              </Button>
            )}
            {canReview && listing.has_material_certificate && (
              <Button size="sm" onClick={onCheckMaterial}>
                <FileCheckIcon />
                {tListings("material.button")}
              </Button>
            )}
          </div>
          {!listing.has_material_certificate && (
            <p className="text-xs text-muted-foreground">
              {t("noCertificate")}
            </p>
          )}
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
          <Detail label={t("category")}>
            <span className="flex flex-wrap items-center gap-1.5">
              {listing.category_name}
              {listing.category_badge && (
                <Badge variant="outline">{listing.category_badge}</Badge>
              )}
            </span>
          </Detail>
          <Detail label={t("type")}>
            {listing.type ? (typeName ?? humanize(listing.type)) : empty}
          </Detail>
          {attributes.map((item) => (
            <Detail key={item.key} label={item.label || humanize(item.key)}>
              {attributeValue(item)}
            </Detail>
          ))}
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
            {BREAKDOWN_PARTS.filter(
              (key) => key === "vat" || listing.price_breakdown?.[key],
            ).map((key) => (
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
                  <Link href={`/stores?q=${encodeURIComponent(seller.name)}`}>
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
              {user && onConvert && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onConvert(user)}
                >
                  <ConvertIcon />
                  {tUsers("convert.button")}
                </Button>
              )}
            </div>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">{t("noSeller")}</p>
        )}
      </Section>

      {history && (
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
                      {date(sanction.at)}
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
            <p className="text-xs text-muted-foreground">
              {t("sellerHistory.noSanctions")}
            </p>
          )}
        </Section>
      )}

      {listing.reports && (
        <Section title={t("reports.title")}>
          {listing.reports.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {listing.reports.map((report) => (
                <li
                  key={report.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-[13px]"
                >
                  <span className="flex flex-col">
                    <span className="font-medium text-foreground">
                      {report.reason_label}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      #{report.id} · {date(report.created_at)}
                    </span>
                  </span>
                  <StatusBadge
                    status={report.status}
                    label={report.status_label}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted-foreground">
              {t("reports.empty")}
            </p>
          )}
        </Section>
      )}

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
