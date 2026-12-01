import type { SearchParams } from "nuqs/server";

import { getRoles } from "@/lib/roles";
import { requirePageAccess } from "@/lib/permissions";
import DataPreview from "@/components/roles/roles/data-preview";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // Also checked by the layout; here it gives the action flags
  const [{ can }, { roles, matrix }, { role }] = await Promise.all([
    requirePageAccess("roles"),
    getRoles(),
    searchParams,
  ]);

  // ?role=7 (or ?role=moderator), e.g. from the audit log, opens that role
  const wanted = typeof role === "string" ? role : undefined;
  const initial = roles.find(
    (item) => String(item.id) === wanted || item.name === wanted,
  );

  return (
    <DataPreview
      roles={roles}
      matrix={matrix}
      can={can}
      initialRoleId={initial?.id}
    />
  );
}
