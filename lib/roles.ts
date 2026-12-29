import "server-only";

import { cache } from "react";
import { api, type QueryParams } from "@/lib/api/client";
import { ApiError, ForbiddenError } from "@/lib/api/errors";
import { getAllCountries, resolveAdminCountries } from "@/lib/admin";
import { pagesFor } from "@/constants/dashboard-layout";
import { humanizeRole } from "@/lib/utils";
import type { Country } from "@/types/countries";
import type { GuideRole } from "@/types/guide";
import type {
  Admin,
  AdminRow,
  AdminsResponse,
  RolesResponse,
} from "@/types/roles";
import type { Locale } from "@/types/shared";

// Roles with their permissions, plus the permission matrix. Cached per
// request, so both roles pages can call it
export const getRoles = cache(async () => {
  const response = await api.get<RolesResponse>("/api/v1/admin/roles", {
    next: { tags: ["roles"] },
  });
  return response.data;
});

// Role slug → its label in `locale`, for every role (custom ones too).
// Empty without roles.view, so pages that only name a role never fail on a
// permission: callers fall back to layout.header.roles, then humanizeRole
export const getRoleLabels = cache(
  async (locale: Locale): Promise<Record<string, string>> => {
    try {
      const { roles } = await getRoles();
      return Object.fromEntries(
        roles.map((role) => [role.name, role.label[locale]]),
      );
    } catch (error) {
      if (error instanceof ForbiddenError) return {};
      throw error;
    }
  },
);

// Every role with the pages its permissions open, for the page guides. null
// without roles.view: the other roles aren't this admin's to see
export async function getGuideRoles(): Promise<GuideRole[] | null> {
  try {
    const { roles } = await getRoles();
    return roles.map(({ name, label, permissions }) => ({
      name,
      label,
      pages: pagesFor(permissions),
    }));
  } catch (error) {
    if (error instanceof ForbiddenError) return null;
    throw error;
  }
}

function toAdminRow(
  admin: Admin,
  countries: Country[],
  labels: Record<string, string>,
): AdminRow {
  return {
    ...admin,
    resolvedCountries: resolveAdminCountries(admin, countries),
    roleLabels: admin.roles.map((name) => labels[name] ?? humanizeRole(name)),
  };
}

// One page of admins, with countries and role labels resolved. `query` is
// the table's filters, page and sort (see components/roles/admins/search-params)
export async function getAdmins(query: QueryParams, locale: Locale) {
  const [response, countries, labels] = await Promise.all([
    api.get<AdminsResponse>("/api/v1/admin/admins", {
      query,
      next: { tags: ["admins"] },
    }),
    getAllCountries(),
    getRoleLabels(locale),
  ]);

  const admins = response.data.data.map((admin) =>
    toAdminRow(admin, countries, labels),
  );

  return { admins, pagination: response.data.meta };
}

// One admin, for a link to /roles/admins?id= when they aren't on the page
// shown. null when the API can't find them (deleted since)
export async function getAdmin(
  id: number,
  locale: Locale,
): Promise<AdminRow | null> {
  try {
    const [response, countries, labels] = await Promise.all([
      api.get<{ data: Admin }>(`/api/v1/admin/admins/${id}`, {
        next: { tags: ["admins"] },
      }),
      getAllCountries(),
      getRoleLabels(locale),
    ]);
    return toAdminRow(response.data, countries, labels);
  } catch (error) {
    if (error instanceof ApiError && error.status !== 401) return null;
    throw error;
  }
}
