"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";

import { humanize } from "@/lib/utils";
import type { Locale } from "@/types/shared";
import type { AttributeDetail } from "@/types/listings";
import CountryFlag from "@/components/reusable/country-flag";
import { Badge } from "@/components/ui/badge";
import {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
} from "@/components/reusable/details-drawer";
import Dash from "@/components/reusable/dash";
import type { CategoryOption } from "./filters";
import { useCategory } from "./use-category";
import type { Current } from "./rules";

// Attributes the drawer shows elsewhere: the title in the header, the
// description under the item, the city in Location
const SHOWN_ELSEWHERE = new Set(["title", "description", "city_id"]);

// The item itself: category, type, attributes, quantity and where it is
export function Item({
  listing,
  categories,
}: {
  listing: Current;
  categories: CategoryOption[];
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Listings.details");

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

  const attributes = (listing.attribute_details ?? []).filter(
    (item) => !SHOWN_ELSEWHERE.has(item.key),
  );
  const country = listing.countryInfo;

  return (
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
          {listing.type ? (typeName ?? humanize(listing.type)) : <Dash />}
        </Detail>
        {attributes.map((item) => (
          <Detail key={item.key} label={item.label || humanize(item.key)}>
            <AttributeValue attribute={item} />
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
            {country && <CountryFlag src={country.flag} />}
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
  );
}

function AttributeValue({
  attribute: { value, value_label },
}: {
  attribute: AttributeDetail;
}) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const t = useTranslations("Listings.details");

  // value_label when the API sends one ("Yes", "21 karat", "5.2 g"),
  // otherwise the value as it reads
  if (value_label) return value_label;
  if (value === null || value === undefined || value === "") return <Dash />;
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
}
