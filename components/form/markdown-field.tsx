"use client";

import { Fragment, useRef, useState } from "react";
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

// **bold**, *italic* and [text](https://…) inside a line; the rest is text
const INLINE = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)\s]+\))/g;

function Inline({ text }: { text: string }) {
  return text.split(INLINE).map((part, index) => {
    if (/^\*\*[^*]+\*\*$/.test(part)) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (/^\*[^*]+\*$/.test(part)) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (link) {
      // Only web links become anchors, so no javascript: URL can run
      return /^https?:\/\//.test(link[2]) ? (
        <a
          key={index}
          href={link[2]}
          target="_blank"
          rel="noreferrer"
          className="text-secondary underline"
        >
          {link[1]}
        </a>
      ) : (
        <Fragment key={index}>{link[1]}</Fragment>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

type Block =
  | { type: "heading"; level: number; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "paragraph"; text: string };

// The part of Markdown the pages use: headings, lists, paragraphs, bold,
// italic and links. Rendered as React elements, never as HTML, so nothing
// typed in the field can inject markup
function parse(source: string): Block[] {
  const blocks: Block[] = [];
  let open = false;

  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) {
      open = false;
      continue;
    }

    const heading = /^(#{1,4})\s+(.*)$/.exec(line);
    const item = /^(?:[-*]|(\d+)[.)])\s+(.*)$/.exec(line);
    const last = blocks.at(-1);

    if (heading) {
      blocks.push({
        type: "heading",
        level: heading[1].length,
        text: heading[2],
      });
      open = false;
    } else if (item) {
      const ordered = item[1] !== undefined;
      if (last?.type === "list" && last.ordered === ordered) {
        last.items.push(item[2]);
      } else {
        blocks.push({ type: "list", ordered, items: [item[2]] });
      }
      open = false;
    } else if (open && last?.type === "paragraph") {
      last.text += ` ${line}`;
    } else {
      blocks.push({ type: "paragraph", text: line });
      open = true;
    }
  }

  return blocks;
}

export function MarkdownPreview({
  source,
  dir,
  className,
}: {
  source: string;
  dir?: "ltr" | "rtl";
  className?: string;
}) {
  return (
    <div
      dir={dir}
      className={cn(
        "flex flex-col gap-3 text-[13px] leading-relaxed text-foreground",
        className,
      )}
    >
      {parse(source).map((block, index) => {
        if (block.type === "heading") {
          return (
            <p
              key={index}
              className={cn(
                "font-bold",
                block.level <= 2 ? "mt-1 text-lg" : "mt-1 text-[15px]",
              )}
            >
              <Inline text={block.text} />
            </p>
          );
        }
        if (block.type === "list") {
          const ListTag = block.ordered ? "ol" : "ul";
          return (
            <ListTag
              key={index}
              className={cn(
                "ms-5 flex flex-col gap-1.5",
                block.ordered ? "list-decimal" : "list-disc",
              )}
            >
              {block.items.map((text, i) => (
                <li key={i}>
                  <Inline text={text} />
                </li>
              ))}
            </ListTag>
          );
        }
        return (
          <p key={index}>
            <Inline text={block.text} />
          </p>
        );
      })}
    </div>
  );
}

type Tool = {
  key: "h2" | "h3" | "bold" | "italic" | "list" | "link";
  icon: LucideIcon;
  // Text put before and after the selection, or at the start of its line
  before: string;
  after?: string;
  line?: boolean;
};

const TOOLS: Tool[] = [
  { key: "h2", icon: Heading2, before: "## ", line: true },
  { key: "h3", icon: Heading3, before: "### ", line: true },
  { key: "bold", icon: Bold, before: "**", after: "**" },
  { key: "italic", icon: Italic, before: "*", after: "*" },
  { key: "list", icon: List, before: "- ", line: true },
  { key: "link", icon: Link2, before: "[", after: "](https://)" },
];

// A Markdown box with a formatting toolbar and Edit / Preview. The API
// stores Markdown, so the apps get exactly what is typed here
export function MarkdownEditor({
  id,
  value,
  onChange,
  dir,
  invalid,
  describedBy,
  readOnly,
  rows = 16,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  dir: "ltr" | "rtl";
  invalid?: boolean;
  describedBy?: string;
  readOnly?: boolean;
  rows?: number;
}) {
  const t = useTranslations("Common.markdown");
  const tCommon = useTranslations("Common");
  const area = useRef<HTMLTextAreaElement>(null);
  const [mode, setMode] = useState<"edit" | "preview">(
    readOnly ? "preview" : "edit",
  );

  const apply = (tool: Tool) => {
    const field = area.current;
    if (!field) return;
    const { selectionStart: start, selectionEnd: end } = field;
    let next: string;
    let caret: [number, number];

    if (tool.line) {
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      next = value.slice(0, lineStart) + tool.before + value.slice(lineStart);
      caret = [start + tool.before.length, end + tool.before.length];
    } else {
      const selected = value.slice(start, end) || t(`sample.${tool.key}`);
      next =
        value.slice(0, start) +
        tool.before +
        selected +
        (tool.after ?? "") +
        value.slice(end);
      caret = [
        start + tool.before.length,
        start + tool.before.length + selected.length,
      ];
    }

    onChange(next);
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(...caret);
    });
  };

  const modes = [
    { value: "edit", label: tCommon("Edit") },
    { value: "preview", label: tCommon("Preview") },
  ] as const;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border bg-card",
        invalid ? "border-destructive" : "border-border",
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-2.5 py-1.5">
        <div className="flex items-center gap-0.5" role="toolbar">
          {TOOLS.map((tool) => (
            <button
              key={tool.key}
              type="button"
              title={t(tool.key)}
              aria-label={t(tool.key)}
              disabled={mode === "preview" || readOnly}
              onClick={() => apply(tool)}
              className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-card hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
            >
              <tool.icon className="size-4" aria-hidden />
            </button>
          ))}
        </div>

        <div
          role="group"
          className="flex overflow-hidden rounded-md border border-border"
        >
          {modes.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={mode === item.value}
              onClick={() => setMode(item.value)}
              className={cn(
                "px-2.5 py-1 text-xs font-semibold transition-colors",
                mode === item.value
                  ? "bg-secondary text-primary-foreground"
                  : "bg-card text-foreground hover:bg-muted",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {mode === "edit" ? (
        <textarea
          ref={area}
          id={id}
          dir={dir}
          rows={rows}
          value={value}
          readOnly={readOnly}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
          className="block w-full resize-y bg-card px-3.5 py-3 font-mono text-[13px] leading-relaxed text-foreground outline-none"
        />
      ) : (
        <div className="max-h-[32rem] min-h-48 overflow-y-auto px-4 py-4">
          {value.trim() ? (
            <MarkdownPreview source={value} dir={dir} />
          ) : (
            <p className="text-xs text-muted-foreground">
              {t("nothingToPreview")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
