"use client";

import { useRef } from "react";

// For menu items that open a dialog. A closing menu hands focus back to its
// button, which would take it from the dialog's first field; so the choice
// waits until the menu has closed:
//   const menu = useMenuAction();
//   <DropdownMenuContent onCloseAutoFocus={menu.onCloseAutoFocus}>
//     <DropdownMenuItem onSelect={() => menu.choose(openDialog)} />
export function useMenuAction() {
  const chosen = useRef<(() => void) | null>(null);

  return {
    choose: (action: () => void) => {
      chosen.current = action;
    },
    onCloseAutoFocus: () => {
      const action = chosen.current;
      chosen.current = null;
      action?.();
    },
  };
}
