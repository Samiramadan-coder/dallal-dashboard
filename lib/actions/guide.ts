"use server";

import { pageGuides } from "@/constants/page-guides";
import { runAction, type ActionResult } from "@/lib/api/errors";
import { getGuideLive } from "@/lib/guide";
import { figuresIn } from "@/lib/guide-text";
import type { PageHeaderKey } from "@/components/reusable/page-header";
import type { GuideLive } from "@/types/guide";

// The live parts of one page's guide, read when it opens
export async function loadGuide(
  page: PageHeaderKey,
): Promise<ActionResult<GuideLive>> {
  return runAction(() => getGuideLive(figuresIn(pageGuides[page])));
}
