import {
  GalleryHorizontal,
  LayoutList,
  Megaphone,
  Search,
  Shapes,
  type LucideIcon,
} from "lucide-react";

export type SitePageLabel =
  | "homeBlocks"
  | "banners"
  | "featuredCategories"
  | "campaigns"
  | "seo";

// The Site & marketing tabs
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
  { href: "/site/seo", label: "seo", icon: Search },
];
