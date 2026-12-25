"use client";

import Image from "next/image";

import { cn } from "@/lib/utils";
import { useSidebar } from "../ui/sidebar";
import { useTranslations } from "next-intl";
import { Separator } from "../ui/separator";

export default function SidebarLogo() {
  const { state } = useSidebar();
  const isSidebarOpen = state === "expanded";
  const t = useTranslations("layout");

  return (
    <>
      <div
        className={cn(
          "flex items-center gap-3 px-4 py-3",
          // The collapsed rail is only 3rem wide
          !isSidebarOpen && "justify-center px-2",
        )}
      >
        {/* The name sits beside it, so the image is decorative */}
        <Image
          src="/logo.png"
          alt=""
          width={155}
          height={158}
          priority
          className={cn("h-9 w-auto shrink-0", !isSidebarOpen && "h-8")}
        />
        <div className={cn("flex flex-col", { hidden: !isSidebarOpen })}>
          <p className="text-[11px] font-bold tracking-widest uppercase text-primary">
            {t("sidebar.brandName")}
          </p>
          <p className="text-[10px] text-sidebar-foreground/40">
            {t("sidebar.brandSubtitle")}
          </p>
        </div>
      </div>

      <Separator className="bg-sidebar-border" />
    </>
  );
}
