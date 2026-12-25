import type { SeoMeta } from "@/types/site";

// A text of a page's meta in one language. Apidog types a country's
// description as a plain string, unlike the rest; that reads as the same
// text in both languages
export function seoText(
  value: SeoMeta["title"] | string | undefined,
  lang: "ar" | "en",
) {
  if (typeof value === "string") return value;
  return value?.[lang] ?? "";
}
