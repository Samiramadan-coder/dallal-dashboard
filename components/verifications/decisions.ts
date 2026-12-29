import type { ReviewDocumentType } from "./review/request-dialogs";

export type Decision =
  | "approve"
  | "reject"
  | "revoke"
  | "request_document"
  | "request_video_call";

// A review still open: under review, or waiting on the user (DH-132)
const OPEN = ["manual_review", "needs_info", "video_call_requested"];

// Which decisions a verification in this status takes: an open review is
// approved, rejected, or sent back for a document or a call; an approved
// one can be revoked
export function decisionsFor(status: string): Decision[] {
  if (OPEN.includes(status)) {
    return ["request_document", "request_video_call", "reject", "approve"];
  }
  if (status === "approved") return ["revoke"];
  return [];
}

// What a user can be asked for (DH-132), labels in
// Verifications.review.documentTypes
export const VERIFICATION_DOCUMENT_TYPES = [
  "id_front",
  "id_back",
  "selfie",
  "passport",
  "residence_permit",
  "proof_of_address",
  "other",
] as const satisfies readonly ReviewDocumentType[];
