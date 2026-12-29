import "server-only";

import { updateTag } from "next/cache";

import type { ApiResponse } from "@/types/shared";
import { api, type RequestOptions } from "./client";
import { runAction, type ActionResult } from "./errors";

// The two shapes almost every Server Action has. An action that returns
// more than the API's message uses runAction itself

export type WriteResult = ActionResult<{ message?: string }>;

// Sends a change, then refreshes what it touched and hands back the API's
// message. A DELETE may answer with no body at all
export async function runWrite(
  tags: readonly string[],
  request: () => Promise<unknown>,
): Promise<WriteResult> {
  return runAction(async () => {
    const response = (await request()) as ApiResponse<unknown> | undefined;
    for (const tag of tags) updateTag(tag);
    return { message: response?.message ?? undefined };
  });
}

// Loads one record on demand, e.g. when a drawer opens, without the token
// leaving the server
export async function runRead<T>(
  path: string,
  options?: Pick<RequestOptions, "query">,
): Promise<ActionResult<T>> {
  return runAction(async () => {
    const response = await api.get<ApiResponse<T>>(path, options);
    return response.data;
  });
}
