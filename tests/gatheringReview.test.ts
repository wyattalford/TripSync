import { expect, test } from "bun:test";
import { gatheringReviewNeeded } from "../src/gatheringReview.ts";

const now = new Date("2026-12-01T12:00:00Z");
const details = { start: "2026-12-02T19:00:00Z", end: "2026-12-02T21:00:00Z", status: "CONFIRMED", attendees: ["alice"] };
const opening = (start: string, end: string) => ({ start: `2026-12-02T${start}:00Z`, end: `2026-12-02T${end}:00Z` });

test("personal review combines adjacent openings and detects even a one-minute gap", () => {
  expect(gatheringReviewNeeded({ ...details, now, user: "alice", openings: [opening("20:00", "22:00"), opening("18:00", "20:00")] })).toBe(false);
  expect(gatheringReviewNeeded({ ...details, now, user: "alice", openings: [opening("18:00", "19:59"), opening("20:00", "22:00")] })).toBe(true);
  expect(gatheringReviewNeeded({ ...details, now, user: "alice", openings: [] })).toBe(true);
});

test("only future confirmed attendees need review", () => {
  expect(gatheringReviewNeeded({ ...details, now, user: "bob", openings: [] })).toBe(false);
  expect(gatheringReviewNeeded({ ...details, status: "PROPOSED", now, user: "alice", openings: [] })).toBe(false);
  expect(gatheringReviewNeeded({ ...details, status: "CANCELLED", now, user: "alice", openings: [] })).toBe(false);
  expect(gatheringReviewNeeded({ ...details, now: new Date(details.start), user: "alice", openings: [] })).toBe(false);
});
