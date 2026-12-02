"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";

import type { AuditLogRow } from "@/types/audit-log";
import type { Locale } from "@/types/shared";

// The table's and the drawer's date formats; the drawer adds seconds
export const LOG_TIME = {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
} as const;

export const LOG_TIME_PRECISE = { ...LOG_TIME, second: "2-digit" } as const;

// Who did it: name over email, or "System" for an automatic change
export function AuditAdmin({ admin }: { admin: AuditLogRow["admin"] }) {
  const t = useTranslations("AuditLog.details");

  if (!admin) {
    return <span className="text-muted-foreground">{t("system")}</span>;
  }

  return (
    <span className="flex min-w-0 flex-col gap-0.5">
      <span className="truncate font-semibold text-foreground">
        {admin.name}
      </span>
      <span dir="ltr" className="truncate text-[11px] text-muted-foreground">
        {admin.email}
      </span>
    </span>
  );
}

// The entry's country: flag and code in the table, flag and name in the
// drawer. A role that can't list countries only has the id
export function AuditCountry({
  log,
  full = false,
}: {
  log: Pick<AuditLogRow, "country" | "country_id">;
  full?: boolean;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("AuditLog");

  if (log.country) {
    return (
      <span
        title={full ? undefined : log.country.name[locale]}
        className="flex items-center gap-1.5"
      >
        <Image
          src={log.country.flag}
          alt=""
          width={20}
          height={14}
          className="h-3.5 w-5 rounded-xs object-cover"
        />
        {full ? log.country.name[locale] : log.country.code}
      </span>
    );
  }

  if (log.country_id !== null) {
    return <span className="font-mono text-xs">#{log.country_id}</span>;
  }

  return (
    <span className="text-muted-foreground">
      {full ? t("details.allCountries") : t("allCountries")}
    </span>
  );
}
