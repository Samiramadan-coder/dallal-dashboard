"use client";

import { FileCheckIcon, FileTextIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
  DrawerHint,
  DrawerNote,
  DrawerPhotos,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import DateText from "@/components/reusable/date-text";
import { ReviewReasons } from "./cells";
import type { CategoryOption } from "./filters";
import { type Current, hasMaterialCheck } from "./rules";
import { Item } from "./drawer-item";
import { Price } from "./drawer-price";
import { Seller, SellerHistory, ListingReports } from "./drawer-seller";

export default function DrawerBody({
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
  const format = useFormatter();
  const t = useTranslations("Listings.details");

  return (
    <>
      {listing.status === "under_review" && (
        <Section title={t("reviewReasons")}>
          <ReviewReasons reasons={listing.review_reasons} />
        </Section>
      )}

      {listing.reject_reason && (
        <Section title={t("rejectReason")}>
          <DrawerNote tone="destructive">{listing.reject_reason}</DrawerNote>
        </Section>
      )}

      {(listing.paused_reason_label || listing.paused_reason) && (
        <Section title={t("pausedReason")}>
          <DrawerNote tone="muted">
            {listing.paused_reason_label || listing.paused_reason}
          </DrawerNote>
        </Section>
      )}

      {hasMaterialCheck(listing) && (
        <Material
          listing={listing}
          canReview={canReview}
          onCheckMaterial={onCheckMaterial}
        />
      )}

      <Section title={t("media")}>
        {listing.media.length === 0 ? (
          <DrawerHint>{t("noMedia")}</DrawerHint>
        ) : (
          <DrawerPhotos
            photos={listing.media.map((item) => ({
              key: item.id,
              url: item.url,
              thumb: item.thumb_url,
              video: item.kind === "video",
            }))}
            openLabel={t("openMedia")}
            alt={(n) => t("photo", { n })}
          />
        )}
      </Section>

      <Item listing={listing} categories={categories} />
      <Price listing={listing} />
      <Seller listing={listing} onConvert={onConvert} />
      {listing.seller_history && (
        <SellerHistory history={listing.seller_history} />
      )}
      {listing.reports && <ListingReports reports={listing.reports} />}

      <Section title={t("activity")}>
        <DrawerDetails>
          <Detail label={t("published")}>
            <DateText value={listing.published_at} />
          </Detail>
          {listing.reserved_until && (
            <Detail label={t("reservedUntil")}>
              <DateText value={listing.reserved_until} />
            </Detail>
          )}
          <Detail label={t("expires")}>
            <DateText value={listing.expires_at} />
          </Detail>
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

// The certificate behind the item's karat or stones, and its check
function Material({
  listing,
  canReview,
  onCheckMaterial,
}: {
  listing: Current;
  canReview: boolean;
  onCheckMaterial: () => void;
}) {
  const t = useTranslations("Listings.details");
  const tListings = useTranslations("Listings");

  return (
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
        <DrawerHint>{t("noCertificate")}</DrawerHint>
      )}
    </Section>
  );
}
