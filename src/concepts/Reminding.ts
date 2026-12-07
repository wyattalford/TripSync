import { MongoServerError, type Collection, type Db } from "mongodb";

export class InvalidReminder extends Error {}

type PreferenceDocument = { _id: string; leadMinutes: number; timeZone: string };
// One reminder sent: per user, gathering version, and lead time. Records written before
// per-gathering choices existed have no leadMinutes and count as sent for every lead time.
type ReminderDocument = { _id: string; user: string; gathering: string; version: string; leadMinutes?: number; sentAt: Date };
// A person's own reminder times for one gathering; an empty list means no reminder.
type ChoiceDocument = { _id: string; user: string; gathering: string; leadMinutes: number[] };

export const DEFAULT_LEAD_MINUTES = 60;
export const MIN_LEAD_MINUTES = 1;
export const MAX_LEAD_MINUTES = 4 * 7 * 24 * 60; // 4 weeks
export const MAX_REMINDERS_PER_GATHERING = 3;
export const DEFAULT_TIME_ZONE = "America/New_York";

export function isTimeZone(timeZone: string): boolean {
  if (!timeZone || timeZone.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function isLeadMinutes(value: number): boolean {
  return Number.isInteger(value) && value >= MIN_LEAD_MINUTES && value <= MAX_LEAD_MINUTES;
}

/** Distinct valid lead times, longest first, or null when invalid or more than three. */
export function normalizeLeadTimes(values: unknown): number[] | null {
  if (!Array.isArray(values) || !values.every((value) => typeof value === "number" && isLeadMinutes(value))) return null;
  const distinct = [...new Set(values as number[])].sort((a, b) => b - a);
  return distinct.length <= MAX_REMINDERS_PER_GATHERING ? distinct : null;
}

const choiceId = (user: string, gathering: string) => `${user}|${gathering}`;
const reminderId = (user: string, version: string, leadMinutes: number) => `${user}|${version}|${leadMinutes}`;
const legacyReminderId = (user: string, version: string) => `${user}|${version}`;

export class RemindingConcept {
  private readonly preferences: Collection<PreferenceDocument>;
  private readonly reminders: Collection<ReminderDocument>;
  private readonly choices: Collection<ChoiceDocument>;

  constructor(db: Db, private readonly clock: () => Date = () => new Date()) {
    this.preferences = db.collection<PreferenceDocument>("reminding.preferences");
    this.reminders = db.collection<ReminderDocument>("reminding.reminders");
    this.choices = db.collection<ChoiceDocument>("reminding.choices");
  }

  async setPreferences({ user, leadMinutes, timeZone }: { user: string; leadMinutes: number; timeZone: string }) {
    if (!isLeadMinutes(leadMinutes) || !isTimeZone(timeZone)) {
      throw new InvalidReminder("Choose a reminder time between 1 minute and 4 weeks.");
    }
    await this.preferences.updateOne({ _id: user }, { $set: { leadMinutes, timeZone } }, { upsert: true });
    return {};
  }

  async setGatheringReminders({ user, gathering, leadMinutes }: { user: string; gathering: string; leadMinutes: number[] }) {
    const times = normalizeLeadTimes(leadMinutes);
    if (!times || !gathering) {
      throw new InvalidReminder("Choose up to three reminder times between 1 minute and 4 weeks, or no reminder.");
    }
    await this.choices.updateOne({ _id: choiceId(user, gathering) }, { $set: { user, gathering, leadMinutes: times } }, { upsert: true });
    return { leadMinutes: times };
  }

  async resetGatheringReminders({ user, gathering }: { user: string; gathering: string }) {
    await this.choices.deleteOne({ _id: choiceId(user, gathering) });
    return {};
  }

  async record({ user, gathering, version, leadMinutes }: { user: string; gathering: string; version: string; leadMinutes: number }) {
    if (await this.reminders.findOne({ _id: legacyReminderId(user, version) }, { projection: { _id: 1 } })) return { first: false };
    try {
      await this.reminders.insertOne({ _id: reminderId(user, version, leadMinutes), user, gathering, version, leadMinutes, sentAt: this.clock() });
      return { first: true };
    } catch (error) {
      if (error instanceof MongoServerError && error.code === 11_000) return { first: false };
      throw error;
    }
  }

  async _preferences({ user }: { user: string }) {
    const found = await this.preferences.findOne({ _id: user });
    return { leadMinutes: found?.leadMinutes ?? DEFAULT_LEAD_MINUTES, timeZone: found?.timeZone ?? DEFAULT_TIME_ZONE };
  }

  async _preferencesFor({ users }: { users: string[] }) {
    const found = new Map((await this.preferences.find({ _id: { $in: users } }).toArray()).map((item) => [item._id, item]));
    return {
      preferences: users.map((user) => ({
        user,
        leadMinutes: found.get(user)?.leadMinutes ?? DEFAULT_LEAD_MINUTES,
        timeZone: found.get(user)?.timeZone ?? DEFAULT_TIME_ZONE,
      })),
    };
  }

  async _gatheringChoices({ user }: { user: string }) {
    const found = await this.choices.find({ user }).toArray();
    return { choices: found.map((item) => ({ gathering: item.gathering, leadMinutes: item.leadMinutes })) };
  }

  async _choicesFor({ users, gatherings }: { users: string[]; gatherings: string[] }) {
    const found = await this.choices.find({ user: { $in: users }, gathering: { $in: gatherings } }).toArray();
    return { choices: found.map((item) => ({ user: item.user, gathering: item.gathering, leadMinutes: item.leadMinutes })) };
  }

  async _recorded({ user, version, leadMinutes }: { user: string; version: string; leadMinutes: number }) {
    const ids = [reminderId(user, version, leadMinutes), legacyReminderId(user, version)];
    return { recorded: (await this.reminders.findOne({ _id: { $in: ids } }, { projection: { _id: 1 } })) !== null };
  }
}
