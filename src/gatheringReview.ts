import type { GatheringConcept } from "./concepts/Gathering.ts";

type Opening = { start: string; end: string };
type Details = { start: string; end: string; status: string; attendees: string[] };

// A personal hint computed from concept query results; it never changes attendance.
// Private openings count regardless of their sharing audiences. Adjacent intervals cover a range.
export function gatheringReviewNeeded({ start, end: endTime, status, attendees, openings, user, now }: Details & {
  openings: Opening[]; user: string; now: Date;
}): boolean {
  if (status !== "CONFIRMED" || !attendees.includes(user) || Date.parse(start) <= now.getTime()) return false;
  let coveredUntil = Date.parse(start);
  const end = Date.parse(endTime);
  for (const opening of [...openings].sort((a, b) => Date.parse(a.start) - Date.parse(b.start))) {
    if (Date.parse(opening.start) > coveredUntil) break;
    coveredUntil = Math.max(coveredUntil, Date.parse(opening.end));
    if (coveredUntil >= end) return false;
  }
  return true;
}

export function reviewedGatherings({ gatherings, openings, user, now }: {
  gatherings: Awaited<ReturnType<GatheringConcept["_listFor"]>>["gatherings"];
  openings: Opening[]; user: string; now: Date;
}) {
  return gatherings.map((details) => ({ ...details, reviewNeeded: gatheringReviewNeeded({ ...details, openings, user, now }) }));
}
