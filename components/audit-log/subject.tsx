"use client";

import { Link } from "@/i18n/navigation";
import type { AuditLogRow } from "@/types/audit-log";
import type { Permission } from "@/types/roles";
import { useAuditLabels } from "./use-audit-labels";

// The page that shows a log's subject, if there is one and the admin may
// open it. Subjects without a page yet (listing, user, store, …) get none
export function subjectHref(
  log: Pick<AuditLogRow, "subject_type" | "subject_id">,
  permissions: readonly Permission[],
): string | null {
  const can = (...required: Permission[]) =>
    required.every((permission) => permissions.includes(permission));
  const id = log.subject_id;

  switch (log.subject_type) {
    case "admin":
      // /roles/admins sits under the roles layout, which needs roles.view
      return id !== null && can("roles.view", "admins.view")
        ? `/roles/admins?id=${id}`
        : null;
    case "role":
      return id !== null && can("roles.view") ? `/roles?role=${id}` : null;
    case "metal_price":
    case "metal_price_override":
      return can("metal_prices.view") ? "/metal-prices" : null;
    case "country":
      // The countries list is the settings landing page
      return can("settings.view", "countries.view") ? "/settings" : null;
    default:
      return null;
  }
}

// "Role #7", linked to the role when the admin can open it
export default function AuditSubject({
  log,
  permissions,
}: {
  log: AuditLogRow;
  permissions: readonly Permission[];
}) {
  const { logSubjectLabel } = useAuditLabels();
  const text = `${logSubjectLabel(log)}${log.subject_id !== null ? ` #${log.subject_id}` : ""}`;
  const href = subjectHref(log, permissions);

  if (!href) {
    return <span className="font-mono text-xs text-secondary">{text}</span>;
  }

  return (
    <Link
      href={href}
      // Inside a clickable row: follow the link, don't open the drawer
      onClick={(event) => event.stopPropagation()}
      className="self-start font-mono text-xs text-secondary underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none"
    >
      {text}
    </Link>
  );
}
