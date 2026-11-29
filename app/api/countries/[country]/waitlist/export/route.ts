import type { NextRequest } from "next/server";

import { api } from "@/lib/api/client";
import { contentDisposition, toErrorResponse } from "@/lib/api/route";

const FALLBACK_FILENAME = "waitlist.csv";

// GET /admin/api/countries/{id}/waitlist/export
// Streams the backend's CSV of a country's whole waitlist. The backend
// checks the admin's permissions; this route only relays
export async function GET(
  _request: NextRequest,
  { params }: RouteContext<"/api/countries/[country]/waitlist/export">,
) {
  try {
    const { country } = await params;
    const countryId = Number(country);
    if (!Number.isInteger(countryId) || countryId <= 0) {
      return Response.json({ message: "Not found" }, { status: 404 });
    }

    const file = await api.get(
      `/api/v1/admin/countries/${countryId}/waitlist/export`,
      {
        responseType: "stream",
        // A 401 becomes a JSON error for the button, not a redirect whose
        // HTML would be saved as the "file"
        skipAuthRedirect: true,
        cache: "no-store",
      },
    );

    return new Response(file.data, {
      headers: {
        "Content-Type": file.contentType ?? "text/csv; charset=utf-8",
        "Content-Disposition": contentDisposition(
          file.filename ?? FALLBACK_FILENAME,
        ),
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
