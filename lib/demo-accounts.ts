import "server-only";

import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { DemoAccount } from "@/types/auth";
import type { ApiResponse } from "@/types/shared";

// Off in production builds unless the deployment opts in with DEMO_LOGIN=true
// (staging). Read at request time, so it is set on the server, not at build
function demoLoginEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" || process.env.DEMO_LOGIN === "true"
  );
}

// Demo accounts for one-click sign-in. The API only returns them when its own
// DEMO_LOGIN is on and answers 404 otherwise; any failure means no cards, so
// the login page never breaks because of them
export async function getDemoAccounts(): Promise<DemoAccount[]> {
  if (!demoLoginEnabled()) return [];

  try {
    const response = await api.get<ApiResponse<DemoAccount[]>>(
      "/api/v1/admin/auth/demo-accounts",
      { auth: false, skipAuthRedirect: true, cache: "no-store", timeout: 5_000 },
    );
    return Array.isArray(response?.data) ? response.data : [];
  } catch (error) {
    if (error instanceof ApiError) return [];
    throw error;
  }
}
