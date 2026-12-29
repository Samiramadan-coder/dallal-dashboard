"use client";

import { useCallback } from "react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

import type { ActionResult } from "@/lib/api/errors";

type Success<T> = Extract<ActionResult<T>, { ok: true }>;

// Says how a Server Action went, in a toast: the API's message, or ours
// when it sends none. True when it worked:
//   if (!showResult(result, t("success"))) return false;
export function useResultToast() {
  const t = useTranslations("Common");

  return useCallback(
    function showResult<T extends { message?: string }>(
      result: ActionResult<T>,
      success: string,
    ): result is Success<T> {
      if (!result.ok) {
        toast.error(result.message || t("ErrorOccurred"));
        return false;
      }
      toast.success(result.data.message || success);
      return true;
    },
    [t],
  );
}
