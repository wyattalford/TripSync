// Shared store for per-gathering reminder times: loaded once for all gathering cards,
// updated after each save, and cleared on sign-out.
import { reactive } from "vue";
import { api } from "./api.ts";
import { DEFAULT_LEAD_MINUTES } from "./settings.ts";

type State = { loaded: boolean; loading: boolean; defaultLeadMinutes: number; choices: Record<string, number[]>; emailOn: boolean };

export const reminderChoices = reactive<State>({ loaded: false, loading: false, defaultLeadMinutes: DEFAULT_LEAD_MINUTES, choices: {}, emailOn: false });

/** The person's own times for a gathering, or null when it follows their default. */
export function choiceFor(gathering: string): number[] | null {
  return reminderChoices.choices[gathering] ?? null;
}

export async function loadReminderChoices(force = false): Promise<void> {
  if (reminderChoices.loading || (reminderChoices.loaded && !force)) return;
  reminderChoices.loading = true;
  try {
    const result = await api.reminders.list();
    if ("error" in result) return;
    reminderChoices.defaultLeadMinutes = Number(result.defaultLeadMinutes);
    reminderChoices.choices = Object.fromEntries((result.choices as { gathering: string; leadMinutes: number[] }[])
      .map((choice) => [choice.gathering, choice.leadMinutes]));
    const contact = result.contact as { email: string; emailReminders: boolean };
    reminderChoices.emailOn = Boolean(contact.email) && contact.emailReminders;
    reminderChoices.loaded = true;
  } catch {
    // Cards show the default until the next successful load.
  } finally {
    reminderChoices.loading = false;
  }
}

/** Saves times (an empty list = no reminder) or, with null, returns the gathering to the default. */
export async function saveReminderChoice(gathering: string, times: number[] | null): Promise<string> {
  const result = times === null
    ? await api.reminders.reset({ gathering })
    : await api.reminders.set({ gathering, leadMinutes: times });
  if ("error" in result) return result.error;
  if (times === null) {
    const { [gathering]: _removed, ...rest } = reminderChoices.choices;
    reminderChoices.choices = rest;
  } else {
    reminderChoices.choices = { ...reminderChoices.choices, [gathering]: (result as { leadMinutes: number[] }).leadMinutes };
  }
  return "";
}

export function resetReminderChoices(): void {
  reminderChoices.loaded = false;
  reminderChoices.defaultLeadMinutes = DEFAULT_LEAD_MINUTES;
  reminderChoices.choices = {};
  reminderChoices.emailOn = false;
}
