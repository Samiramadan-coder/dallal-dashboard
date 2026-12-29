import type { SeoMeta } from "@/types/site";

// A text of a page's meta in one language, "" when not written
export function seoText(
  value: SeoMeta["title"] | undefined,
  lang: "ar" | "en",
) {
  return value?.[lang] ?? "";
}
