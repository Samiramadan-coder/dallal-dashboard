import { Construction, type LucideIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";

// Stand-in for a tab or section that isn't built yet (no endpoint yet)
export default async function PagePlaceholder({
  title,
  icon: Icon,
}: {
  title: string;
  icon: LucideIcon;
}) {
  const t = await getTranslations("layout");

  return (
    <div className="flex items-center justify-center py-8">
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-dashed border-primary/40 bg-card px-6 py-14 text-center">
        {/* Soft brand glow behind the icon */}
        <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto size-64 rounded-full bg-secondary/10 blur-3xl" />

        <div className="relative mx-auto flex size-16 items-center justify-center rounded-2xl bg-secondary text-primary shadow-sm">
          <Icon aria-hidden className="size-7" />
        </div>

        <span className="relative mt-6 inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary">
          <Construction aria-hidden className="size-3.5" />
          {t("placeholder.badge")}
        </span>

        <h2 className="relative mt-4 text-xl font-bold text-foreground">
          {title}
        </h2>

        <p className="relative mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          {t("placeholder.description")}
        </p>

        <div
          aria-hidden
          className="relative mx-auto mt-8 flex max-w-xs flex-col gap-2.5"
        >
          <div className="h-2.5 w-full rounded-full bg-muted" />
          <div className="mx-auto h-2.5 w-4/5 rounded-full bg-muted" />
          <div className="mx-auto h-2.5 w-3/5 rounded-full bg-muted" />
        </div>
      </div>
    </div>
  );
}
