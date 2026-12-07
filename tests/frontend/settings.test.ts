import { describe, expect, test } from "bun:test";
import {
  LEAD_PRESETS, LEAD_UNITS, MAX_LEAD_MINUTES, MAX_REMINDERS_PER_GATHERING, MIN_LEAD_MINUTES, describeReminders, formatLead, formatLeadShort, fromMinutes,
  gatheringReminderError, isCode, isEmailAddress, leadError, reminderDelivery, settingsError, sortLeadTimes, toMinutes, toggleLeadTime,
} from "../../frontend/src/settings.ts";

describe("reminder time input", () => {
  test("presets are valid lead times, ordered, and include the 1-hour default", () => {
    const minutes = LEAD_PRESETS.map((preset) => preset.minutes);
    expect(minutes).toEqual([...minutes].sort((a, b) => a - b));
    expect(minutes).toContain(60);
    for (const value of minutes) expect(leadError(value)).toBe("");
  });

  test("converts amounts and units to whole minutes", () => {
    expect(toMinutes(1, "minutes")).toBe(1);
    expect(toMinutes(2, "hours")).toBe(120);
    expect(toMinutes(1.5, "hours")).toBe(90);
    expect(toMinutes(1.5, "minutes")).toBeNull();
    expect(toMinutes(Number.NaN, "hours")).toBeNull();
    expect(toMinutes(3, "days")).toBe(3 * 1440);
    expect(toMinutes(2, "weeks")).toBe(2 * 10080);
    expect(toMinutes(0.5, "days")).toBe(720);
  });

  test("shows a time in the largest unit that divides it evenly", () => {
    expect(fromMinutes(120)).toEqual({ amount: 2, unit: "hours" });
    expect(fromMinutes(90)).toEqual({ amount: 90, unit: "minutes" });
    expect(fromMinutes(1440)).toEqual({ amount: 1, unit: "days" });
    expect(fromMinutes(36 * 60)).toEqual({ amount: 36, unit: "hours" });
    expect(fromMinutes(10080)).toEqual({ amount: 1, unit: "weeks" });
    expect(fromMinutes(4 * 10080)).toEqual({ amount: 4, unit: "weeks" });
  });

  test("allows exactly 1 minute to 4 weeks", () => {
    expect([MIN_LEAD_MINUTES, MAX_LEAD_MINUTES]).toEqual([1, 40320]);
    expect(leadError(1)).toBe("");
    expect(leadError(1441)).toBe("");
    expect(leadError(40320)).toBe("");
    expect(leadError(0)).toContain("1 minute");
    expect(leadError(40321)).toContain("4 weeks");
    expect(leadError(null)).toContain("whole number");
    expect(LEAD_UNITS.map((item) => [item.unit, item.max])).toEqual([["minutes", 40320], ["hours", 672], ["days", 28], ["weeks", 4]]);
  });

  test("presets include longer times for important events", () => {
    expect(LEAD_PRESETS.map((preset) => preset.label)).toEqual(["5 min", "15 min", "30 min", "1 hour", "2 hours", "1 day", "3 days", "1 week"]);
  });

  test("describes lead times in words, using days and weeks for long ones", () => {
    expect(formatLead(1)).toBe("1 minute");
    expect(formatLead(45)).toBe("45 minutes");
    expect(formatLead(60)).toBe("1 hour");
    expect(formatLead(150)).toBe("2 hours 30 minutes");
    expect(formatLead(1440)).toBe("1 day");
    expect(formatLead(1440 + 4 * 60)).toBe("1 day 4 hours");
    expect(formatLead(3 * 1440 + 30)).toBe("3 days 30 minutes");
    expect(formatLead(10080)).toBe("1 week");
    expect(formatLead(8 * 1440)).toBe("8 days");
    expect(formatLead(4 * 10080)).toBe("4 weeks");
  });
});

