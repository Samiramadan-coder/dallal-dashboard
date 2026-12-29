"use client";

import { useTransition } from "react";
import { useQueryStates, type UseQueryStatesKeysMap } from "nuqs";

// A page's URL state: the values, a setter, and whether the server is still
// rendering the last change. shallow: false re-runs the server page; the
// transition keeps the old rows up until the new ones arrive
export function useUrlParams<T extends UseQueryStatesKeysMap>(parsers: T) {
  const [pending, startTransition] = useTransition();
  const [params, setParams] = useQueryStates(parsers, {
    shallow: false,
    startTransition,
  });
  return [params, setParams, pending] as const;
}
