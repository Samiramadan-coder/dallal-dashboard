"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";

import { dynamicMessages } from "@/lib/dynamic-messages";

// "document_unreadable" → "Document unreadable", for a value we have no
// label for yet
function humanize(value: string): string {
  const words = value.replace(/[_-]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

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
