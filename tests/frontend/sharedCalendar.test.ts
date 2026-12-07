import { describe, expect, test } from "bun:test";
import { availabilityCalendar } from "../../src/overlap.ts";
import { selectedOverlapCalendar, sharedDaySegments, sharedDetails, sharedHighlight } from "../../frontend/src/sharedCalendar.ts";
import { summarizeNames } from "../../frontend/src/names.ts";

test("summarizes at most ten names and counts the rest", () => {
  expect(summarizeNames([])).toBe("");
  expect(summarizeNames(["you"])).toBe("you");
  expect(summarizeNames(["you", "Alex"])).toBe("you and Alex");
  const names = ["you", ...Array.from({ length: 10 }, (_, index) => `person${index + 1}`)];
  expect(summarizeNames(names.slice(0, 10))).toBe(`you, ${names.slice(1, 9).join(", ")} and person9`);
  expect(summarizeNames(names)).toBe(`you, ${names.slice(1, 10).join(", ")} and 1 other`);
  expect(summarizeNames([...names, "person11"])).toEndWith("and 2 others");
});

describe("shared calendar filters", () => {
  const day = new Date(2035, 0, 1);
  const at = (hours: number, minutes = 0) => new Date(2035, 0, 1, hours, minutes).toISOString();
  const base = {
    members: ["a", "b", "c"],
    openings: [
      { owner: "a", start: at(9), end: at(11) },
      { owner: "b", start: at(9), end: at(10) },
      { owner: "c", start: at(10), end: at(11) },
    ],
    commitments: [], from: at(0), to: at(23), now: at(0),
  };
  const options = { from: -Infinity, to: Infinity, everyone: false };

  test("selected-member searches show only common times and respect the scope and duration", () => {
    const data = selectedOverlapCalendar([{ start: at(9), end: at(11) }], 3);
    const segments = sharedDaySegments(data, day, { ...options, duration: 60, everyone: true });
    expect(segments.find((item) => item.start === Date.parse(at(0)))?.muted).toBe(true);
    expect(segments.find((item) => item.start === Date.parse(at(9)))).toMatchObject({
      count: 3, muted: false, proposal: { start: at(9), end: at(11), availableCount: 3 },
    });
    expect(segments.find((item) => item.start === Date.parse(at(11)))?.muted).toBe(true);
    const scoped = sharedDaySegments(data, day, { from: Date.parse(at(9, 30)), to: Date.parse(at(10, 30)), duration: 90, everyone: true });
    expect(scoped.every((item) => item.muted)).toBe(true);
  });

  test("duration requires the same people rather than just the same count", () => {
    const data = availabilityCalendar({ ...base, durationMinutes: 90 });
    const segments = sharedDaySegments(data, day, { ...options, duration: 90 });
    expect(segments.find((item) => item.start === Date.parse(at(9)))?.muted).toBe(true);
    expect(segments.find((item) => item.start === Date.parse(at(9)))?.proposal).toBeNull();
    const hour = availabilityCalendar({ ...base, durationMinutes: 60 });
    const valid = sharedDaySegments(hour, day, { ...options, duration: 60 });
    expect(valid.find((item) => item.start === Date.parse(at(9)))?.proposal).toMatchObject({ start: at(9), end: at(10), availableCount: 2 });
    expect(valid.find((item) => item.start === Date.parse(at(10)))?.proposal).toMatchObject({ start: at(10), end: at(11), availableCount: 2 });
  });

  test("clips windows to the scope before testing duration and mutes partial groups", () => {
    const data = availabilityCalendar({ ...base, durationMinutes: 60 });
    const scoped = sharedDaySegments(data, day, { from: Date.parse(at(9, 30)), to: Date.parse(at(10, 30)), duration: 60, everyone: false });
    expect(scoped.filter((item) => item.start >= Date.parse(at(9)) && item.end <= Date.parse(at(11))).every((item) => item.muted)).toBe(true);
    const everyone = sharedDaySegments(data, day, { ...options, duration: null, everyone: true });
    expect(everyone.find((item) => item.start === Date.parse(at(9)))?.muted).toBe(true);
    const visible = sharedDaySegments(data, day, { ...options, duration: null });
    expect(visible.find((item) => item.start === Date.parse(at(9)))?.muted).toBe(false);
  });

  test("rounds proposal times inward rather than proposing outside the available window", () => {
    const start = new Date(Date.parse(at(9)) + 35_000).toISOString();
    const end = new Date(Date.parse(at(10)) + 25_000).toISOString();
    const interval = { start, end, availableCount: 2 };
    const data = { total: 2, timeline: [interval], windows: [interval] };
    const segments = sharedDaySegments(data, day, { ...options, duration: null });
    expect(segments.find((item) => item.start === Date.parse(start))?.proposal).toEqual({
      start: at(9, 1), end: at(10), availableCount: 2,
    });
  });

  test("does not propose ambiguous repeated local times", () => {
    const day = new Date(2030, 10, 3);
    if (new Date(2030, 10, 3, 0).getTimezoneOffset() === new Date(2030, 10, 3, 3).getTimezoneOffset()) return;
    const interval = { start: "2030-11-03T05:30:00.000Z", end: "2030-11-03T06:30:00.000Z", availableCount: 2 };
    const segments = sharedDaySegments({ total: 2, timeline: [interval], windows: [interval] }, day, { ...options, duration: null });
    const repeated = segments.find((item) => item.start === Date.parse(interval.start));
    expect(repeated).toMatchObject({ startMinute: 60, endMinute: 120, proposal: null });
  });

  test("shows the full count interval even when filters divide its display, without inventing past data", () => {
    const data = availabilityCalendar({ ...base, durationMinutes: 60, now: at(8) });
    const segments = sharedDaySegments(data, day, { from: Date.parse(at(9, 30)), to: Date.parse(at(10, 30)), duration: 60, everyone: false });
    const filtered = segments.find((item) => item.start === Date.parse(at(9, 30)))!;
    expect(sharedDetails(data, filtered)).toMatchObject({
      start: Date.parse(at(9)), end: Date.parse(at(11)), count: 2, muted: true, proposal: null,
    });
    const empty = segments.find((item) => item.start === Date.parse(at(8)))!;
    expect(sharedDetails(data, empty)).toMatchObject({ count: 0 });
    const past = segments.find((item) => item.start === Date.parse(at(0)))!;
    expect(sharedDetails(data, past)).toMatchObject({ count: null, muted: true });
  });

  test("highlights the details interval across midnight and filter boundaries, but not empty or muted segments", () => {
    const start = new Date(2035, 0, 1, 23).toISOString();
    const end = new Date(2035, 0, 2, 4).toISOString();
    const interval = { start, end, availableCount: 2 };
    const data = { total: 2, timeline: [interval, { start: end, end: new Date(2035, 0, 2, 5).toISOString(), availableCount: 0 }], windows: [interval] };
    const filter = { ...options, from: Date.parse(new Date(2035, 0, 2, 1).toISOString()), duration: null };
    const firstDay = sharedDaySegments(data, day, filter);
    const secondDay = sharedDaySegments(data, new Date(2035, 0, 2), filter);
    const visible = secondDay.find((item) => item.start === filter.from)!;
    expect(sharedHighlight(data, visible)).toEqual({ start: Date.parse(start), end: Date.parse(end) });
    expect(sharedHighlight(data, firstDay.find((item) => item.start === Date.parse(start))!)).toBeNull();
    expect(sharedHighlight(data, secondDay.find((item) => item.start === Date.parse(end))!)).toBeNull();
  });
});

