"use client";

import { useTransition } from "react";
import { LogOutIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { logout } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";
import type { CurrentAdmin } from "@/types/admin";
import { Spinner } from "../ui/spinner";
import { useSidebar } from "../ui/sidebar";
import { useRoleLabel } from "./use-role-label";

// "Mohammed Al-Rashid" → "MA"
function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

// The signed-in admin at the foot of the sidebar; the whole card signs out.
// Collapsed, only the sign-out icon shows
export default function SidebarAccount({ admin }: { admin: CurrentAdmin }) {
  const t = useTranslations("layout.sidebar");
  const { state, isMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const roleLabel = useRoleLabel(admin);
  const [pending, startSignOut] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startSignOut(() => logout())}
      aria-label={t("signOut")}
      title={t("signOut")}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl bg-sidebar-accent text-start text-sidebar-foreground transition-colors outline-none hover:bg-sidebar-foreground/10 focus-visible:ring-2 focus-visible:ring-sidebar-ring disabled:opacity-70",
        collapsed ? "justify-center p-2" : "px-3 py-2.5",
      )}
    >
      {!collapsed && (
        <>
          <span
            aria-hidden
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sidebar-primary text-xs font-bold text-sidebar-primary-foreground"
          >
            {initials(admin.name)}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-semibold">{admin.name}</span>
            {roleLabel && (
              <span className="truncate text-[11px] text-sidebar-foreground/50">
                {roleLabel}
              </span>
            )}
          </span>
        </>
      )}
      {pending ? (
        <Spinner className="size-4 shrink-0" />
      ) : (
        <LogOutIcon
          aria-hidden
          className="size-4 shrink-0 text-sidebar-foreground/60 rtl:-scale-x-100"
        />
      )}
    </button>
  );
}
