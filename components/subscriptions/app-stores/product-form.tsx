"use client";

import { useRef } from "react";
import { toast } from "sonner";
import z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Controller,
  useForm,
  useWatch,
  type SubmitHandler,
} from "react-hook-form";
import { useLocale, useTranslations } from "next-intl";

import { saveIapProduct } from "@/lib/actions/iap";
import {
  IAP_ITEMS,
  IAP_PLATFORMS,
  type IapProduct,
  type IapProductInput,
} from "@/types/iap";
import { BILLING_CYCLES, BOOST_KINDS, type Plan } from "@/types/subscriptions";
import type { Locale, T } from "@/types/shared";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import Footer from "@/components/form/footer";
import Header from "@/components/form/header";
import NormalFormSelect from "@/components/form/select";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";

// `t` gets keys under Subscriptions.appStores.form
const productSchema = (t: T) =>
  z
    .object({
      platform: z.enum(IAP_PLATFORMS),
      item: z.enum(IAP_ITEMS),
      plan: z.string(),
      cycle: z.enum(BILLING_CYCLES),
      boost_kind: z.enum(BOOST_KINDS),
      product_id: z.string().trim().min(1, t("productId.required")),
      base_plan_id: z.string().trim(),
      is_active: z.boolean(),
    })
    .superRefine((values, ctx) => {
      if (values.item === "plan" && !values.plan) {
        ctx.addIssue({
          code: "custom",
          path: ["plan"],
          message: t("plan.required"),
        });
      }
    });

type ProductFormValues = z.infer<ReturnType<typeof productSchema>>;

const PRODUCT_ID_EXAMPLES = {
  apple: {
    plan: "com.dallalhoolee.gold.monthly",
    boost: "com.dallalhoolee.boost.featured",
  },
  google: { plan: "gold", boost: "boost_featured" },
} as const;

const FIELDS = [
  "platform",
  "item",
  "plan",
  "cycle",
  "boost_kind",
  "product_id",
  "base_plan_id",
] as const;

// Links a store product to what it sells, or edits the link. Opened by the
// products list, which unmounts it on close
export default function ProductForm({
  product,
  plans,
  onClose,
}: {
  product: IapProduct | null;
  plans: Pick<Plan, "key" | "name">[];
  onClose: () => void;
}) {
  const t = useTranslations("Subscriptions.appStores.form");
  const tCommon = useTranslations("Common");
  const tCycles = useTranslations("Subscriptions.cycles");
  const tKinds = useTranslations("Settings.plansPricing.boost.kinds");
  const locale = useLocale() as Locale;
  const dir = locale === "ar" ? "rtl" : "ltr";
  const form = useRef<HTMLFormElement>(null);

  const {
    control,
    register,
    setError,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema((key) => t(key as never))),
    defaultValues: {
      platform: (product?.platform as ProductFormValues["platform"]) ?? "apple",
      item: (product?.item as ProductFormValues["item"]) ?? "plan",
      plan: product?.plan ?? plans[0]?.key ?? "",
      cycle: (product?.cycle as ProductFormValues["cycle"]) ?? "monthly",
      boost_kind:
        (product?.boost_kind as ProductFormValues["boost_kind"]) ?? "featured",
      product_id: product?.product_id ?? "",
      base_plan_id: product?.base_plan_id ?? "",
      is_active: product?.is_active ?? true,
    },
  });

  const [platform, item] = useWatch({ control, name: ["platform", "item"] });

  const onSubmit: SubmitHandler<ProductFormValues> = async (values) => {
    const input: IapProductInput = {
      platform: values.platform,
      product_id: values.product_id,
      item: values.item,
      ...(values.item === "plan"
        ? { plan: values.plan, cycle: values.cycle }
        : { boost_kind: values.boost_kind }),
      // Google Play subscriptions only
      ...(values.platform === "google" && values.item === "plan"
        ? { base_plan_id: values.base_plan_id || null }
        : {}),
      ...(product ? { is_active: values.is_active } : {}),
    };

    const result = await saveIapProduct(input, product?.id);

    if (!result.ok) {
      Object.entries(result.fieldErrors ?? {}).forEach(([field, message]) => {
        const key = FIELDS.find((name) => name === field);
        if (key) setError(key, { type: "server", message });
      });
      toast.error(result.message || tCommon("ErrorOccurred"));
      return;
    }

    toast.success(
      result.data.message ||
        tCommon(product ? "UpdatedSuccessfully" : "CreatedSuccessfully"),
    );
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 bg-card p-0 sm:max-w-lg"
      >
        <Header
          title={product ? t("editTitle") : t("addTitle")}
          description={t("description")}
        />

        <form
          ref={form}
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex-1 space-y-5 overflow-y-auto px-5 py-5"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <NormalFormSelect<ProductFormValues>
              name="platform"
              control={control}
              required
              label={t("platform")}
              dir={dir}
              options={IAP_PLATFORMS.map((value) => ({
                value,
                label: t(`platforms.${value}`),
              }))}
            />
            <NormalFormSelect<ProductFormValues>
              name="item"
              control={control}
              required
              label={t("item")}
              dir={dir}
              options={IAP_ITEMS.map((value) => ({
                value,
                label: t(`items.${value}`),
              }))}
            />
          </div>

          {item === "plan" ? (
            <div className="grid gap-5 sm:grid-cols-2">
              <NormalFormSelect<ProductFormValues>
                name="plan"
                control={control}
                required
                label={t("plan.label")}
                dir={dir}
                options={plans.map((plan) => ({
                  value: plan.key,
                  label: plan.name[locale],
                }))}
              />
              <NormalFormSelect<ProductFormValues>
                name="cycle"
                control={control}
                required
                label={t("cycle")}
                dir={dir}
                options={BILLING_CYCLES.map((value) => ({
                  value,
                  label: tCycles(value),
                }))}
              />
            </div>
          ) : (
            <NormalFormSelect<ProductFormValues>
              name="boost_kind"
              control={control}
              required
              label={t("boostKind")}
              dir={dir}
              options={BOOST_KINDS.map((value) => ({
                value,
                label: tKinds(value),
              }))}
            />
          )}

          <LabeledField
            required
            id="iap-product-id"
            label={t("productId.label")}
            error={errors.product_id}
          >
            <Input
              {...register("product_id")}
              {...fieldA11yProps("iap-product-id", errors.product_id)}
              dir="ltr"
              placeholder={PRODUCT_ID_EXAMPLES[platform][item]}
              className="h-10 bg-background font-mono"
            />
            <p className="text-xs text-muted-foreground">
              {t(`productId.hint.${platform}`)}
            </p>
          </LabeledField>

          {platform === "google" && item === "plan" && (
            <LabeledField
              id="iap-base-plan"
              label={t("basePlan.label")}
              error={errors.base_plan_id}
            >
              <Input
                {...register("base_plan_id")}
                {...fieldA11yProps("iap-base-plan", errors.base_plan_id)}
                dir="ltr"
                placeholder="monthly"
                className="h-10 bg-background font-mono"
              />
              <p className="text-xs text-muted-foreground">
                {t("basePlan.hint")}
              </p>
            </LabeledField>
          )}

          {product && (
            <Controller
              control={control}
              name="is_active"
              render={({ field }) => (
                <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-background px-3 py-2">
                  <Label htmlFor="iap-active" className="text-sm font-medium">
                    {t("active")}
                  </Label>
                  <Switch
                    id="iap-active"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </div>
              )}
            />
          )}
        </form>

        <Footer form={form} loading={isSubmitting} />
      </DialogContent>
    </Dialog>
  );
}
