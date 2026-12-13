import type { NextRequest } from "next/server";

import { relayPrivateFile, segmentNumber } from "@/lib/api/route";

// GET /api/listings/{id}/certificate
// A listing's material certificate (PDF or image), as the seller uploaded
// it. The backend requires listings.view and answers 404 when there is
// none; this route only relays, so the token never reaches the browser
export async function GET(
  _request: NextRequest,
  { params }: RouteContext<"/api/listings/[id]/certificate">,
) {
  const { id } = await params;
  const listingId = segmentNumber(id, { min: 1 });
  if (listingId === null) {
    return Response.json({ message: "Not found" }, { status: 404 });
  }

  return relayPrivateFile(`/api/v1/admin/listings/${listingId}/certificate`);
}
