import RateLimited from "@/components/common/rate-limited";
import { HOME_PATH, safeCallbackUrl } from "@/lib/auth-routes";

const MAX_RETRY_SECONDS = 300;

// Outside the (main) layout on purpose: that layout calls the API, and this
// page is where a rate-limited admin lands. It makes no API calls itself
export default async function RateLimitedPage({
  searchParams,
}: {
  searchParams: Promise<{ retry?: string; callbackUrl?: string }>;
}) {
  const { retry, callbackUrl } = await searchParams;
  const seconds = Math.min(
    Math.max(Math.ceil(Number(retry)) || 60, 1),
    MAX_RETRY_SECONDS,
  );

  return (
    <RateLimited
      seconds={seconds}
      returnTo={safeCallbackUrl(callbackUrl, HOME_PATH)}
    />
  );
}
