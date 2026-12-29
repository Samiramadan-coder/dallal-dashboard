"use client";

import { useState } from "react";

// A dialog's open state: the caller's when it passes `open`, else its own
export function useDialogOpen(
  controlled: boolean | undefined,
  onOpenChange: ((open: boolean) => void) | undefined,
) {
  const [own, setOwn] = useState(false);

  function setOpen(next: boolean) {
    setOwn(next);
    onOpenChange?.(next);
  }

  return [controlled ?? own, setOpen] as const;
}
