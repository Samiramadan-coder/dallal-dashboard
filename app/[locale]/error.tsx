"use client";

import ErrorState from "@/components/reusable/error-state";

// Catches what the dashboard's own layout throws, e.g. the API refusing
// /auth/me for a moment: (main)/error.tsx sits inside that layout
export default function RootError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return (
    <main className="m-auto w-full max-w-md p-6">
      <ErrorState error={error} retry={unstable_retry} />
    </main>
  );
}
