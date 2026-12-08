// "Repeat on": expand free-time drafts weekly on chosen days until a date, as ordinary dated
// openings. Times are kept in local wall-clock time, so "2-3 PM" stays 2-3 PM across daylight
// saving changes. Pure functions so they can be tested without a browser.
import type { CalendarSelection } from "./calendar.ts";

export const MAX_REPEAT_DAYS = 366; // matches AvailabilitySharing.createMany on the server
export const MAX_REPEATED_OPENINGS = 400;
export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const LOCAL = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseLocal(value: string): Date | null {
  const match = LOCAL.exec(value);
  if (!match) return null;
  const [, y, mo, d, h, mi] = match.map(Number) as [number, number, number, number, number, number];
  const date = new Date(y, mo - 1, d, h, mi);
  return date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d ? date : null;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** Formats a Date as a local "YYYY-MM-DDTHH:mm" value, the format of datetime-local inputs. */
export function toLocalInput(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "YYYY-MM-DD" for a date input. */
export function toDateInput(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The latest allowed "until" date: one year from today. */
export function latestRepeatDate(now: Date): string {
  return toDateInput(new Date(now.getFullYear(), now.getMonth(), now.getDate() + MAX_REPEAT_DAYS - 1));
}

/** Weekdays (0 = Sunday) that the drafts start on, used as the default "Repeat on" days. */
export function draftWeekdays(drafts: CalendarSelection[]): number[] {
  return [...new Set(drafts.map((draft) => parseLocal(draft.start)?.getDay()).filter((day): day is number => day !== undefined))].sort();
}

export type RepeatResult = { ranges: CalendarSelection[]; error: string };

/**
 * Repeats each draft weekly on `days` (0 = Sunday) from the draft's own date through `until`
 * (inclusive, "YYYY-MM-DD"), skipping occurrences that have already ended. Returns the dated
 * ranges sorted by start, or an error explaining why they cannot be created.
 */
export function repeatWeekly(drafts: CalendarSelection[], days: number[], until: string, now: Date): RepeatResult {
  const fail = (error: string): RepeatResult => ({ ranges: [], error });
  if (!days.length) return fail("Choose at least one day to repeat on.");
  const last = DATE.exec(until);
  if (!last) return fail("Choose the date to repeat until.");
  const [, uy, um, ud] = last.map(Number) as [number, number, number, number];
  const untilEnd = new Date(uy, um - 1, ud + 1); // end of the "until" day
  if (untilEnd.getTime() > new Date(now.getFullYear(), now.getMonth(), now.getDate() + MAX_REPEAT_DAYS).getTime()) {
    return fail("Repeat until a date at most one year from today.");
  }
  const chosen = new Set(days);
  const ranges: CalendarSelection[] = [];
  for (const draft of drafts) {
    const start = parseLocal(draft.start);
    const end = parseLocal(draft.end);
    if (!start || !end || start >= end) return fail("Enter a valid start and end for each opening before repeating it.");
    if (untilEnd.getTime() <= new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime()) {
      return fail("Repeat until a date on or after the opening's own date.");
    }
    const minutes = Math.round((end.getTime() - start.getTime()) / 60_000);
    for (let day = new Date(start.getFullYear(), start.getMonth(), start.getDate()); day < untilEnd; day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)) {
      if (!chosen.has(day.getDay())) continue;
      const occurrenceStart = new Date(day.getFullYear(), day.getMonth(), day.getDate(), start.getHours(), start.getMinutes());
      const occurrenceEnd = new Date(day.getFullYear(), day.getMonth(), day.getDate(), start.getHours(), start.getMinutes() + minutes);
      if (occurrenceEnd <= now) continue;
      ranges.push({ start: toLocalInput(occurrenceStart), end: toLocalInput(occurrenceEnd) });
      if (ranges.length > MAX_REPEATED_OPENINGS) return fail(`That would create more than ${MAX_REPEATED_OPENINGS} openings. Choose fewer days or an earlier end date.`);
    }
  }
  if (!ranges.length) return fail("No dates fall on the chosen days before the end date.");
  ranges.sort((a, b) => a.start.localeCompare(b.start));
  if (ranges.some((range, index) => index > 0 && ranges[index - 1]!.end > range.start)) {
    return fail("The repeated openings would overlap each other. Adjust the times or days.");
  }
  return { ranges, error: "" };
}

/** "Every Tue and Thu until Dec 7, 2027" */
export function describeRepeat(days: number[], until: string): string {
  const names = [...days].sort().map((day) => WEEKDAYS[day]);
  const list = names.length <= 2 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
  const match = DATE.exec(until);
  const date = match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
  const when = date ? date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : until;
  return `Every ${list} until ${when}`;
}
