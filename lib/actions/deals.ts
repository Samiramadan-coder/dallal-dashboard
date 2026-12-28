"use server";

import { runRead } from "@/lib/api/action";
import type { ActionResult } from "@/lib/api/errors";
import type { DealDetail, DealType } from "@/types/deals";

// One offer or deal with its history, for the drawer. An accepted offer is
// listed once, as its deal. deals.view
export async function getDeal(
  type: DealType,
  id: number,
): Promise<ActionResult<DealDetail>> {
  return runRead<DealDetail>(
    type === "offer"
      ? `/api/v1/admin/deals/offers/${id}`
      : `/api/v1/admin/deals/${id}`,
  );
}
