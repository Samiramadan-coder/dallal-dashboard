import "server-only";

import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";

import { AUTH_COOKIE_NAME } from "./auth-cookie";
import { api } from "./client";
import { ApiError, NetworkError, ValidationError } from "./errors";
import type { FieldErrors } from "./errors";
import { getGenericErrorMessage } from "./messages";

export type ErrorResponseBody = { message: string; errors?: FieldErrors };

// For Route Handlers called by browser fetch (whose API calls should use
// `skipAuthRedirect: true`): turns a caught error into a JSON response
export async function toErrorResponse(
  error: unknown,
): Promise<NextResponse<ErrorResponseBody>> {
  unstable_rethrow(error);

  if (!(error instanceof ApiError)) {
    console.error("[api] Unexpected error in Route Handler", error);
    return NextResponse.json(
      { message: await getGenericErrorMessage() },
      { status: 500 },
    );
  }

  let status = error.status;
  if (error instanceof NetworkError) status = 503;
  // A 2xx with an unreadable body is still a failure from the browser's view
  else if (status < 400) status = 502;

  const response = NextResponse.json<ErrorResponseBody>(
    error instanceof ValidationError
      ? { message: error.message, errors: error.fieldErrors }
      : { message: error.message },
    { status },
  );

  if (error.status === 401) response.cookies.delete(AUTH_COOKIE_NAME);

  return response;
}

// A download's Content-Disposition, in both forms so every browser keeps
// non-ASCII (Arabic) names: filename="…" for old ones,
// filename*=UTF-8''… (RFC 6266) for the rest. "inline" opens it in the tab
// (an image, a PDF) instead of saving it
export function contentDisposition(
  filename: string,
  type: "attachment" | "inline" = "attachment",
): string {
  const ascii = filename.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `${type}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

// Relays a file the backend serves only with the admin's token (ID and
// licence scans), so the browser can open it from a plain link. Nothing is
// cached on the way: the backend sends private, no-store too
export async function relayPrivateFile(backendPath: string): Promise<Response> {
  try {
    const file = await api.get(backendPath, {
      responseType: "stream",
      // A 401 becomes a JSON error, not a redirect to the sign-in page
      skipAuthRedirect: true,
      cache: "no-store",
    });

    return new Response(file.data, {
      headers: {
        "Content-Type": file.contentType ?? "application/octet-stream",
        "Content-Disposition": contentDisposition(
          file.filename ?? "file",
          "inline",
        ),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}

// A route's [id] / [index] segment as a number, or null when malformed
export function segmentNumber(
  value: string,
  { min = 0 }: { min?: number } = {},
): number | null {
  const number = Number(value);
  return Number.isInteger(number) && number >= min ? number : null;
}
