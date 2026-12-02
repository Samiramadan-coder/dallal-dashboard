"use client";

import { useTransition } from "react";
import { useQueryStates } from "nuqs";

import { auditLogFilters, auditLogSearchParams } from "./search-params";

// The audit log's filters as the client sees them: the validated view (the
// same one the server queried with), a setter, and whether the server is
// still rendering the last change. shallow: false re-runs the server page;
// the transition keeps the old rows up until the new ones arrive
export function useAuditLogFilters() {
  const [pending, startTransition] = useTransition();
  const [params, setParams] = useQueryStates(auditLogSearchParams, {
    shallow: false,
    startTransition,
  });

  return [auditLogFilters(params), setParams, pending] as const;
}
