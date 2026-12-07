// Pure helpers for the settings page: reminder lead time conversion, validation, and error wording.

const HOUR = 60;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

export const MIN_LEAD_MINUTES = 1;
export const MAX_LEAD_MINUTES = 4 * WEEK; // matches Reminding on the server
export const DEFAULT_LEAD_MINUTES = 60;

export type LeadUnit = "minutes" | "hours" | "days" | "weeks";

export const LEAD_UNITS: readonly { unit: LeadUnit; minutes: number; max: number }[] = [
  { unit: "minutes", minutes: 1, max: MAX_LEAD_MINUTES },
  { unit: "hours", minutes: HOUR, max: MAX_LEAD_MINUTES / HOUR },
  { unit: "days", minutes: DAY, max: MAX_LEAD_MINUTES / DAY },
  { unit: "weeks", minutes: WEEK, max: MAX_LEAD_MINUTES / WEEK },
];

export const LEAD_PRESETS: readonly { minutes: number; label: string }[] = [
  { minutes: 5, label: "5 min" },
  { minutes: 15, label: "15 min" },
  { minutes: 30, label: "30 min" },
  { minutes: HOUR, label: "1 hour" },
  { minutes: 2 * HOUR, label: "2 hours" },
  { minutes: DAY, label: "1 day" },
  { minutes: 3 * DAY, label: "3 days" },
  { minutes: WEEK, label: "1 week" },
];

/** Converts an amount and unit to whole minutes, or null when it is not a whole number of minutes. */
export function toMinutes(amount: number, unit: LeadUnit): number | null {
  if (!Number.isFinite(amount)) return null;
  const minutes = amount * (LEAD_UNITS.find((item) => item.unit === unit)?.minutes ?? 1);
  return Number.isInteger(minutes) ? minutes : null;
}

/** Shows a time in the largest unit that divides it evenly: weeks, days, hours, then minutes. */
export function fromMinutes(minutes: number): { amount: number; unit: LeadUnit } {
  for (const item of [...LEAD_UNITS].reverse()) {
    if (minutes % item.minutes === 0) return { amount: minutes / item.minutes, unit: item.unit };
  }
  return { amount: minutes, unit: "minutes" };
}

export function leadError(minutes: number | null): string {
  if (minutes === null) return "Enter a whole number of minutes.";
  if (minutes < MIN_LEAD_MINUTES) return "The shortest reminder time is 1 minute.";
  if (minutes > MAX_LEAD_MINUTES) return "The longest reminder time is 4 weeks.";
  return "";
}

/** "1 minute", "1 hour 30 minutes", "1 day", "2 days 4 hours", "1 week", "3 weeks". Exact, never rounded. */
export function formatLead(minutes: number): string {
  const part = (count: number, unit: string) => `${count} ${unit}${count === 1 ? "" : "s"}`;
  if (minutes >= WEEK && minutes % WEEK === 0) return part(minutes / WEEK, "week");
  const days = Math.floor(minutes / DAY);
  const hours = Math.floor((minutes % DAY) / HOUR);
  const rest = minutes % HOUR;
  const parts = [days && part(days, "day"), hours && part(hours, "hour"), rest && part(rest, "minute")].filter(Boolean);
  return parts.length ? parts.join(" ") : part(0, "minute");
}

export function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/New_York";
  } catch {
    return "America/New_York";
  }
}

export function isEmailAddress(value: string): boolean {
  const email = value.trim();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isCode(value: string): boolean {
  return /^\d{6}$/.test(value.trim());
}

/** Wording for public API errors from the settings endpoints, by step. */
export function settingsError(step: "reminders" | "request" | "verify" | "email", error: string): string {
  if (error === "UNAUTHORIZED") return "Your session ended. Sign in again.";
  if (error === "NETWORK_ERROR") return "OpenTime could not reach the server. Check your connection and try again.";
  if (step === "reminders" && error === "INVALID_REQUEST") return "Choose a reminder time between 1 minute and 4 weeks.";
  if (step === "request" && error === "INVALID_REQUEST") return "Enter a valid email address.";
  if (step === "request" && error === "CONFLICT") return "A code was just sent. Wait a minute before requesting another.";
  if (step === "verify" && error === "INVALID_REQUEST") return "That code is incorrect. Check the email and try again.";
  if (step === "verify" && error === "NOT_FOUND") return "That code has expired. Send a new one.";
  return "OpenTime could not save that change. Try again.";
}

// ── Per-gathering reminder times ─────────────────────────────────────────────

export const MAX_REMINDERS_PER_GATHERING = 3;

/** Distinct times, longest first (the order reminders arrive in). */
export function sortLeadTimes(times: number[]): number[] {
  return [...new Set(times)].sort((a, b) => b - a);
}

/** Adds or removes a time; adding beyond three is ignored. */
export function toggleLeadTime(times: number[], minutes: number): number[] {
  if (times.includes(minutes)) return times.filter((time) => time !== minutes);
  if (times.length >= MAX_REMINDERS_PER_GATHERING) return times;
  return sortLeadTimes([...times, minutes]);
}

/** "1 day and 1 hour before", "1 hour before (your default)", "No reminder". `choice` null = default. */
export function describeReminders(choice: number[] | null, defaultLeadMinutes: number): string {
  if (choice === null) return `${formatLeadShort(defaultLeadMinutes)} before (your default)`;
  if (!choice.length) return "No reminder";
  const parts = sortLeadTimes(choice).map(formatLeadShort);
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
  return `${list} before`;
}

/** Chip and summary wording for a reminder time (same as formatLead, which already uses days and weeks). */
export function formatLeadShort(minutes: number): string {
  return formatLead(minutes);
}

export function gatheringReminderError(error: string): string {
  if (error === "UNAUTHORIZED") return "Your session ended. Sign in again.";
  if (error === "FORBIDDEN") return "Only people invited to this gathering can set its reminders.";
  if (error === "INVALID_REQUEST") return "Choose up to three reminder times between 1 minute and 4 weeks.";
  if (error === "NETWORK_ERROR") return "OpenTime could not reach the server. Check your connection and try again.";
  return "OpenTime could not save that change. Try again.";
}

/**
 * How (or whether yet) this person will be reminded about a gathering, shown under its reminder
 * times. Reminders go only to attendees of confirmed gatherings; email needs a verified address
 * with email reminders on. Returns "" when they chose no reminder.
 */
export function reminderDelivery({ status, myResponse, choice, emailOn }: {
  status: string; myResponse: string; choice: number[] | null; emailOn: boolean;
}): string {
  if (choice !== null && !choice.length) return "";
  if (status !== "CONFIRMED") return "Reminders start once this plan is confirmed.";
  if (myResponse !== "ACCEPTED") return "Reminders start if you join this plan.";
  return emailOn ? "You'll get it in Notifications and by email." : "You'll get it in Notifications. Add an email in Settings to also get it by email.";
}
