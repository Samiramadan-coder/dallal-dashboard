"use client";

import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { parseAsString, useQueryState } from "nuqs";
import RolePanel from "./role-panel";
import CreateRole from "./create-role";
import { LockIcon, ShieldIcon, TriangleAlert } from "lucide-react";
import EmptyState from "@/components/reusable/empty-state";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import { useLocale, useTranslations } from "next-intl";
import type { Can, Permission, PermissionModule, Role } from "@/types/roles";

// Unsaved edits to one role's permissions
type Draft = { roleId: number; permissions: Permission[] };

function sameSet(a: readonly Permission[], b: readonly Permission[]) {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return b.every((item) => set.has(item));
}

export default function DataPreview({
  roles,
  matrix,
  can,
}: {
  roles: Role[];
  matrix: PermissionModule[];
  can: Can<"roles">;
}) {
  const locale = useLocale();
  const t = useTranslations("Roles.roles");

  // ?role=7 (or ?role=moderator, e.g. from the audit log): shareable and
  // kept on refresh. The first role when missing or no longer there
  const [roleParam, setRoleParam] = useQueryState("role", parseAsString);
  const selected =
    roles.find(
      (role) => String(role.id) === roleParam || role.name === roleParam,
    ) ?? roles[0];

  const [draft, setDraft] = useState<Draft | null>(null);
  // A role picked while there were unsaved edits, waiting on the confirm
  const [pendingId, setPendingId] = useState<number | null>(null);

  // Edits only count for the role they were made on (the URL can change
  // the selection under them, e.g. the back button)
  const edits =
    draft && selected && draft.roleId === selected.id
      ? draft.permissions
      : null;
  const dirty = edits !== null && !sameSet(edits, selected.permissions);

  // Closing the tab or reloading would lose the edits
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const select = (id: number) => {
    setDraft(null);
    void setRoleParam(String(id));
  };

  const pick = (id: number) => {
    if (id === selected?.id) return;
    if (dirty) setPendingId(id);
    else select(id);
  };

  if (!selected) {
    return (
      <EmptyState
        framed
        icon={ShieldIcon}
        title={t("empty")}
        action={
          can.create ? (
            <CreateRole matrix={matrix} onCreated={select} />
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">
            {t("list")}{" "}
            <span className="font-normal text-muted-foreground tabular-nums">
              ({roles.length})
            </span>
          </h2>
          {can.create && <CreateRole matrix={matrix} onCreated={select} />}
        </div>

        {/* A scrolling row on small screens, so the panel stays in view */}
        <nav
          aria-label={t("list")}
          className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0"
        >
          {roles.map((role) => {
            const isActive = role.id === selected.id;

            return (
              <button
                key={role.id}
                type="button"
                onClick={() => pick(role.id)}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "flex w-52 shrink-0 items-start justify-between gap-3 rounded-xl border bg-card px-4 py-3.5 text-start transition-colors outline-none focus-visible:ring-2 focus-visible:ring-secondary/30 lg:w-auto",
                  isActive
                    ? "border-secondary ring-1 ring-secondary"
                    : "border-border hover:border-secondary/40",
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-foreground">
                    {role.label[locale]}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                    {t("admins", { count: role.admins_count })}
                    {" · "}
                    {t("permissions", { count: role.permissions.length })}
                  </span>
                </span>

                <span className="mt-1 flex shrink-0 items-center gap-1.5">
                  {isActive && dirty && (
                    <span
                      title={t("unsaved")}
                      className="size-2 rounded-full bg-secondary"
                    >
                      <span className="sr-only">{t("unsaved")}</span>
                    </span>
                  )}
                  {role.is_system && role.name === "super_admin" && (
                    <LockIcon
                      aria-label={t("system")}
                      className="size-3.5 text-muted-foreground/70"
                    />
                  )}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <RolePanel
        role={selected}
        matrix={matrix}
        can={can}
        draft={edits}
        dirty={dirty}
        onDraftChange={(permissions) =>
          setDraft(permissions ? { roleId: selected.id, permissions } : null)
        }
        onDeleted={() => {
          setDraft(null);
          void setRoleParam(null);
        }}
      />

      <ConfirmDialog
        open={pendingId !== null}
        onOpenChange={(open) => !open && setPendingId(null)}
        icon={TriangleAlert}
        requireReason={false}
        title={t("leaveTitle")}
        description={t("leaveDescription", {
          role: selected.label[locale],
        })}
        confirmLabel={t("discard")}
        onConfirm={async () => {
          if (pendingId !== null) select(pendingId);
          setPendingId(null);
        }}
      />
    </div>
  );
}
