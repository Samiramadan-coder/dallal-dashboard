import { LockIcon } from "lucide-react";
import { useTranslations } from "next-intl";

// Says why a settings tab has no inputs
export default function PlatformNote() {
  const t = useTranslations("Settings.platformRules");

  return (
    <p className="flex items-start gap-2 rounded-xl border border-border bg-muted px-4 py-3 text-xs text-muted-foreground">
      <LockIcon className="mt-px size-3.5 shrink-0" aria-hidden />
      <span>
        <span className="font-semibold text-foreground">{t("title")}</span>{" "}
        {t("description")}
      </span>
    </p>
  );
}
