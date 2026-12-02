// How long an individual's identity may wait in the review queue. Merchant
// applications (24–48 h) join once the API serves them
export const INDIVIDUAL_SLA_HOURS = 24;

export function isOverSla(waitingHours: number): boolean {
  return waitingHours > INDIVIDUAL_SLA_HOURS;
}
