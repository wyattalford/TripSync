import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { MongoClient, type Db } from "mongodb";
import { DEFAULT_LEAD_MINUTES, DEFAULT_TIME_ZONE, InvalidReminder, RemindingConcept, isTimeZone, normalizeLeadTimes } from "../../src/concepts/Reminding.ts";

const configuredUrl = process.env.MONGODB_URL;
if (!configuredUrl) throw new Error("MONGODB_URL is required for Reminding tests.");
const databaseName = `opentime_reminding_${crypto.randomUUID().replaceAll("-", "")}`;
const testUrl = new URL(configuredUrl);
testUrl.pathname = `/${databaseName}`;
const client = new MongoClient(testUrl.toString());
let db: Db;
let reminding: RemindingConcept;

async function reset() {
  if (db.databaseName !== databaseName || !databaseName.startsWith("opentime_reminding_")) throw new Error("Refusing to reset another database.");
  await db.dropDatabase();
}

describe("Reminding", () => {
  beforeAll(async () => { await client.connect(); db = client.db(); });
  beforeEach(async () => { await reset(); reminding = new RemindingConcept(db, () => new Date("2030-01-01T12:00:00.000Z")); });
  afterAll(async () => { await reset(); await client.close(); });

  test("defaults to one hour in Boston time until the user chooses", async () => {
    expect(DEFAULT_LEAD_MINUTES).toBe(60);
    expect(DEFAULT_TIME_ZONE).toBe("America/New_York");
    expect(await reminding._preferences({ user: "walker" })).toEqual({ leadMinutes: 60, timeZone: "America/New_York" });
  });

  test("saves any whole number of minutes from 1 to 40320 (4 weeks) and a real time zone", async () => {
    for (const leadMinutes of [1, 2, 59, 60, 90, 1439, 1440, 1441, 10080, 40319, 40320]) {
      expect(await reminding.setPreferences({ user: "walker", leadMinutes, timeZone: "America/Los_Angeles" })).toEqual({});
      expect(await reminding._preferences({ user: "walker" })).toEqual({ leadMinutes, timeZone: "America/Los_Angeles" });
    }
  });

  test("refuses lead times outside 1 minute to 4 weeks and unknown time zones without changing state", async () => {
    await reminding.setPreferences({ user: "walker", leadMinutes: 30, timeZone: "Europe/London" });
    const invalid: [number, string][] = [
      [0, "UTC"], [-5, "UTC"], [40321, "UTC"], [1.5, "UTC"], [Number.NaN, "UTC"], [Number.POSITIVE_INFINITY, "UTC"],
      [30, ""], [30, "Mars/Olympus"], [30, "x".repeat(65)],
    ];
    for (const [leadMinutes, timeZone] of invalid) {
      await expect(reminding.setPreferences({ user: "walker", leadMinutes, timeZone })).rejects.toBeInstanceOf(InvalidReminder);
    }
    expect(await reminding._preferences({ user: "walker" })).toEqual({ leadMinutes: 30, timeZone: "Europe/London" });
  });

  test("isTimeZone accepts IANA names and UTC", () => {
    for (const zone of ["UTC", "America/New_York", "Asia/Kolkata", "Africa/Kigali"]) expect(isTimeZone(zone)).toBe(true);
    for (const zone of ["", "EST5EDT/Invalid", "Not/AZone"]) expect(isTimeZone(zone)).toBe(false);
  });

  test("preferences are per user, with defaults for users who never chose", async () => {
    await reminding.setPreferences({ user: "walker", leadMinutes: 15, timeZone: "UTC" });
    expect(await reminding._preferencesFor({ users: ["walker", "eli"] })).toEqual({ preferences: [
      { user: "walker", leadMinutes: 15, timeZone: "UTC" },
      { user: "eli", leadMinutes: 60, timeZone: "America/New_York" },
    ] });
    expect(await reminding._preferencesFor({ users: [] })).toEqual({ preferences: [] });
  });

  test("records each user's reminder once per version and lead time", async () => {
    const reminder = { user: "walker", gathering: "g1", version: "v1", leadMinutes: 60 };
    expect(await reminding._recorded({ user: "walker", version: "v1", leadMinutes: 60 })).toEqual({ recorded: false });
    expect(await reminding.record(reminder)).toEqual({ first: true });
    expect(await reminding.record(reminder)).toEqual({ first: false });
    expect(await reminding._recorded({ user: "walker", version: "v1", leadMinutes: 60 })).toEqual({ recorded: true });
    expect(await reminding._recorded({ user: "walker", version: "v1", leadMinutes: 1440 })).toEqual({ recorded: false });
    expect(await reminding.record({ ...reminder, leadMinutes: 1440 })).toEqual({ first: true });
    expect(await reminding.record({ ...reminder, user: "eli" })).toEqual({ first: true });
    expect(await reminding.record({ ...reminder, version: "v2" })).toEqual({ first: true });
  });

  test("concurrent records for the same reminder admit exactly one first", async () => {
    const results = await Promise.all(Array.from({ length: 6 }, () => reminding.record({ user: "walker", gathering: "g1", version: "v1", leadMinutes: 60 })));
    expect(results.filter((result) => result.first)).toHaveLength(1);
  });

  test("reminders recorded before per-gathering times existed count as sent for every time", async () => {
    await db.collection<{ _id: string }>("reminding.reminders").insertOne({ _id: "walker|v1", user: "walker", gathering: "g1", version: "v1", sentAt: new Date() } as never);
    expect(await reminding._recorded({ user: "walker", version: "v1", leadMinutes: 15 })).toEqual({ recorded: true });
    expect(await reminding.record({ user: "walker", gathering: "g1", version: "v1", leadMinutes: 15 })).toEqual({ first: false });
  });

  test("a person can choose up to three reminder times for one gathering, stored distinct and longest first", async () => {
    expect(await reminding.setGatheringReminders({ user: "walker", gathering: "g1", leadMinutes: [60, 1440, 60, 5] })).toEqual({ leadMinutes: [1440, 60, 5] });
    expect(await reminding._gatheringChoices({ user: "walker" })).toEqual({ choices: [{ gathering: "g1", leadMinutes: [1440, 60, 5] }] });
    expect(await reminding.setGatheringReminders({ user: "walker", gathering: "g1", leadMinutes: [30] })).toEqual({ leadMinutes: [30] });
    expect(await reminding._gatheringChoices({ user: "walker" })).toEqual({ choices: [{ gathering: "g1", leadMinutes: [30] }] });
  });

  test("an empty choice means no reminder for that gathering", async () => {
    expect(await reminding.setGatheringReminders({ user: "walker", gathering: "g1", leadMinutes: [] })).toEqual({ leadMinutes: [] });
    expect(await reminding._gatheringChoices({ user: "walker" })).toEqual({ choices: [{ gathering: "g1", leadMinutes: [] }] });
  });

  test("refuses more than three times or any time outside 1 minute to 4 weeks, keeping the previous choice", async () => {
    await reminding.setGatheringReminders({ user: "walker", gathering: "g1", leadMinutes: [60] });
    for (const leadMinutes of [[5, 15, 30, 60], [0], [40321], [1.5], [60, -1], [Number.NaN]]) {
      await expect(reminding.setGatheringReminders({ user: "walker", gathering: "g1", leadMinutes })).rejects.toBeInstanceOf(InvalidReminder);
    }
    await expect(reminding.setGatheringReminders({ user: "walker", gathering: "", leadMinutes: [60] })).rejects.toBeInstanceOf(InvalidReminder);
    expect(await reminding._gatheringChoices({ user: "walker" })).toEqual({ choices: [{ gathering: "g1", leadMinutes: [60] }] });
  });

  test("choices are personal and per gathering; resetting returns that gathering to the default", async () => {
    await reminding.setGatheringReminders({ user: "walker", gathering: "g1", leadMinutes: [1440] });
    await reminding.setGatheringReminders({ user: "walker", gathering: "g2", leadMinutes: [] });
    await reminding.setGatheringReminders({ user: "eli", gathering: "g1", leadMinutes: [5] });
    expect((await reminding._choicesFor({ users: ["walker", "eli", "noah"], gatherings: ["g1"] })).choices.sort((a, b) => a.user.localeCompare(b.user))).toEqual([
      { user: "eli", gathering: "g1", leadMinutes: [5] },
      { user: "walker", gathering: "g1", leadMinutes: [1440] },
    ]);
    expect(await reminding.resetGatheringReminders({ user: "walker", gathering: "g1" })).toEqual({});
    expect(await reminding._gatheringChoices({ user: "walker" })).toEqual({ choices: [{ gathering: "g2", leadMinutes: [] }] });
    expect(await reminding.resetGatheringReminders({ user: "walker", gathering: "never-set" })).toEqual({});
    expect((await reminding._gatheringChoices({ user: "eli" })).choices).toHaveLength(1);
  });

  test("normalizeLeadTimes accepts only lists of up to three valid times", () => {
    expect(normalizeLeadTimes([5, 1440, 5])).toEqual([1440, 5]);
    expect(normalizeLeadTimes([])).toEqual([]);
    for (const value of [null, "60", [1, 2, 3, 4], ["60"], [0]]) expect(normalizeLeadTimes(value)).toBeNull();
  });
});
