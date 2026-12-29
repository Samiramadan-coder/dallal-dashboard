"use client";

import { useCallback, useState } from "react";
import { List, RotateCw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { Locale } from "@/types/shared";
import type { Category, CategoryType } from "@/types/categories";
import { deleteCategoryType, getCategory } from "@/lib/actions/categories";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import DeleteAction from "@/components/cms/categories/list/editor/delete-action";
import ListCard from "../list-card";
import CreateType from "./create-type";
import EditType from "./edit-type";

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; types: CategoryType[] };

// The item types sellers pick from in one category (Rings, Necklaces, …).
// Loaded from the category the first time the card opens; each can be
// renamed, turned off or deleted, and new ones are added from a dialog
export default function CategoryTypes({
  category,
  can,
}: {
  category: Category;
  can: { create: boolean; edit: boolean; delete: boolean };
}) {
  const t = useTranslations("Cms.lists.types");
  const tCommon = useTranslations("Common");
  const locale = useLocale() as Locale;
  const [state, setState] = useState<State>({ status: "idle" });

  const load = useCallback(async () => {
    const result = await getCategory(category.id);
    if (result.ok) {
      const types = [...result.data.types].sort((a, b) => a.sort - b.sort);
      setState({ status: "ready", types });
    }
    return result.ok;
  }, [category.id]);

  const firstLoad = async () => {
    setState({ status: "loading" });
    if (!(await load())) setState({ status: "error" });
  };

  // After a change: a failed reload keeps what's shown
  const reload = load;

  // The list's count until the types are loaded, then theirs, so it follows
  // adds and deletes
  const count =
    state.status === "ready" ? state.types.length : category.types_count;

  return (
    <ListCard
      icon={<List />}
      title={category.name[locale]}
      description={t("description", { count })}
      count={count}
      onOpenChange={(open) => open && state.status === "idle" && firstLoad()}
      action={
        can.create && <CreateType categoryId={category.id} reload={reload} />
      }
    >
      {state.status === "error" ? (
        <div role="alert" className="flex items-center gap-3">
          <p className="text-xs text-destructive">{t("loadFailed")}</p>
          <Button variant="outline" size="sm" onClick={firstLoad}>
            <RotateCw />
            {tCommon("TryAgain")}
          </Button>
        </div>
      ) : state.status !== "ready" ? (
        <div aria-busy className="flex flex-col gap-2">
          {Array.from({ length: Math.min(category.types_count, 4) || 1 }).map(
            (_, index) => (
              <Skeleton key={index} className="h-11 w-full rounded-lg" />
            ),
          )}
        </div>
      ) : state.types.length === 0 ? (
        <p className="rounded-lg border border-dashed px-4 py-5 text-center text-xs text-muted-foreground">
          {t("empty")}
        </p>
      ) : (
        <ol className="flex flex-col gap-2">
          {state.types.map((type, index) => (
            <li
              key={type.id}
              className={cn(
                "flex items-center gap-3 rounded-lg border py-1.5 ps-3 pe-1.5",
                !type.is_active && "border-dashed",
              )}
            >
              <span className="w-5 shrink-0 text-xs text-muted-foreground tabular-nums">
                {index + 1}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span
                  className={cn(
                    "truncate text-sm font-medium",
                    type.is_active
                      ? "text-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {type.name[locale]}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  <code dir="ltr">{type.key}</code>
                  {!type.is_active && <> · {t("inactive")}</>}
                </span>
              </span>
              {can.edit && <EditType type={type} reload={reload} />}
              {can.delete && (
                <DeleteAction
                  remove={(reason) => deleteCategoryType(type.id, reason)}
                  reload={reload}
                />
              )}
            </li>
          ))}
        </ol>
      )}
    </ListCard>
  );
}
