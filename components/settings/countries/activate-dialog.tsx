"use client";

import { toast } from "sonner";
import { Rocket } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { toFormData } from "@/lib/api/form-data";
import { saveCountry } from "@/lib/actions/countries";
import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import ConfirmDialog from "@/components/reusable/confirm-dialog";

// Confirms making a country Live. Activating is a normal update with status
// "live"; the backend decides whether the country is ready (refusing with a
// message if not), clears its cache and notifies the waitlist
export default function ActivateDialog({
  country,
  open,
  onOpenChange,
}: {
  country: Country;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Settings.Countries.Activate");
  const tCommon = useTranslations("Common");
  const countryName = country.name[locale];

  async function activate() {
    const result = await saveCountry(
      toFormData({
        name: country.name,
        code: country.code,
        status: "live",
        is_active: true,
      }),
      country.id,
    );

    if (!result.ok) {
      toast.error(result.message || tCommon("UpdateFailed"));
      return false;
    }

    toast.success(
      result.data.message || t("activated", { country: countryName }),
    );
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      icon={Rocket}
      title={t("title", { country: countryName })}
      description={`${t("description")} ${t("waitlist", {
        count: country.waitlist_count ?? 0,
      })}`}
      confirmLabel={t("confirm")}
      requireReason={false}
      onConfirm={activate}
    />
  );
}
