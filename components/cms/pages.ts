import {
  CircleHelp,
  FileText,
  LayoutGrid,
  List,
  type LucideIcon,
} from "lucide-react";

export type CmsPageLabel =
  | "staticPages"
  | "categories"
  | "listsManagement"
  | "faq";

// The CMS tabs. Kept out of the client switcher so server pages can read
// it too, and a placeholder's name and icon always match its tab
export const CMS_PAGES: {
  href: string;
  label: CmsPageLabel;
  icon: LucideIcon;
}[] = [
  { href: "/cms", label: "staticPages", icon: FileText },
  { href: "/cms/categories", label: "categories", icon: LayoutGrid },
  { href: "/cms/lists-management", label: "listsManagement", icon: List },
  { href: "/cms/faq", label: "faq", icon: CircleHelp },
];

export const cmsPage = (label: CmsPageLabel) =>
  CMS_PAGES.find((page) => page.label === label)!;
