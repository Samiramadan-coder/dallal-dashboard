import type { NextRequest } from "next/server";

import { relayPrivateFile, segmentNumber } from "@/lib/api/route";

// GET /api/verifications/{id}/files/{index}
// A file the user uploaded on request (extra_documents[index]). The backend
// requires verifications.view_documents; this route only relays
export async function GET(
  _request: NextRequest,
  { params }: RouteContext<"/api/verifications/[id]/files/[index]">,
) {
  const { id, index } = await params;
  const verificationId = segmentNumber(id, { min: 1 });
  const fileIndex = segmentNumber(index);
  if (verificationId === null || fileIndex === null) {
    return Response.json({ message: "Not found" }, { status: 404 });
  }

  return relayPrivateFile(
    `/api/v1/admin/verifications/${verificationId}/files/${fileIndex}`,
  );
}
