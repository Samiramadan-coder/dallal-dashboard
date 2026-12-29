import { getAllCountries } from "@/lib/admin";
import { requirePageAccess } from "@/lib/permissions";
import { getStaticPages } from "@/lib/pages";
import StaticPages from "@/components/cms/pages/static-pages";

export default async function Page() {
  const [{ can }, pages, countries] = await Promise.all([
    requirePageAccess("catalog"),
    getStaticPages(),
    getAllCountries(),
  ]);

  return <StaticPages pages={pages} countries={countries} canEdit={can.edit} />;
}
