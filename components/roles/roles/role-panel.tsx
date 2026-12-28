"use client";

import { toast } from "sonner";
import { useState } from "react";
import { LockIcon, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import PermissionMatrix from "./permission-matrix";
import { useLocale, useTranslations } from "next-intl";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import { deleteRole, updateRole } from "@/lib/actions/roles";
import type { Can, Permission, PermissionModule, Role } from "@/types/roles";
import { useResultToast } from "@/components/reusable/use-result-toast";

// The selected role and its permission table. Custom roles are edited in
// place; the edits (`draft`) live in the parent so it can warn before
// another role is picked, and stay local until "Save changes"
export default function RolePanel({
  role,
  matrix,
  can,
  draft,
  dirty,
  onDraftChange,
  onDeleted,
}: {
  role: Role;
  matrix: PermissionModule[];
  can: Can<"roles">;
  // null = no edits; the table shows what the server has
  draft: Permission[] | null;
  dirty: boolean;
  onDraftChange: (permissions: Permission[] | null) => void;
  onDeleted: () => void;
}) {
  const locale = useLocale();
  const t = useTranslations("Roles.roles");
  const tCommon = useTranslations("Common");
  const showResult = useResultToast();
  const [saving, setSaving] = useState(false);

  // Every role but super_admin (which always has every permission) can be
  // edited with roles.edit. System roles can't be deleted
  const locked = role.is_system && role.name === "super_admin";
  const editable = can.edit && !locked;

  const value = draft ?? role.permissions;
  const empty = value.length === 0;

  const save = async () => {
    if (!editable || !dirty || empty) return;
    setSaving(true);
    const result = await updateRole(role.id, { permissions: value });
    setSaving(false);

    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return;
    }

    onDraftChange(null);
    toast.success(result.data.message || t("saved"));
  };

  const remove = async (reason: string) => {
    const result = await deleteRole(role.id, reason);

    if (!showResult(result, t("deleted"))) return false;
    onDeleted();
  };

  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
      <header className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h2 className="text-base font-semibold text-foreground">
              {role.label[locale]}
            </h2>
            {/* The key the audit log and the API use */}
            <code dir="ltr" className="font-mono text-xs text-muted-foreground">
              {role.name}
            </code>
          </div>
          <p className="text-[13px] text-muted-foreground">
            {t("admins", { count: role.admins_count })}
            {" · "}
            {t("permissions", { count: value.length })}
          </p>
          {locked ? (
            <p className="flex items-center gap-1.5 pt-1 text-xs text-primary">
              <LockIcon aria-hidden className="size-3" />
              {t("systemNote")}
            </p>
          ) : (
            editable && (
              <p className="pt-1 text-xs text-muted-foreground">
                {role.is_system && `${t("builtInNote")} `}
                {t("viewHint")}
              </p>
            )
          )}
        </div>

        <div className="flex items-center gap-2">
          {dirty ? (
            <>
              <span
                role="status"
                className={
                  empty
                    ? "text-xs text-destructive"
                    : "text-xs text-muted-foreground"
                }
              >
                {empty ? t("minOne") : t("unsaved")}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 text-xs"
                disabled={saving}
                onClick={() => onDraftChange(null)}
              >
                {t("discard")}
              </Button>
              <Button
                type="button"
                size="sm"
                className="h-8 min-w-28 bg-secondary text-xs text-primary-foreground hover:bg-secondary/90"
                disabled={saving || empty}
                onClick={save}
              >
                {saving ? <Spinner /> : t("save")}
              </Button>
            </>
          ) : (
            can.delete &&
            !role.is_system && (
              <ConfirmDialog
                tone="destructive"
                icon={Trash2}
                title={t("deleteTitle", { role: role.label[locale] })}
                description={t("deleteDescription", {
                  count: role.admins_count,
                })}
                confirmLabel={tCommon("Delete")}
                onConfirm={remove}
                trigger={
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs text-destructive/80 hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 />
                    {tCommon("Delete")}
                  </Button>
                }
              />
            )
          )}
        </div>
      </header>

      <PermissionMatrix
        matrix={matrix}
        value={value}
        baseline={role.permissions}
        // Read-only without roles.edit: no onChange, checkboxes disabled
        onChange={editable && !saving ? onDraftChange : undefined}
      />
    </section>
  );
}
