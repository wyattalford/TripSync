import type { ValidationResult } from "@mit-sdg/sync-engine/boundary";

// Per-gathering reminder requests: leadMinutes is a list of numbers (at most 3 is enforced by
// Reminding; a short cap here just rejects oversized bodies). Everything else is a string.
export function validateReminderRequest(value: unknown): ValidationResult {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return { ok: false };
  for (const [key, field] of Object.entries(value)) {
    if (key === "session" && field === null) continue;
    if (key === "leadMinutes") {
      if (Array.isArray(field) && field.length <= 10 && field.every((item) => typeof item === "number" && Number.isFinite(item))) continue;
      return { ok: false };
    }
    if (typeof field !== "string" || field.length > 100) return { ok: false };
  }
  return { ok: true };
}
