"use client";

import { Info, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { pageGuides, type PageGuide as Guide } from "@/constants/page-guides";
import { loadGuide } from "@/lib/actions/guide";
import type { PageHeaderKey } from "./page-header";
import GuideContent from "./guide-content";
import { useDetail } from "./use-detail";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

// "How does this page work?" button and the drawer it opens. Renders
// nothing for pages without a guide
export default function PageGuide({
  page,
  title,
}: {
  page: PageHeaderKey;
  title: string;
}) {
  const t = useTranslations("pageHeaders.guide");
  const locale = useLocale();
  const guide = pageGuides[page];

  if (!guide) return null;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-secondary transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary"
        >
          <Info className="size-3.5" aria-hidden />
          {t("button")}
        </button>
      </SheetTrigger>

      <SheetContent
        side={locale === "ar" ? "left" : "right"}
        showCloseButton={false}
        className="gap-0 bg-card data-[side=left]:sm:max-w-140 data-[side=right]:sm:max-w-140"
      >
        <SheetHeader className="flex-row items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <SheetTitle className="text-[15px] font-bold text-foreground">
              {t("title")}
            </SheetTitle>
            <SheetDescription className="mt-0.5 text-[11px] text-muted-foreground">
              {title}
            </SheetDescription>
          </div>
          <SheetClose
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted"
            aria-label={t("close")}
          >
            <X className="size-4" />
          </SheetClose>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-4">
          <GuideBody page={page} guide={guide} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

// Mounted with the drawer, so its live parts load only when it opens
function GuideBody({ page, guide }: { page: PageHeaderKey; guide: Guide }) {
  const { status, detail } = useDetail(loadGuide, [page]);

  return (
    <GuideContent
      guide={guide}
      roles={
        status === "loading"
          ? "loading"
          : (detail?.roles ?? []).filter((role) => role.pages.includes(page))
      }
      figures={status === "loading" ? "loading" : (detail?.figures ?? {})}
      wrapLink={(link) => <SheetClose asChild>{link}</SheetClose>}
    />
  );
}
