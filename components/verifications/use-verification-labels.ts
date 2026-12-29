"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";

import { humanize } from "@/lib/utils";
import { dynamicMessages } from "@/lib/dynamic-messages";

// Labels for the API's slugs (ID types, check flags, purposes, account
// levels). They come from data, so a new slug falls back to the slug
// humanized instead of breaking the page
export function useVerificationLabels() {
  const t = dynamicMessages(useTranslations("Verifications.values"));

  const label = useCallback(
    (group: "idType" | "flag" | "purpose" | "accountLevel", value: string) => {
      const key = `${group}.${value}`;
      return t.has(key) ? t(key) : humanize(value);
    },
    [t],
  );

  return { label };
}
