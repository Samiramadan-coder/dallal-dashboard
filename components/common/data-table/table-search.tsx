"use client";

import { useState } from "react";
import { SearchIcon, XIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

// The search box above a table, outside its card (DataTable's `search`
// slot). `value` is what the URL holds: the box answers every keystroke,
// and `onSearch` writes the URL, where the caller waits until typing pauses
export default function TableSearch({
  value: urlValue,
  onSearch,
  placeholder,
  clearLabel,
  pending = false,
  className,
}: {
  value: string;
  onSearch: (next: string) => void;
  placeholder: string;
  clearLabel: string;
  // The new rows are on their way
  pending?: boolean;
  className?: string;
}) {
  const [value, setValue] = useState(urlValue);
  // Follow the URL when it changes from elsewhere ("Clear filters", back)
  const [lastUrl, setLastUrl] = useState(urlValue);
  if (urlValue !== lastUrl) {
    setLastUrl(urlValue);
    setValue(urlValue);
  }

  function change(next: string) {
    setValue(next);
    onSearch(next);
  }

  return (
    <div className={cn("relative w-full max-w-sm", className)}>
      <SearchIcon
        aria-hidden
        className="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        value={value}
        onChange={(event) => change(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-9 bg-card ps-9 pe-9 text-sm dark:bg-card [&::-webkit-search-cancel-button]:hidden"
      />
      {pending ? (
        <Spinner
          aria-hidden
          className="absolute inset-e-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
        />
      ) : (
        value && (
          <button
            type="button"
            onClick={() => change("")}
            aria-label={clearLabel}
            className="absolute inset-e-2 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded text-muted-foreground transition-colors hover:text-foreground"
          >
            <XIcon className="size-3.5" />
          </button>
        )
      )}
    </div>
  );
}
