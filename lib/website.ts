import type { Locale } from "@/types/shared";

// The public website (the dallal app), e.g. https://dallalhoolee.com.
// Inlined at build time, so it works in client components too
export function websiteBaseUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_WEBSITE_URL;
  return url ? url.replace(/\/+$/, "") : null;
}

// The website's view-as page for a read-only token from
// POST /admin/users/{id}/view-as. The token rides in the fragment, which
// the browser never sends to a server or puts in a Referer; the page reads
// it and swaps it into its session cookie. Arabic is the website's default
// locale and has no prefix; the website adds the country itself
export function viewAsUrl(token: string, locale: Locale): string | null {
  const base = websiteBaseUrl();
  if (!base) return null;
  const prefix = locale === "ar" ? "" : `/${locale}`;
  return `${base}${prefix}/view-as#token=${encodeURIComponent(token)}`;
}
