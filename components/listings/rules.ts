import type { ListingDetail, ListingRow } from "@/types/listings";

// A listing as the drawer shows it: its row, with what GET /listings/{id}
// adds on top
export type Current = ListingRow & ListingDetail;

// Only a live listing can be paused (the API answers not_live), and only
// one an admin paused can be resumed (not_paused_by_admin)
export function pauseAction(
  listing: Pick<ListingRow, "status" | "paused_reason">,
): "pause" | "resume" | null {
  if (listing.status === "active") return "pause";
  if (listing.status === "paused" && listing.paused_reason === "admin") {
    return "resume";
  }
  return null;
}

// A certificate waits for a check, or one was checked
export function hasMaterialCheck(
  listing: Pick<ListingRow, "material_status" | "has_material_certificate">,
) {
  return Boolean(listing.material_status || listing.has_material_certificate);
}
