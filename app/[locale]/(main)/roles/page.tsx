import { getRoles } from "@/lib/roles";
import { requirePageAccess } from "@/lib/permissions";
import DataPreview from "@/components/roles/roles/data-preview";

export default async function Page() {
  // Also checked by the layout; here it gives the action flags.
  // The selected role is ?role= (read by DataPreview)
  const [{ can }, { roles, matrix }] = await Promise.all([
    requirePageAccess("roles"),
    getRoles(),
  ]);

  return <DataPreview roles={roles} matrix={matrix} can={can} />;
}
