"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import {
  deleteHelpArticle,
  reorderHelpArticles,
} from "@/lib/actions/help-articles";
import { cn } from "@/lib/utils";
import {
  HELP_TOPICS,
  type HelpArticle,
  type HelpTopic,
} from "@/types/help-articles";
import type { Locale } from "@/types/shared";
import DeleteBtn from "@/components/reusable/delete-btn";
import EditBtn from "@/components/reusable/edit-btn";
import SortableList from "@/components/reusable/sortable-list";
import StatusBadge from "@/components/reusable/status-badge";
import ArticleForm from "./article-form";

const bySort = (a: HelpArticle, b: HelpArticle) =>
  a.sort - b.sort || a.id - b.id;

// Help-centre articles, one topic at a time, in the order the app shows
// them. Rows are dragged to reorder and edited in place. `canEdit` is
// catalog.edit
export default function Articles({
  articles,
  canEdit,
}: {
  articles: HelpArticle[];
  canEdit: boolean;
}) {
  const t = useTranslations("Cms.faq");
  const tCommon = useTranslations("Common");
  const locale = useLocale() as Locale;
  const other: Locale = locale === "ar" ? "en" : "ar";

  const [topic, setTopic] = useState<HelpTopic>(
    () =>
      HELP_TOPICS.find((value) => articles.some((a) => a.topic === value)) ??
      HELP_TOPICS[0],
  );
  // The article open in its row's place, or "new" for the card at the end
  const [editing, setEditing] = useState<number | "new" | null>(null);

  const shown = articles.filter((a) => a.topic === topic).toSorted(bySort);
  const nextSort = Math.max(0, ...shown.map((a) => a.sort)) + 1;

  const reorder = async (ids: number[]) => {
    const sortOf = new Map(shown.map((a) => [a.id, a.sort]));
    const moved = ids
      .map((id, index) => ({ id, sort: index + 1 }))
      .filter(({ id, sort }) => sortOf.get(id) !== sort);
    if (moved.length === 0) return true;

    const result = await reorderHelpArticles(moved);
    if (!result.ok) {
      toast.error(result.message || tCommon("ReorderFailed"));
      return false;
    }
    toast.success(tCommon("ReorderedSuccessfully"));
    return true;
  };

  const remove = async (article: HelpArticle) => {
    const result = await deleteHelpArticle(article.id);
    if (!result.ok) {
      toast.error(result.message || tCommon("DeleteFailed"));
      return false;
    }
    toast.success(result.data.message || tCommon("DeletedSuccessfully"));
  };

  return (
    <div className="flex flex-col gap-4">
      <div
        role="tablist"
        aria-label={t("topicsLabel")}
        className="flex flex-wrap gap-1.5"
      >
        {HELP_TOPICS.map((value) => {
          const count = articles.filter((a) => a.topic === value).length;
          const active = value === topic;
          return (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setTopic(value);
                setEditing(null);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors",
                active
                  ? "bg-secondary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {t(`topics.${value}`)}
              <span
                className={cn(
                  "rounded px-1.5 text-[10px] tabular-nums",
                  active ? "bg-card/20" : "text-muted-foreground",
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {shown.length === 0 && editing !== "new" && (
        <p className="rounded-xl border border-border bg-card px-4 py-8 text-center text-[13px] text-muted-foreground">
          {t("empty")}
        </p>
      )}

      {shown.length > 0 && (
        <SortableList
          // One list per topic, so its order resets on switching
          key={topic}
          id={`help-articles-${topic}`}
          items={shown}
          onReorder={reorder}
          handleLabel={(article) =>
            t("dragHandle", { title: article.title[locale] })
          }
          handleClassName={cn("mt-0.5 size-5", !canEdit && "hidden")}
          renderItem={(article, handle, index) =>
            editing === article.id ? (
              <ArticleForm
                article={article}
                topic={topic}
                sort={nextSort}
                onDone={() => setEditing(null)}
              />
            ) : (
              <article className="flex items-start gap-3 rounded-xl border border-border bg-card px-4 py-3.5">
                {handle}
                <span className="mt-0.5 w-4 text-[11px] tabular-nums text-muted-foreground">
                  {index + 1}
                </span>

                <div className="min-w-0 flex-1">
                  <h3 className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                    {article.title[locale]}
                    {!article.is_published && <StatusBadge status="draft" />}
                  </h3>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                    {article.body[locale]}
                  </p>
                  {/* The other language's question, under the answer */}
                  <p
                    dir={other === "ar" ? "rtl" : "ltr"}
                    lang={other}
                    className="mt-1 text-end text-[11px] text-muted-foreground/80"
                  >
                    {article.title[other]}
                  </p>
                </div>

                {canEdit && (
                  <div className="flex items-center gap-0.5">
                    <EditBtn onClick={() => setEditing(article.id)} />
                    <DeleteBtn onDelete={() => remove(article)} />
                  </div>
                )}
              </article>
            )
          }
        />
      )}

      {canEdit &&
        (editing === "new" ? (
          <ArticleForm
            article={null}
            topic={topic}
            sort={nextSort}
            onDone={() => setEditing(null)}
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditing("new")}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-border py-3 text-[13px] font-medium text-muted-foreground transition-colors hover:border-secondary hover:text-secondary"
          >
            <Plus className="size-4" aria-hidden />
            {t("add")}
          </button>
        ))}
    </div>
  );
}
