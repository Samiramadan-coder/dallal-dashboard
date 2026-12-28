"use server";

import { api } from "@/lib/api/client";
import { runAction, type ActionResult } from "@/lib/api/errors";
import type { DealDetail, DealType } from "@/types/deals";
import type { ApiResponse } from "@/types/shared";

// One offer or deal with its history, for the drawer. An accepted offer is
// listed once, as its deal. deals.view
export async function getDeal(
  type: DealType,
  id: number,
): Promise<ActionResult<DealDetail>> {
  return runAction(async () => {
    const response = await api.get<ApiResponse<DealDetail>>(
      type === "offer"
        ? `/api/v1/admin/deals/offers/${id}`
        : `/api/v1/admin/deals/${id}`,
    );
    return response.data;
  });
}
