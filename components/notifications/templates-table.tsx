"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { BellIcon, PencilIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import type { NotificationTemplate } from "@/types/notifications";
import type { Locale } from "@/types/shared";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import EmptyState from "@/components/reusable/empty-state";
import { NotificationsTabs } from "./filters";
import TemplateDialog from "./template-dialog";

export default function TemplatesTable({
  templates,
  toolbar,
  canEdit,
}: {
  templates: NotificationTemplate[];
  toolbar: ReactNode;
  // notifications.edit
  canEdit: boolean;
}) {
  const t = useTranslations("Notifications");
  const locale = useLocale() as Locale;
  const [editing, setEditing] = useState<NotificationTemplate>();

  const columns = useMemo<ColumnDef<NotificationTemplate>[]>(
    () => [
      {
        id: "message",
        header: t("table.message"),
        enableHiding: false,
        meta: { className: "min-w-52 max-w-72" },
        cell: ({ row }) => (
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate font-semibold text-foreground">
              {row.original.title[locale]}
            </span>
            <span className="text-[11px] text-muted-foreground" dir="ltr">
              {row.original.type}
            </span>
          </span>
        ),
      },
      {
        id: "body",
        header: t("table.body"),
        meta: { className: "max-w-96" },
        cell: ({ row }) => (
          <span className="block truncate text-muted-foreground">
            {row.original.body?.[locale] ?? "—"}
          </span>
        ),
      },
      {
        id: "category",
        header: t("table.category"),
        cell: ({ row }) => row.original.category_label,
      },
      {
        id: "emailed",
        header: t("table.emailed"),
        cell: ({ row }) =>
          row.original.emailed ? t("templates.emailed") : "—",
      },
      {
        id: "changed",
        header: t("table.changed"),
        cell: ({ row }) =>
          row.original.is_changed ? (
            <span className="font-medium text-secondary">
              {t("templates.changed")}
            </span>
          ) : (
            <span className="text-muted-foreground">
              {t("templates.original")}
            </span>
          ),
      },
    ],
    [t, locale],
  );

  const rowActions: DataTableRowAction<NotificationTemplate>[] = [
    {
      label: canEdit ? t("templates.edit") : t("templates.view"),
      icon: PencilIcon,
      onSelect: setEditing,
    },
  ];

  return (
    <>
      <DataTable
        data={templates}
        columns={columns}
        getRowId={(row) => row.type}
        tabs={<NotificationsTabs />}
        toolbar={toolbar}
        rowActions={rowActions}
        onRowClick={setEditing}
        emptyState={<EmptyState icon={BellIcon} title={t("templates.empty")} />}
      />

      {editing && (
        <TemplateDialog
          key={editing.type}
          template={editing}
          canEdit={canEdit}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  );
}
