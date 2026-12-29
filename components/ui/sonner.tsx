"use client";

import {
  CheckIcon,
  InfoIcon,
  Loader2Icon,
  TriangleAlertIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

import { cn } from "@/lib/utils";

// The toast's kind shows in this disc alone; the card stays neutral
function Disc({
  icon: Icon,
  className,
}: {
  icon: LucideIcon;
  className: string;
}) {
  return (
    <span
      className={cn(
        "flex size-8 items-center justify-center rounded-full [&_svg]:size-4",
        className,
      )}
    >
      <Icon strokeWidth={2.5} />
    </span>
  );
}

const ICONS: ToasterProps["icons"] = {
  success: <Disc icon={CheckIcon} className="bg-secondary/10 text-secondary" />,
  error: <Disc icon={XIcon} className="bg-destructive/10 text-destructive" />,
  warning: (
    <Disc icon={TriangleAlertIcon} className="bg-primary/15 text-primary" />
  ),
  info: <Disc icon={InfoIcon} className="bg-muted text-muted-foreground" />,
  loading: (
    <Disc
      icon={Loader2Icon}
      className="bg-muted text-muted-foreground [&_svg]:animate-spin"
    />
  ),
};

const Toaster = (props: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      // At the bottom it would cover the drawers' buttons
      position="top-center"
      gap={10}
      icons={ICONS}
      // Sonner sets its own font
      style={{ fontFamily: "inherit" }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: cn(
            "flex w-full items-center gap-3 rounded-2xl border border-border/70 bg-popover p-3 pe-4 text-popover-foreground shadow-lg shadow-foreground/10",
            // Stacked behind the newest one, only their edges show
            "[&[data-expanded=false][data-front=false]>*]:opacity-0",
          ),
          icon: "shrink-0",
          content: "flex min-w-0 flex-1 flex-col gap-0.5",
          title: "text-sm leading-snug font-medium",
          description: "text-xs leading-relaxed text-muted-foreground",
          actionButton:
            "shrink-0 rounded-lg bg-secondary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-secondary/90",
          cancelButton:
            "shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
