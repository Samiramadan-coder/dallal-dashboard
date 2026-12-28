"use client";

import { useEffect, useState } from "react";

import type { ActionResult } from "@/lib/api/errors";

type State<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; detail: T };

// Loads one record when a drawer or panel opens, through a read action:
//   const { status, detail, retry } = useDetail(getStore, [store.id]);
// An answer that comes back after the arguments changed is dropped
export function useDetail<Args extends unknown[], T>(
  // A Server Action: stable between renders
  load: (...args: Args) => Promise<ActionResult<T>>,
  // Sent as JSON would send them: ids, or a plain object of them
  args: Args,
  {
    version = 0,
    enabled = true,
  }: {
    // Bumped by the parent after a change: loads again
    version?: number;
    enabled?: boolean;
  } = {},
) {
  const [state, setState] = useState<State<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  // By value, so a new array with the same arguments doesn't load again
  const key = JSON.stringify(args);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    load(...(JSON.parse(key) as Args)).then((result) => {
      if (cancelled) return;
      setState(
        result.ok
          ? { status: "ready", detail: result.data }
          : { status: "error", message: result.message },
      );
    });

    return () => {
      cancelled = true;
    };
  }, [load, key, version, attempt, enabled]);

  return {
    status: state.status,
    detail: state.status === "ready" ? state.detail : undefined,
    // Why it failed
    message: state.status === "error" ? state.message : undefined,
    // Loads again, keeping what's on screen meanwhile
    reload: () => setAttempt((n) => n + 1),
    // "Try again": back to the skeleton first
    retry: () => {
      setState({ status: "loading" });
      setAttempt((n) => n + 1);
    },
    // Puts a newer version on screen without loading
    setDetail: (detail: T) => setState({ status: "ready", detail }),
  };
}
