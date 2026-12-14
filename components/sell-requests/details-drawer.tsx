"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ExternalLinkIcon } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { getSellRequest } from "@/lib/actions/sell-requests";
import type { Locale } from "@/types/shared";
import type { SellRequest, SellRequestRow } from "@/types/sell-requests";
import { Button } from "@/components/ui/button";
import DetailsDrawer, {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import { useVerificationLabels } from "@/components/verifications/use-verification-labels";
import {
  SELL_REQUEST_ACTION_ICONS,
  type SellRequestAction,
} from "./action-dialog";
import { Flags } from "./cells";

type State =
  | { status: "loading" }
  | { status: "ready"; detail: SellRequest }
  | { status: "error" };

const DATE_TIME = {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
} as const;

// Loaded on open (GET /sell-requests/{id}); the row fills the header
// meanwhile. Approve / Reject while under review
export default function SellRequestDetailsDrawer({
  item,
  open,
  onOpenChange,
  canReview,
  onAction,
}: {
  item: SellRequestRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // listings.review
  canReview: boolean;
  onAction: (action: SellRequestAction, item: SellRequestRow) => void;
}) {
  const t = useTranslations("SellRequests");
  const [state, setState] = useState<State>({ status: "loading" });
  // Bumped by "Try again"
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getSellRequest(item.id).then((result) => {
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
  }, [item.id, attempt]);

  const current: SellRequestRow | undefined =
    state.status === "ready" ? { ...item, ...state.detail } : undefined;
  const shown = current ?? item;

  return (
    <DetailsDrawer
      size="lg"
      trigger={null}
      open={open}
      onOpenChange={onOpenChange}
      title={shown.type_name || shown.category_name}
      description={
        <span>
          <span className="font-mono">#{shown.id}</span> · {shown.category_name}
        </span>
      }
      headerActions={
        <StatusBadge status={shown.status} label={shown.status_label} />
      }
      status={state.status}
      onRetry={() => {
        setState({ status: "loading" });
        setAttempt((n) => n + 1);
      }}
      footer={
        current &&
        canReview &&
        current.status === "under_review" && (
          <>
            <Button
              variant="outline"
              className="text-destructive hover:text-destructive"
              onClick={() => onAction("reject", current)}
            >
              <SELL_REQUEST_ACTION_ICONS.reject />
              {t("reject.button")}
            </Button>
            <Button onClick={() => onAction("approve", current)}>
              <SELL_REQUEST_ACTION_ICONS.approve />
              {t("approve.button")}
            </Button>
          </>
        )
      }
    >
      {current && <Body item={current} />}
    </DetailsDrawer>
  );
}

function Body({ item }: { item: SellRequestRow }) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const t = useTranslations("SellRequests.details");
  const { label } = useVerificationLabels();

  const empty = <span className="text-muted-foreground">—</span>;
  const date = (value: string | null) =>
    value ? format.dateTime(new Date(value), DATE_TIME) : empty;

  const country = item.countryInfo;

  return (
    <>
      {item.reject_reason && (
        <Section title={t("rejectReason")}>
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-[13px] leading-relaxed text-pretty text-foreground">
            {item.reject_reason}
          </p>
        </Section>
      )}

      {item.flags?.length > 0 && (
        <Section title={t("flags")}>
          <Flags flags={item.flags} />
          <p className="text-xs text-muted-foreground">{t("flagsHint")}</p>
        </Section>
      )}

      <Section title={t("photos")}>
        {item.photos.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t("noPhotos")}</p>
        ) : (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {item.photos.map((url, index) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  title={t("openPhoto")}
                  className="relative block aspect-square overflow-hidden rounded-md border border-border bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- signed photo URLs from the API's host */}
                  <img
                    src={url}
                    alt={t("photo", { n: index + 1 })}
                    className="size-full object-cover"
                  />
                </a>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t("item")}>
        <DrawerDetails>
          <Detail label={t("category")}>{item.category_name}</Detail>
          <Detail label={t("type")}>{item.type_name || empty}</Detail>
          {item.details.map((detail) => (
            <Detail key={detail.key} label={detail.label}>
              {detail.value_label ??
                (detail.value === null || typeof detail.value === "object"
                  ? empty
                  : String(detail.value))}
            </Detail>
          ))}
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
            {item.expected_price?.formatted ?? empty}
          </Detail>
          <Detail label={t("estimate")}>
            {item.estimate?.formatted ?? empty}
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
            </div>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">{t("noSeller")}</p>
        )}
      </Section>

      <Section title={t("activity")}>
        <DrawerDetails>
          <Detail label={t("created")}>{date(item.created_at)}</Detail>
          <Detail label={t("reviewed")}>{date(item.reviewed_at)}</Detail>
          <Detail label={t("opened")}>{date(item.opened_at)}</Detail>
          <Detail label={t("expires")}>{date(item.expires_at)}</Detail>
          {item.widened_at && (
            <Detail label={t("widened")}>{date(item.widened_at)}</Detail>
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
    </>
  );
}
