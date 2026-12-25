"use client";

import { useTranslations } from "next-intl";

import { dynamicMessages } from "@/lib/dynamic-messages";
import { humanizeRole } from "@/lib/utils";
import type { CurrentAdmin } from "@/types/admin";

// The admin's first role: the API's label (custom roles too), else our own,
// else the slug humanized. Null without a role
export function useRoleLabel(admin: CurrentAdmin): string | null {
  const tRoles = dynamicMessages(useTranslations("layout.header.roles"));
  const role = admin.roles[0];
  if (!role) return null;
  return (
    admin.role_labels?.[role] ??
    (tRoles.has(role) ? tRoles(role) : humanizeRole(role))
  );
}
