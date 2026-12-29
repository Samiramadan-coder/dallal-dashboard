"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";

// Re-renders the server components every `minutes` (the feed's refresh
// interval), so new prices and newly held ones show within one cycle.
// Skipped while the tab is hidden; catches up as soon as it's visible again
export default function AutoRefresh({ minutes }: { minutes: number }) {
  const router = useRouter();

  useEffect(() => {
    if (!(minutes > 0)) return;

    const interval = minutes * 60_000;
    let last = Date.now();

    const refresh = () => {
      last = Date.now();
      router.refresh();
    };

    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, interval);

    const onVisible = () => {
      if (!document.hidden && Date.now() - last >= interval) refresh();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [minutes, router]);

  return null;
}
