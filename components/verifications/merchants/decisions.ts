import type { ReviewDocumentType } from "../review/request-dialogs";

export type MerchantDecision =
  | "start_review"
  | "approve"
  | "reject"
  | "request_document"
  | "request_video_call";

// Which decisions an application in this status takes: a new one is first
// taken for review; one under review, or back from the applicant, is
// approved, rejected, or sent back for a document or a call
export function merchantDecisionsFor(status: string): MerchantDecision[] {
  if (status === "submitted") return ["start_review"];
  if (status === "under_review" || status === "needs_info") {
    return ["request_document", "request_video_call", "reject", "approve"];
  }
  return [];
}

// What an applicant can be asked for
export const MERCHANT_DOCUMENT_TYPES = [
  "licence",
  "authorisation_letter",
  "storefront",
  "other",
] as const satisfies readonly ReviewDocumentType[];
