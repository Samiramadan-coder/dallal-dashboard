import { getTranslations } from "next-intl/server";
import { cmsPage } from "@/components/cms/pages";
import PagePlaceholder from "@/components/reusable/page-placeholder";

// No endpoint for static pages yet
export default async function Page() {
  const t = await getTranslations("Cms.switcher");
  const { label, icon } = cmsPage("staticPages");

  return <PagePlaceholder inline title={t(label)} icon={icon} />;
}
