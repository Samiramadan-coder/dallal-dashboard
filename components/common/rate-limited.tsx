"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";

// "Too many requests" screen: counts down, then sends the admin back to the
// page they were on
export default function RateLimited({
  seconds,
  returnTo,
}: {
  seconds: number;
  returnTo: string;
}) {
  const t = useTranslations("RateLimit");
  const router = useRouter();
  const [remaining, setRemaining] = useState(seconds);

  useEffect(() => {
    const timer = setInterval(
      () => setRemaining((value) => Math.max(value - 1, 0)),
      1000,
    );
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (remaining === 0) router.replace(returnTo);
  }, [remaining, returnTo, router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-bold text-secondary">{t("Title")}</h1>
      <p className="text-muted-foreground" role="status">
        {t("Description", { seconds: remaining })}
      </p>
      <Button
        className="mt-2"
        disabled={remaining > 0}
        onClick={() => router.replace(returnTo)}
      >
        {t("Retry")}
      </Button>
    </main>
  );
}