describe("selected-member calendar reads like the whole-group calendar", () => {
  const day = new Date(2035, 0, 1);
  const at = (hours: number, minutes = 0) => new Date(2035, 0, 1, hours, minutes).toISOString();
  const ms = (hours: number) => Date.parse(at(hours));
  // The server returned one shared time, 9-11, for three people; the search covered 0-23 and it is now 6:00.
  const data = selectedOverlapCalendar([{ start: at(9), end: at(11) }], 3, { from: ms(0), to: ms(23), now: ms(6) });
  const options = { from: -Infinity, to: Infinity, duration: null, everyone: false };
  const segmentAt = (hours: number, segments = sharedDaySegments(data, day, options)) =>
    segments.find((item) => item.start <= ms(hours) && item.end > ms(hours))!;

  test("fills the searched range: shared times count everyone, other times count nobody", () => {
    expect(data.timeline).toEqual([
      { start: at(6), end: at(9), availableCount: 0 },
      { start: at(9), end: at(11), availableCount: 3 },
      { start: at(11), end: at(23), availableCount: 0 },
    ]);
    expect(data.windows).toEqual([{ start: at(9), end: at(11), availableCount: 3 }]);
    expect(data.total).toBe(3);
  });

  test("times when not everyone selected is free look empty, not gray; only the past and filters are gray", () => {
    expect(segmentAt(10)).toMatchObject({ count: 3, muted: false, proposal: { start: at(9), end: at(11), availableCount: 3 } });
    expect(segmentAt(14)).toMatchObject({ count: 0, muted: false, proposal: null });
    expect(segmentAt(7)).toMatchObject({ count: 0, muted: false });
    expect(segmentAt(3).muted).toBe(true); // before "now": in the past
    const filtered = sharedDaySegments(data, day, { ...options, from: ms(12), to: ms(20) });
    expect(segmentAt(10, filtered).muted).toBe(true); // outside the chosen range
    expect(segmentAt(14, filtered)).toMatchObject({ count: 0, muted: false });
  });

  test("with a minimum duration, empty times are filtered out exactly as in whole-group search", () => {
    const withDuration = sharedDaySegments(data, day, { ...options, duration: 60 });
    expect(segmentAt(14, withDuration).muted).toBe(true);
    expect(segmentAt(10, withDuration)).toMatchObject({ count: 3, muted: false });
  });

  test("shared times are clipped to the searched range and the current time, and overlaps never repeat", () => {
    const clipped = selectedOverlapCalendar(
      [{ start: at(4), end: at(8) }, { start: at(7), end: at(10) }, { start: at(22), end: at(23, 30) }], 2,
      { from: ms(0), to: ms(23), now: ms(5) },
    );
    expect(clipped.timeline).toEqual([
      { start: at(5), end: at(8), availableCount: 2 },
      { start: at(8), end: at(10), availableCount: 2 },
      { start: at(10), end: at(22), availableCount: 0 },
      { start: at(22), end: at(23), availableCount: 2 },
    ]);
  });

  test("without a range, the original shared-times-only data is unchanged", () => {
    expect(selectedOverlapCalendar([{ start: at(9), end: at(11) }], 3).timeline).toEqual([{ start: at(9), end: at(11), availableCount: 3 }]);
  });
});
