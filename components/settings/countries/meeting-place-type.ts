"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";

import { isMeetingPlaceType } from "@/types/countries";

// A meeting place type's name: ours for the known types, else the API's
// label, else the raw key
export function useMeetingPlaceTypeLabel() {
  const t = useTranslations("Countries.MeetingPlaces.Types");
  return useCallback(
    (type: string, apiLabel?: string | null) =>
      isMeetingPlaceType(type) ? t(type) : apiLabel || type,
    [t],
  );
}
