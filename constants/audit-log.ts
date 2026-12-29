// Every action the API records, grouped by the subject_type it's recorded
// against: the options of the "Target" and "Action" filters.
// The full action slug is listed because its prefix isn't always the
// subject: kyc.approved is recorded on a kyc_verification, settings.updated
// on a country. Labels live in messages → AuditLog.subjects / .actions; a
// missing label is humanized, so a new action only needs adding here
export const AUDIT_ACTIONS = {
  admin: [
    "admin.created",
    "admin.updated",
    "admin.deleted",
    "admin.access_set",
    "admin.access_changed",
    "admin.activated",
    "admin.deactivated",
    "admin.two_factor_enabled",
    "admin.two_factor_disabled",
  ],
  role: ["role.created", "role.updated", "role.deleted"],
  country: [
    "country.created",
    "country.updated",
    "country.deleted",
    "country.id_types_changed",
    "settings.updated",
  ],
  city: ["city.created", "city.updated", "city.deleted"],
  meeting_place: [
    "meeting_place.created",
    "meeting_place.updated",
    "meeting_place.deleted",
  ],
  kyc_verification: [
    "kyc.approved",
    "kyc.rejected",
    "kyc.revoked",
    "kyc.document_requested",
    "kyc.video_call_requested",
  ],
  store_application: [
    "store_application.submitted",
    "store_application.review_started",
    "store_application.document_requested",
    "store_application.video_call_requested",
    "store_application.document_uploaded",
    "store_application.approved",
    "store_application.rejected",
  ],
  user: [
    "user.warned",
    "user.suspended",
    "user.banned",
    "user.sanction_lifted",
    "user.viewed_as",
    "user.converted_to_merchant",
  ],
  category: ["category.created", "category.updated", "category.deleted"],
  category_type: [
    "category_type.created",
    "category_type.updated",
    "category_type.deleted",
  ],
  category_field: [
    "category_field.created",
    "category_field.updated",
    "category_field.deleted",
  ],
  banned_word: [
    "banned_word.created",
    "banned_word.updated",
    "banned_word.deleted",
  ],
  market_rule: [
    "market_rule.created",
    "market_rule.updated",
    "market_rule.deleted",
  ],
  metal_price: ["metal_price.confirmed", "metal_price.rejected"],
  metal_price_override: ["metal_price.overridden"],
  metal_price_source: [
    "metal_price_source.created",
    "metal_price_source.updated",
    "metal_price_source.deleted",
  ],
} as const satisfies Record<string, readonly string[]>;

export type AuditSubject = keyof typeof AUDIT_ACTIONS;

export function isAuditSubject(value: string): value is AuditSubject {
  return Object.hasOwn(AUDIT_ACTIONS, value);
}

// Whether `action` is recorded against `subject`, so choosing that target
// can keep the chosen action
export function isSubjectAction(subject: string, action: string): boolean {
  return (
    isAuditSubject(subject) &&
    (AUDIT_ACTIONS[subject] as readonly string[]).includes(action)
  );
}
