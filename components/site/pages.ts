import {
  GalleryHorizontal,
  LayoutList,
  Megaphone,
  Shapes,
  type LucideIcon,
} from "lucide-react";

export type SitePageLabel =
  | "homeBlocks"
  | "banners"
  | "featuredCategories"
  | "campaigns";

// The Site & marketing tabs. SEO joins once its save contract is fixed
// (DH-159, reopened)
export const SITE_PAGES: {
  href: string;
  label: SitePageLabel;
  icon: LucideIcon;
}[] = [
  { href: "/site", label: "homeBlocks", icon: LayoutList },
  { href: "/site/banners", label: "banners", icon: GalleryHorizontal },
  {
    href: "/site/featured-categories",
    label: "featuredCategories",
    icon: Shapes,
  },
  { href: "/site/campaigns", label: "campaigns", icon: Megaphone },
];