describe("email form", () => {
  test("accepts ordinary addresses and rejects malformed ones", () => {
    for (const value of ["walker@example.com", " Walker@MIT.edu ", "a.b+c@sub.example.org"]) expect(isEmailAddress(value)).toBe(true);
    for (const value of ["", "walker", "walker@", "@example.com", "walker@example", "a b@example.com"]) expect(isEmailAddress(value)).toBe(false);
  });

  test("codes are exactly six digits", () => {
    expect(isCode("123456")).toBe(true);
    expect(isCode(" 012345 ")).toBe(true);
    for (const value of ["", "12345", "1234567", "12a456"]) expect(isCode(value)).toBe(false);
  });

  test("explains each server refusal for the step that failed", () => {
    expect(settingsError("request", "CONFLICT")).toContain("Wait a minute");
    expect(settingsError("request", "INVALID_REQUEST")).toContain("valid email");
    expect(settingsError("verify", "INVALID_REQUEST")).toContain("incorrect");
    expect(settingsError("verify", "NOT_FOUND")).toContain("expired");
    expect(settingsError("reminders", "INVALID_REQUEST")).toContain("between 1 minute and 4 weeks");
    expect(settingsError("email", "UNAUTHORIZED")).toContain("Sign in again");
    expect(settingsError("email", "INTERNAL_ERROR")).toContain("Try again");
  });
});

describe("per-gathering reminder times", () => {
  test("toggling keeps times distinct, longest first, and at most three", () => {
    expect(toggleLeadTime([], 60)).toEqual([60]);
    expect(toggleLeadTime([60], 1440)).toEqual([1440, 60]);
    expect(toggleLeadTime([1440, 60], 60)).toEqual([1440]);
    expect(toggleLeadTime([1440, 60, 5], 30)).toEqual([1440, 60, 5]);
    expect(MAX_REMINDERS_PER_GATHERING).toBe(3);
    expect(sortLeadTimes([5, 60, 5, 1440])).toEqual([1440, 60, 5]);
  });

  test("describes the default, chosen times, and no reminder in words", () => {
    expect(describeReminders(null, 60)).toBe("1 hour before (your default)");
    expect(describeReminders([], 60)).toBe("No reminder");
    expect(describeReminders([60], 60)).toBe("1 hour before");
    expect(describeReminders([60, 1440], 60)).toBe("1 day and 1 hour before");
    expect(describeReminders([5, 1440, 90], 60)).toBe("1 day, 1 hour 30 minutes and 5 minutes before");
    expect(formatLeadShort(1440)).toBe("1 day");
    expect(describeReminders([10080, 1440], 60)).toBe("1 week and 1 day before");
    expect(describeReminders(null, 4 * 10080)).toBe("4 weeks before (your default)");
  });

  test("explains reminder save errors", () => {
    expect(gatheringReminderError("FORBIDDEN")).toContain("invited");
    expect(gatheringReminderError("INVALID_REQUEST")).toContain("three");
    expect(gatheringReminderError("UNAUTHORIZED")).toContain("Sign in again");
  });
});

describe("reminder delivery status on a gathering card", () => {
  const base = { status: "CONFIRMED", myResponse: "ACCEPTED", choice: null as number[] | null, emailOn: false };

  test("before confirmation, reminders have not started", () => {
    expect(reminderDelivery({ ...base, status: "PROPOSED" })).toBe("Reminders start once this plan is confirmed.");
    expect(reminderDelivery({ ...base, status: "PROPOSED", myResponse: "PENDING" })).toBe("Reminders start once this plan is confirmed.");
  });

  test("an invitee who has not joined a confirmed plan is told they will be reminded if they join", () => {
    expect(reminderDelivery({ ...base, myResponse: "PENDING" })).toBe("Reminders start if you join this plan.");
  });

  test("an attendee learns whether it comes by email too", () => {
    expect(reminderDelivery(base)).toBe("You'll get it in Notifications. Add an email in Settings to also get it by email.");
    expect(reminderDelivery({ ...base, emailOn: true })).toBe("You'll get it in Notifications and by email.");
    expect(reminderDelivery({ ...base, choice: [1440, 60], emailOn: true })).toBe("You'll get it in Notifications and by email.");
  });

  test("nothing extra when the person chose no reminder", () => {
    expect(reminderDelivery({ ...base, choice: [] })).toBe("");
    expect(reminderDelivery({ ...base, status: "PROPOSED", choice: [] })).toBe("");
  });
});
