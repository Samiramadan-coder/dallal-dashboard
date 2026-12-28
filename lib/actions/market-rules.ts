"use server";

import { updateTag } from "next/cache";

import { runWrite, type WriteResult } from "@/lib/api/action";
import { api } from "@/lib/api/client";

export type MarketRulePayload = {
  category_id: number;
  country_id: number;
  // null for no cap
  max_price_individual: number | null;
  requires_review: boolean;
};

// Sets one category's rule in one country. The form sends one per changed
// box, then calls refreshMarketRules once
export async function updateMarketRule(
  payload: MarketRulePayload,
): Promise<WriteResult> {
  return runWrite([], () =>
    api.put("/api/v1/admin/catalog/market-rules", payload),
  );
}

// Refetches the rules after a batch of updates, instead of once per request
export async function refreshMarketRules(): Promise<void> {
  updateTag("market-rules");
}
