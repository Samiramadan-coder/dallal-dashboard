// The categories page's sections, kept in the URL as ?section=…
export const SECTIONS = [
  "categoriesAndFields",
  "marketRules",
  "bannedKeywords",
  "luxuryWatchBrands",
] as const;

export type Section = (typeof SECTIONS)[number];

// The section a search param names, or the first one
export function toSection(value: string | string[] | undefined): Section {
  const section = Array.isArray(value) ? value[0] : value;
  return SECTIONS.find((s) => s === section) ?? SECTIONS[0];
}
