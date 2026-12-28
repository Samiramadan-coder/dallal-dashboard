"use client";

import { RotateCw } from "lucide-react";
import { useTranslations } from "next-intl";

import { getCategory } from "@/lib/actions/categories";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDetail } from "@/components/reusable/use-detail";
import FieldsSection from "./fields-section";
import DetailsSection from "./details-section";

// A category's editor, loaded the first time its row opens. The row keeps
// this mounted after closing, so unsaved edits survive collapsing it.
// Two sections, each saved on its own: details and fields. Its item types
// are managed under CMS → Lists Management
export default function CategoryPanel({
  categoryId,
  // Known from the list; sizes the skeleton to the real editor
  expectedFields,
}: {
  categoryId: number;
  expectedFields: number;
}) {
  const t = useTranslations("Cms.categories.form");
  const tCommon = useTranslations("Common");
  const {
    status,
    detail: category,
    retry,
    setDetail,
  } = useDetail(getCategory, [categoryId]);

  // After fields are created: refresh the saved lists. A failed
  // reload keeps what's shown rather than replacing it with an error
  async function reload() {
    const result = await getCategory(categoryId);
    if (result.ok) setDetail(result.data);
    return result.ok;
  }

  if (status === "error") {
    return (
      <div role="alert" className="flex items-center gap-3">
        <p className="text-xs text-destructive">{t("loadFailed")}</p>
        <Button variant="outline" size="sm" onClick={retry}>
          <RotateCw />
          {tCommon("TryAgain")}
        </Button>
      </div>
    );
  }

  if (!category) {
    return (
      <div aria-busy className="flex flex-col gap-4">
        <Skeleton className="h-56 w-full rounded-xl" />
        <Skeleton
          className="w-full rounded-xl"
          style={{ height: `${Math.min(expectedFields, 4) * 3 + 6}rem` }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <DetailsSection category={category} />
      <FieldsSection category={category} reload={reload} />
    </div>
  );
}
