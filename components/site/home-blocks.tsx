"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Check, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { saveHomeBlocks } from "@/lib/actions/site";
import type { HomeBlock, HomeBlocks } from "@/types/site";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import SortableList from "@/components/reusable/sortable-list";

// SortableList keys rows by number; a block's place in the saved list is
// stable for the life of the editor
type Row = HomeBlock & { id: number };

const toRows = (blocks: HomeBlock[]): Row[] =>
  blocks.map((block, index) => ({ ...block, id: index }));

// The home page of one country: drag to reorder, switch a block off to hide
// it. Nothing is sent until Save, which sends every block in the new order
export default function HomeBlocksEditor({
  data,
  canEdit,
}: {
  data: HomeBlocks;
  // marketing.edit
  canEdit: boolean;
}) {
  const t = useTranslations("Site.homeBlocks");
  const tCommon = useTranslations("Common");

  const [saved, setSaved] = useState(() => toRows(data.blocks));
  const [rows, setRows] = useState(saved);
  const [saving, setSaving] = useState(false);
  // A fresh server answer (after Save, or another admin's change) replaces
  // the list
  const [previous, setPrevious] = useState(data);
  if (data !== previous) {
    setPrevious(data);
    const next = toRows(data.blocks);
    setSaved(next);
    setRows(next);
  }

  const signature = (list: Row[]) =>
    list.map((row) => `${row.key}:${row.enabled}`).join(",");
  const dirty = signature(rows) !== signature(saved);
  const shownCount = rows.filter((row) => row.enabled).length;

  const reorder = async (ids: number[]) => {
    const byId = new Map(rows.map((row) => [row.id, row]));
    setRows(ids.flatMap((id) => byId.get(id) ?? []));
    return true;
  };

  const toggle = (id: number, enabled: boolean) =>
    setRows((list) =>
      list.map((row) => (row.id === id ? { ...row, enabled } : row)),
    );

  const save = async () => {
    setSaving(true);
    const result = await saveHomeBlocks(
      data.country,
      rows.map(({ key, enabled }) => ({ key, enabled })),
    );
    setSaving(false);

    if (!result.ok) {
      toast.error(result.message || tCommon("UpdateFailed"));
      return;
    }
    toast.success(result.data.message || tCommon("UpdatedSuccessfully"));
    setSaved(rows);
  };

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-foreground">
            {t("title")}
          </h2>
          <p className="text-xs text-muted-foreground">
            {data.source === "default" ? t("usingDefault") : t("custom")} ·{" "}
            {t("shown", { count: shownCount, total: rows.length })}
          </p>
        </div>

        {canEdit && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!dirty || saving}
              onClick={() => setRows(saved)}
            >
              <RotateCcw />
              {t("discard")}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!dirty || saving}
              onClick={() => void save()}
              className="bg-secondary text-primary-foreground hover:bg-secondary/90"
            >
              {saving ? <Spinner /> : <Check />}
              {tCommon("Save")}
            </Button>
          </div>
        )}
      </header>

      <SortableList
        id={`home-blocks-${data.country}`}
        items={rows}
        onReorder={reorder}
        handleLabel={(row) => t("dragHandle", { name: row.label })}
        handleClassName={cn("size-6", !canEdit && "hidden")}
        renderItem={(row, handle, index) => (
          <div
            className={cn(
              "flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 transition-colors",
              row.enabled ? "bg-card" : "bg-muted/60",
            )}
          >
            {handle}
            <span className="w-4 text-[11px] tabular-nums text-muted-foreground">
              {index + 1}
            </span>
            <span
              className={cn(
                "min-w-0 flex-1 truncate text-[13px] font-medium",
                row.enabled ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {row.label}
            </span>
            <Switch
              checked={row.enabled}
              disabled={!canEdit || saving}
              onCheckedChange={(checked) => toggle(row.id, checked)}
              aria-label={t("toggle", { name: row.label })}
            />
          </div>
        )}
      />

      {dirty && (
        <p role="status" className="text-xs font-medium text-primary">
          {t("unsaved")}
        </p>
      )}
    </section>
  );
}
