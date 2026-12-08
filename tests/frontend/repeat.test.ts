import { describe, expect, test } from "bun:test";
import {
  MAX_REPEATED_OPENINGS, describeRepeat, draftWeekdays, latestRepeatDate, repeatWeekly, toDateInput, toLocalInput,
} from "../../frontend/src/repeat.ts";

// 2030-01-01 is a Tuesday. "now" is Monday morning before it.
const now = new Date(2029, 11, 31, 9, 0);
const tue = { start: "2030-01-01T14:00", end: "2030-01-01T15:00" };

describe("Repeat on", () => {
  test("repeats every Tuesday 2-3 PM until the chosen date, inclusive", () => {
    const { ranges, error } = repeatWeekly([tue], [2], "2030-01-29", now);
    expect(error).toBe("");
    expect(ranges).toEqual([
      { start: "2030-01-01T14:00", end: "2030-01-01T15:00" },
      { start: "2030-01-08T14:00", end: "2030-01-08T15:00" },
      { start: "2030-01-15T14:00", end: "2030-01-15T15:00" },
      { start: "2030-01-22T14:00", end: "2030-01-22T15:00" },
      { start: "2030-01-29T14:00", end: "2030-01-29T15:00" },
    ]);
  });

  test("can repeat on several days, sorted by date", () => {
    const { ranges } = repeatWeekly([tue], [2, 4], "2030-01-10", now);
    expect(ranges.map((range) => range.start)).toEqual(["2030-01-01T14:00", "2030-01-03T14:00", "2030-01-08T14:00", "2030-01-10T14:00"]);
  });

  test("repeats several drafts from each one's own date, keeping its time and length", () => {
    const { ranges } = repeatWeekly([tue, { start: "2030-01-02T18:30", end: "2030-01-02T20:00" }], [2, 3], "2030-01-09", now);
    expect(ranges).toEqual([
      { start: "2030-01-01T14:00", end: "2030-01-01T15:00" },
      { start: "2030-01-02T14:00", end: "2030-01-02T15:00" },
      { start: "2030-01-02T18:30", end: "2030-01-02T20:00" },
      { start: "2030-01-08T14:00", end: "2030-01-08T15:00" },
      { start: "2030-01-08T18:30", end: "2030-01-08T20:00" },
      { start: "2030-01-09T14:00", end: "2030-01-09T15:00" },
      { start: "2030-01-09T18:30", end: "2030-01-09T20:00" },
    ]);
  });

  test("keeps overnight openings whole", () => {
    const { ranges } = repeatWeekly([{ start: "2030-01-04T22:00", end: "2030-01-05T01:00" }], [5], "2030-01-11", now);
    expect(ranges).toEqual([
      { start: "2030-01-04T22:00", end: "2030-01-05T01:00" },
      { start: "2030-01-11T22:00", end: "2030-01-12T01:00" },
    ]);
  });

  test("skips dates that have already ended", () => {
    const { ranges } = repeatWeekly([{ start: "2029-12-24T14:00", end: "2029-12-24T15:00" }], [1], "2030-01-07", now);
    expect(ranges.map((range) => range.start)).toEqual(["2029-12-31T14:00", "2030-01-07T14:00"]);
  });

  test("a weekly opening can repeat for a whole year, but not past it", () => {
    const today = new Date(2030, 0, 1, 9, 0);
    const latest = latestRepeatDate(today);
    expect(latest).toBe("2031-01-01");
    const { ranges, error } = repeatWeekly([tue], [2], latest, today);
    expect(error).toBe("");
    expect(ranges).toHaveLength(53);
    expect(repeatWeekly([tue], [2], "2031-01-02", today).error).toContain("one year");
  });

  test("explains what is missing or wrong", () => {
    expect(repeatWeekly([tue], [], "2030-01-29", now).error).toContain("at least one day");
    expect(repeatWeekly([tue], [2], "", now).error).toContain("date to repeat until");
    expect(repeatWeekly([tue], [2], "2029-12-30", now).error).toContain("on or after");
    expect(repeatWeekly([{ start: "", end: "" }], [2], "2030-01-29", now).error).toContain("valid start and end");
    expect(repeatWeekly([tue], [0], "2030-01-04", now).error).toContain("No dates");
  });

  test("refuses more than the server's limit of openings", () => {
    const allDay = Array.from({ length: 2 }, (_, index) => ({ start: `2030-01-01T${10 + index * 2}:00`, end: `2030-01-01T${11 + index * 2}:00` }));
    const result = repeatWeekly(allDay, [0, 1, 2, 3, 4, 5, 6], "2030-12-31", now);
    expect(result.error).toContain(String(MAX_REPEATED_OPENINGS));
  });

  test("refuses repeats that would overlap each other", () => {
    const overlapping = [tue, { start: "2030-01-01T14:30", end: "2030-01-01T16:00" }];
    expect(repeatWeekly(overlapping, [2], "2030-01-08", now).error).toContain("overlap each other");
  });

  test("defaults to the drafts' own weekdays and describes the repeat in words", () => {
    expect(draftWeekdays([tue, { start: "2030-01-03T09:00", end: "2030-01-03T10:00" }, tue])).toEqual([2, 4]);
    expect(describeRepeat([2], "2030-01-29")).toMatch(/^Every Tue until /);
    expect(describeRepeat([4, 2], "2030-01-29")).toMatch(/^Every Tue and Thu until /);
    expect(describeRepeat([1, 3, 5], "2030-01-29")).toMatch(/^Every Mon, Wed and Fri until /);
  });

  test("formats local inputs", () => {
    expect(toLocalInput(new Date(2030, 0, 5, 7, 3))).toBe("2030-01-05T07:03");
    expect(toDateInput(new Date(2030, 10, 9))).toBe("2030-11-09");
  });
});
