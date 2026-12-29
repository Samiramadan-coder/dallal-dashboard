import type { NextRequest } from "next/server";

import { relayPrivateFile, segmentNumber } from "@/lib/api/route";

// GET /api/store-applications/{id}/files/{index}
// A merchant application's document (documents[index]): the licence, the
// authorisation letter, the storefront photo. The backend requires
// verifications.view_documents; this route only relays
export async function GET(
  _request: NextRequest,
  { params }: RouteContext<"/api/store-applications/[id]/files/[index]">,
) {
  const { id, index } = await params;
  const applicationId = segmentNumber(id, { min: 1 });
  const fileIndex = segmentNumber(index);
  if (applicationId === null || fileIndex === null) {
    return Response.json({ message: "Not found" }, { status: 404 });
  }

  return relayPrivateFile(
    `/api/v1/admin/store-applications/${applicationId}/files/${fileIndex}`,
  );
}
