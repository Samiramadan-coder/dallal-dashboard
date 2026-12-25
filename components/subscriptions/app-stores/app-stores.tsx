"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Check, Copy, Plus, RefreshCw, Store } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { deleteIapProduct, resendIapPrice } from "@/lib/actions/iap";
import { cn } from "@/lib/utils";
import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import type { Plan } from "@/types/subscriptions";
import {
  IAP_PLATFORMS,
  type IapPlatform,
  type IapPriceSync,
  type IapProduct,
  type IapProducts,
} from "@/types/iap";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import EditBtn from "@/components/reusable/edit-btn";
import DeleteBtn from "@/components/reusable/delete-btn";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import ProductForm from "./product-form";

const DATE = {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
} as const;

// The App Store and Google Play links (DH-153): whether the API can reach
// each store, which store product sells which plan or boost, and the last
// price sent for each one in each country
export default function AppStores({
  data,
  syncs,
  plans,
  countries,
  canEdit,
}: {
  data: IapProducts;
  syncs: IapPriceSync[];
  plans: Pick<Plan, "key" | "name">[];
  countries: Pick<Country, "code" | "name">[];
  // subscriptions.edit, and an admin of every country
  canEdit: boolean;
}) {
  const t = useTranslations("Subscriptions.appStores");
  const tCommon = useTranslations("Common");
  const format = useFormatter();
  const locale = useLocale() as Locale;
  const [editing, setEditing] = useState<IapProduct | "new" | null>(null);

  const countryName = (code: string) =>
    countries.find((c) => c.code.toUpperCase() === code.toUpperCase())?.name[
      locale
    ] ?? code;

  const remove = async (product: IapProduct) => {
    const result = await deleteIapProduct(product.id);
    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || tCommon("DeletedSuccessfully"));
  };

  const what = (product: IapProduct) =>
    product.item === "plan"
      ? [
          // The API's plan_name isn't translated
          plans.find((plan) => plan.key === product.plan)?.name[locale] ??
            product.plan_name,
          product.cycle_label,
        ]
          .filter(Boolean)
          .join(" · ")
      : [product.item_label, product.boost_kind_label]
          .filter(Boolean)
          .join(" · ");

  const addButton = canEdit && (
    <Button
      type="button"
      size="sm"
      onClick={() => setEditing("new")}
      className="bg-secondary text-primary-foreground hover:bg-secondary/90"
    >
      <Plus />
      {t("products.add")}
    </Button>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        {IAP_PLATFORMS.map((platform) => (
          <PlatformCard
            key={platform}
            platform={platform}
            configured={data.configured[platform]}
            url={data.notification_urls[platform]}
            linked={data.products.filter((p) => p.platform === platform).length}
          />
        ))}
      </div>

      <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-foreground">
              {t("products.title")}
            </h2>
            <p className="text-xs text-muted-foreground">
              {t("products.description")}
            </p>
          </div>
          {data.products.length > 0 && addButton}
        </header>

        {data.products.length === 0 ? (
          <EmptyState
            size="compact"
            icon={Store}
            title={t("products.empty")}
            action={addButton || undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("table.store")}</TableHead>
                  <TableHead>{t("table.sells")}</TableHead>
                  <TableHead>{t("table.productId")}</TableHead>
                  <TableHead>{t("table.status")}</TableHead>
                  {canEdit && <TableHead className="w-20" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="text-xs">
                      {product.platform_label}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-[13px] font-medium text-foreground">
                          {what(product)}
                        </span>
                        <span
                          dir="ltr"
                          className="text-start font-mono text-[11px] text-muted-foreground"
                        >
                          {product.sku}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span dir="ltr" className="font-mono text-xs">
                        {product.product_id}
                        {product.base_plan_id && ` / ${product.base_plan_id}`}
                      </span>
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={product.is_active ? "active" : "inactive"}
                      />
                    </TableCell>
                    {canEdit && (
                      <TableCell>
                        <div className="flex items-center justify-end gap-0.5">
                          <EditBtn onClick={() => setEditing(product)} />
                          <DeleteBtn onDelete={() => remove(product)} />
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <header className="space-y-1">
          <h2 className="text-sm font-semibold text-foreground">
            {t("syncs.title")}
          </h2>
          <p className="text-xs text-muted-foreground">
            {t("syncs.description")}
          </p>
        </header>

        {syncs.length === 0 ? (
          <EmptyState
            size="compact"
            icon={RefreshCw}
            title={t("syncs.empty")}
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("table.store")}</TableHead>
                  <TableHead>{t("table.item")}</TableHead>
                  <TableHead>{t("table.country")}</TableHead>
                  <TableHead>{t("table.price")}</TableHead>
                  <TableHead>{t("table.status")}</TableHead>
                  <TableHead>{t("table.updated")}</TableHead>
                  {canEdit && <TableHead className="w-12" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {syncs.map((sync) => (
                  <TableRow key={sync.id}>
                    <TableCell className="text-xs">
                      {sync.platform_label}
                    </TableCell>
                    <TableCell>
                      <span dir="ltr" className="font-mono text-[11px]">
                        {sync.sku}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs">
                      {countryName(sync.country)}
                    </TableCell>
                    <TableCell
                      dir="ltr"
                      className="text-start text-[13px] font-semibold tabular-nums"
                    >
                      {sync.amount.formatted}
                    </TableCell>
                    <TableCell className="max-w-80 whitespace-normal">
                      <StatusBadge
                        status={sync.status}
                        label={sync.status_label}
                      />
                      {sync.message && (
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {sync.message}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {format.dateTime(
                        new Date(sync.synced_at ?? sync.requested_at),
                        DATE,
                      )}
                    </TableCell>
                    {canEdit && (
                      <TableCell>
                        <ResendButton sync={sync} />
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      {editing && (
        <ProductForm
          product={editing === "new" ? null : editing}
          plans={plans}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function PlatformCard({
  platform,
  configured,
  url,
  linked,
}: {
  platform: IapPlatform;
  configured: { purchases: boolean; prices: boolean } | undefined;
  url: string | undefined;
  linked: number;
}) {
  const t = useTranslations("Subscriptions.appStores");
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("platform.copyFailed"));
    }
  };

  const check = (ok: boolean | undefined, label: string) => (
    <li className="flex items-center gap-2 text-xs">
      <StatusBadge
        status={ok ? "active" : "inactive"}
        label={ok ? t("platform.ready") : t("platform.notSet")}
      />
      <span className="text-muted-foreground">{label}</span>
    </li>
  );

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <header className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-foreground">
          {t(`form.platforms.${platform}`)}
        </h2>
        <span className="text-xs text-muted-foreground">
          {t("platform.linked", { count: linked })}
        </span>
      </header>
      <ul className="flex flex-col gap-1.5">
        {check(configured?.purchases, t("platform.purchases"))}
        {check(configured?.prices, t("platform.prices"))}
      </ul>
      {url && (
        <div className="space-y-1">
          <p className="text-[11px] text-muted-foreground">
            {t("platform.notifications")}
          </p>
          <div className="flex items-center gap-1">
            <code
              dir="ltr"
              title={url}
              className="min-w-0 flex-1 truncate rounded bg-muted px-1.5 py-0.5 text-start text-[11px] text-muted-foreground"
            >
              {url}
            </code>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={copied ? t("platform.copied") : t("platform.copy")}
              onClick={() => void copy()}
              className="text-muted-foreground hover:text-foreground [&_svg]:size-3.5"
            >
              {copied ? <Check className="text-secondary" /> : <Copy />}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

// Sends this price to the store again, e.g. after linking the product or
// fixing a price the store refused
function ResendButton({ sync }: { sync: IapPriceSync }) {
  const t = useTranslations("Subscriptions.appStores.syncs");
  const tCommon = useTranslations("Common");
  const [pending, start] = useTransition();

  const resend = () =>
    start(async () => {
      const result = await resendIapPrice({
        platform: sync.platform as IapPlatform,
        sku: sync.sku,
        country_id: sync.country_id,
      });
      if (!result.ok) {
        toast.error(result.message || tCommon("ErrorOccurred"));
        return;
      }
      toast.success(result.data.message || t("sent"));
    });

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={t("resend")}
      title={t("resend")}
      disabled={pending}
      onClick={resend}
      className="text-muted-foreground hover:text-foreground [&_svg]:size-3.5"
    >
      <RefreshCw className={cn(pending && "animate-spin")} />
    </Button>
  );
}
