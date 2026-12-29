import { requirePageAccess } from "@/lib/permissions";
import { getHelpArticles } from "@/lib/help-articles";
import Articles from "@/components/cms/faq/articles";

export default async function Page() {
  const [{ can }, articles] = await Promise.all([
    requirePageAccess("catalog"),
    getHelpArticles(),
  ]);

  return <Articles articles={articles} canEdit={can.edit} />;
}
