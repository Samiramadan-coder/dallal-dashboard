"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import type {
  Permission,
  PermissionAction,
  PermissionModule,
} from "@/types/roles";

function checkState(names: Permission[], selected: Set<Permission>) {
  const on = names.filter((name) => selected.has(name)).length;
  if (on === 0) return false;
  return on === names.length ? true : "indeterminate";
}

// Sections as rows, actions as columns. Read-only without `onChange`.
// Editable, each section and each action column gets a toggle-all checkbox,
// and cells that differ from `baseline` (the saved permissions) are tinted
export default function PermissionMatrix({
  matrix,
  value,
  baseline,
  onChange,
  className,
}: {
  matrix: PermissionModule[];
  value: readonly Permission[];
  baseline?: readonly Permission[];
  onChange?: (value: Permission[]) => void;
  className?: string;
}) {
  const t = useTranslations("Roles.roles");
  const editable = onChange !== undefined;
  const selected = useMemo(() => new Set(value), [value]);
  const saved = useMemo(
    () => (baseline ? new Set(baseline) : null),
    [baseline],
  );

  // Every action any section supports, in the order the API first lists them
  const actions = useMemo(() => {
    const seen = new Map<PermissionAction, string>();
    for (const section of matrix) {
      for (const permission of section.permissions) {
        if (!seen.has(permission.action)) {
          seen.set(permission.action, permission.label);
        }
      }
    }
    return [...seen].map(([action, label]) => ({ action, label }));
  }, [matrix]);

  // Turns `names` on or off. Every dashboard page is gated by
  // "<section>.view", so other actions are useless without it: turning View
  // off clears the section, and turning anything else on turns View on
  const update = (names: Permission[], on: boolean) => {
    const next = new Set(selected);
    names.forEach((name) => (on ? next.add(name) : next.delete(name)));

    // Only the sections touched: others keep what was saved, even if it
    // breaks the rule
    for (const section of matrix) {
      const view = section.permissions.find((item) => item.action === "view");
      const touched = section.permissions.some((item) =>
        names.includes(item.name),
      );
      if (!view || !touched) continue;
      const rest = section.permissions.filter((item) => item !== view);

      if (!on && names.includes(view.name)) {
        rest.forEach((item) => next.delete(item.name));
      } else if (rest.some((item) => next.has(item.name))) {
        next.add(view.name);
      }
    }

    onChange?.([...next]);
  };

  const columnNames = (action: PermissionAction) =>
    matrix.flatMap((section) =>
      section.permissions
        .filter((item) => item.action === action)
        .map((item) => item.name),
    );

  const toggleClass =
    "cursor-pointer data-checked:border-secondary data-checked:bg-secondary data-[state=indeterminate]:border-secondary data-[state=indeterminate]:bg-secondary";

  const headClass =
    "h-9 text-[10px] font-semibold tracking-wider text-muted-foreground/70 uppercase";

  return (
    <Table className={cn("[&_td]:px-4 [&_td]:py-3 [&_th]:px-4", className)}>
      <TableHeader className="bg-muted/60">
        <TableRow className="border-y border-border/60 hover:bg-transparent">
          <TableHead className={headClass}>{t("section")}</TableHead>
          {actions.map(({ action, label }) => {
            const names = columnNames(action);

            return (
              <TableHead key={action} className={cn(headClass, "text-center")}>
                {editable ? (
                  <span className="inline-flex flex-col items-center gap-1.5 py-1.5">
                    {label}
                    <Checkbox
                      checked={checkState(names, selected)}
                      onCheckedChange={(checked) =>
                        update(names, checked === true)
                      }
                      aria-label={t("toggleColumn", { action: label })}
                      className={toggleClass}
                    />
                  </span>
                ) : (
                  label
                )}
              </TableHead>
            );
          })}
        </TableRow>
      </TableHeader>

      <TableBody className="[&_tr]:border-border/50">
        {matrix.map((section) => {
          const names = section.permissions.map((item) => item.name);
          const rowId = `permissions-${section.module}`;

          return (
            <TableRow key={section.module}>
              <TableCell className="text-[13px] font-semibold text-foreground">
                {editable ? (
                  <span className="flex items-center gap-2.5">
                    <Checkbox
                      id={rowId}
                      checked={checkState(names, selected)}
                      onCheckedChange={(checked) =>
                        update(names, checked === true)
                      }
                      aria-label={t("toggleRow", { section: section.label })}
                      className={toggleClass}
                    />
                    <label
                      htmlFor={rowId}
                      className="cursor-pointer select-none hover:text-secondary"
                    >
                      {section.label}
                    </label>
                  </span>
                ) : (
                  section.label
                )}
              </TableCell>

              {actions.map(({ action, label }) => {
                const permission = section.permissions.find(
                  (item) => item.action === action,
                );
                const changed =
                  permission &&
                  saved !== null &&
                  saved.has(permission.name) !== selected.has(permission.name);

                return (
                  <TableCell
                    key={action}
                    className={cn(
                      "text-center transition-colors",
                      changed && "bg-secondary/8",
                    )}
                  >
                    {permission ? (
                      <Checkbox
                        checked={selected.has(permission.name)}
                        disabled={!editable}
                        onCheckedChange={(checked) =>
                          update([permission.name], checked === true)
                        }
                        aria-label={`${section.label}: ${label}`}
                        className={cn(
                          "mx-auto data-checked:border-secondary data-checked:bg-secondary",
                          editable
                            ? "cursor-pointer"
                            : // Read-only: granted ones stay fully legible
                              "disabled:cursor-default disabled:data-checked:opacity-100",
                        )}
                      />
                    ) : (
                      <span
                        role="img"
                        aria-label={t("notAvailable")}
                        className="text-muted-foreground/40"
                      >
                        ·
                      </span>
                    )}
                  </TableCell>
                );
              })}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
