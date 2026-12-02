export type Decision = "approve" | "reject" | "revoke";

// Which decisions a verification in this status takes: the review queue is
// approved or rejected, an approved one can be revoked
export function decisionsFor(status: string): Decision[] {
  if (status === "manual_review") return ["approve", "reject"];
  if (status === "approved") return ["revoke"];
  return [];
}
