"use client";

import { useEffect, useState } from "react";

import { getCategory } from "@/lib/actions/categories";
import type { CategoryDetail } from "@/types/categories";

export type CategoryState =
  // No id: the admin can't read the catalog, or the key isn't in it
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; category: CategoryDetail }
  | { status: "failed" };

// One request per category for as long as the page is open: drawers of
// listings in the same category share it. A failed load is dropped so the
// next drawer tries again
const requests = new Map<number, Promise<CategoryDetail | null>>();

function loadCategory(id: number) {
  let request = requests.get(id);
  if (!request) {
    request = getCategory(id)
      .then((result) => (result.ok ? result.data : null))
      .catch(() => null)
      .then((category) => {
        if (!category) requests.delete(id);
        return category;
      });
    requests.set(id, request);
  }
  return request;
}

// The category of the open listing, with its types and fields, to label
// the listing's attributes
export function useCategory(id: number | undefined): CategoryState {
  const [state, setState] = useState<CategoryState>(
    id === undefined ? { status: "idle" } : { status: "loading" },
  );

  useEffect(() => {
    if (id === undefined) return;
    let cancelled = false;

    loadCategory(id).then((category) => {
      if (cancelled) return;
      setState(category ? { status: "ready", category } : { status: "failed" });
    });

    return () => {
      cancelled = true;
    };
  }, [id]);

  return state;
}
