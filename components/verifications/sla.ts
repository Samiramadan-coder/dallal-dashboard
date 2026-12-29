// How long a review may wait. An individual's identity: 24 hours. A
// merchant application: 24 hours is the aim, 48 the promise
export const INDIVIDUAL_SLA_HOURS = 24;
export const MERCHANT_SLA_HOURS = { target: 24, max: 48 } as const;

export type SlaKind = "individual" | "merchant";

// within: on time; due: past the aim but inside the promise (merchants);
// over: the promise is broken
export type SlaState = "within" | "due" | "over";

export function slaState(waitingHours: number, kind: SlaKind): SlaState {
  if (kind === "individual") {
    return waitingHours > INDIVIDUAL_SLA_HOURS ? "over" : "within";
  }
  if (waitingHours > MERCHANT_SLA_HOURS.max) return "over";
  if (waitingHours > MERCHANT_SLA_HOURS.target) return "due";
  return "within";
}
