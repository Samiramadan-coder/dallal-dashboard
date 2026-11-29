import type { NextRequest } from "next/server";

import { api } from "@/lib/api/client";
import { contentDisposition, toErrorResponse } from "@/lib/api/route";
import {
  auditLogExportQuery,
  loadAuditLogSearchParams,
} from "@/components/audit-log/search-params";

const FALLBACK_FILENAME = "audit-log.csv";

// GET /admin/api/audit-logs/export?admin_id=…&action=…&from=…
// Reads the log's URL params the same way the page does, sends them to
// the backend export and streams the CSV back. The backend checks the
// admin's permissions; this route only relays
export async function GET(request: NextRequest) {
  try {
    const params = loadAuditLogSearchParams(request.nextUrl.searchParams);

    const file = await api.get("/api/v1/admin/audit-logs/export", {
      query: auditLogExportQuery(params),
      responseType: "stream",
      // A 401 becomes a JSON error for the button, not a redirect whose
      // HTML would be saved as the "file"
      skipAuthRedirect: true,
      cache: "no-store",
    });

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
