import type { NextRequest } from "next/server";

import { relayPrivateFile, segmentNumber } from "@/lib/api/route";

// GET /api/invoices/{id}/pdf
// A payment's VAT invoice (Arabic + English). The backend requires
// subscriptions.view and scopes it to the admin's countries; this route only
// relays, so the token never reaches the browser
export async function GET(
  _request: NextRequest,
  { params }: RouteContext<"/api/invoices/[id]/pdf">,
) {
  const { id } = await params;
  const invoiceId = segmentNumber(id, { min: 1 });
  if (invoiceId === null) {
    return Response.json({ message: "Not found" }, { status: 404 });
  }

  return relayPrivateFile(`/api/v1/admin/invoices/${invoiceId}/pdf`);
}
