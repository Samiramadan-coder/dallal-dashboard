import type { LocalizedText } from "@/constants/page-guides";
import type { GuideFigure, GuideFigures } from "@/types/guide";
import type { Locale } from "@/types/shared";

const PLACEHOLDER = /\{(\w+)\}/g;

// The figures some guide content names in braces
export function figuresIn(content: unknown): GuideFigure[] {
  const found = JSON.stringify(content ?? null).matchAll(PLACEHOLDER);
  return [...new Set([...found].map(([, key]) => key as GuideFigure))];
}

// A guide text with its live figures. When one is missing, the wording
// without figures (`plain`) is used, never a number that may be wrong
export function guideText(
  text: LocalizedText,
  locale: Locale,
  figures: GuideFigures,
): string {
  const missing = figuresIn(text[locale]).some((key) => !figures[key]);
  if (missing) return (text.plain ?? text)[locale];

  return text[locale].replace(
    PLACEHOLDER,
    (_, key: GuideFigure) => figures[key]![locale],
  );
}
