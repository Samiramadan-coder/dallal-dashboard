import "server-only";

// The API sends media as "/storage/…" paths on its own host
export function absoluteUrl(url: string): string;
export function absoluteUrl(url: string | null): string | null;
export function absoluteUrl(url: string | null) {
  if (!url || /^https?:\/\//.test(url)) return url;
  const base = process.env.NEXT_PUBLIC_API_URL ?? "";
  return `${base.replace(/\/+$/, "")}/${url.replace(/^\/+/, "")}`;
}
