import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { MongoClient, type Db } from "mongodb";
import { AvailabilitySharingConcept, InvalidOpening, MAX_OPENINGS_PER_REQUEST } from "../../src/concepts/AvailabilitySharing.ts";

// AvailabilitySharing.createMany: repeated free time saved as ordinary dated openings in one change.

const configuredUrl = process.env.MONGODB_URL;
if (!configuredUrl) throw new Error("MONGODB_URL is required for repeated opening tests.");
const databaseName = `opentime_repeat_${crypto.randomUUID().replaceAll("-", "")}`;
const testUrl = new URL(configuredUrl);
testUrl.pathname = `/${databaseName}`;
const client = new MongoClient(testUrl.toString());
let db: Db;
let now: Date;
let availability: AvailabilitySharingConcept;

const baseTime = Date.parse("2030-01-01T12:00:00.000Z");
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const at = (hours: number) => new Date(baseTime + hours * HOUR).toISOString();
/** The same hour on each of the next `count` weeks, starting `firstDay` days from now. */
const weekly = (count: number, firstDay = 1, hour = 14) =>
  Array.from({ length: count }, (_, week) => ({ start: at((firstDay + 7 * week) * 24 + hour - 12), end: at((firstDay + 7 * week) * 24 + hour - 11) }));

async function reset() {
  if (db.databaseName !== databaseName || !databaseName.startsWith("opentime_repeat_")) throw new Error("Refusing to reset another database.");
  await db.dropDatabase();
}

async function stored() {
  return db.collection("availabilitySharing.owners").find().sort({ _id: 1 }).toArray();
}

describe("AvailabilitySharing.createMany", () => {
  beforeAll(async () => { await client.connect(); db = client.db(); });
  beforeEach(async () => {
    await reset();
    now = new Date(baseTime);
    availability = new AvailabilitySharingConcept(db, () => now);
  });
  afterAll(async () => { await reset(); await client.close(); });

  test("saves every repeated date as its own dated opening, shared with the chosen groups", async () => {
    const ranges = weekly(4);
    expect(await availability.createMany({ owner: "alice", ranges, audiences: ["tennis", "tennis", "study"] }))
      .toEqual({ created: 4, skipped: [] });
    const owned = await availability._owned({ user: "alice" });
    expect(owned.map(({ start, end, audiences }) => ({ start, end, audiences }))).toEqual(ranges.map((range) => ({ ...range, audiences: ["tennis", "study"] })));
    expect(new Set(owned.map((item) => item.opening)).size).toBe(4);
    expect(await availability._sharedWith({ audience: "tennis", from: at(0), to: at(30 * 24) })).toHaveLength(4);
  });

  test("each repeated opening can be revised or withdrawn on its own", async () => {
    await availability.createMany({ owner: "alice", ranges: weekly(3), audiences: [] });
    const [first, second] = await availability._owned({ user: "alice" });
    await availability.withdraw({ user: "alice", opening: first!.opening });
    await availability.revise({ user: "alice", opening: second!.opening, start: second!.start, end: at(8 * 24 + 4), audiences: ["tennis"] });
    const owned = await availability._owned({ user: "alice" });
    expect(owned).toHaveLength(2);
    expect(owned[0]).toMatchObject({ opening: second!.opening, end: at(8 * 24 + 4), audiences: ["tennis"] });
  });

  test("skips dates that overlap an existing opening and saves the rest", async () => {
    const ranges = weekly(4);
    await availability.create({ owner: "alice", start: ranges[1]!.start, end: ranges[1]!.end });
    await availability.create({ owner: "alice", start: at(22 * 24 + 1), end: at(22 * 24 + 3) }); // overlaps week 4
    const result = await availability.createMany({ owner: "alice", ranges, audiences: [] });
    expect(result).toEqual({ created: 2, skipped: [ranges[1], ranges[3]] });
    expect(await availability._owned({ user: "alice" })).toHaveLength(4);
  });

  test("all dates skipped is not an error, and nothing changes", async () => {
    const ranges = weekly(2);
    await availability.createMany({ owner: "alice", ranges, audiences: [] });
    const before = await stored();
    expect(await availability.createMany({ owner: "alice", ranges, audiences: ["tennis"] })).toEqual({ created: 0, skipped: ranges });
    expect((await stored())[0]!.openings).toEqual(before[0]!.openings);
  });

  test("other people's openings never cause a skip", async () => {
    const ranges = weekly(2);
    await availability.createMany({ owner: "bob", ranges, audiences: [] });
    expect(await availability.createMany({ owner: "alice", ranges, audiences: [] })).toEqual({ created: 2, skipped: [] });
  });

  test("reaches up to a year ahead and no further", async () => {
    const yearAhead = { start: new Date(baseTime + 365 * DAY).toISOString(), end: new Date(baseTime + 365 * DAY + HOUR).toISOString() };
    expect(await availability.createMany({ owner: "alice", ranges: [yearAhead], audiences: [] })).toEqual({ created: 1, skipped: [] });
    const tooFar = { start: new Date(baseTime + 366 * DAY).toISOString(), end: new Date(baseTime + 366 * DAY + HOUR).toISOString() };
    await expect(availability.createMany({ owner: "alice", ranges: [tooFar], audiences: [] })).rejects.toBeInstanceOf(InvalidOpening);
  });

  test("refuses empty, oversized, invalid, past, or self-overlapping requests without changing anything", async () => {
    await availability.create({ owner: "alice", start: at(1), end: at(2) });
    const before = await stored();
    const invalid: { start: string; end: string }[][] = [
      [],
      weekly(MAX_OPENINGS_PER_REQUEST + 1).map((range, index) => ({ start: at(index * 2 + 3), end: at(index * 2 + 4) })),
      [{ start: "not a time", end: at(5) }],
      [{ start: at(5), end: at(5) }],
      [{ start: at(6), end: at(5) }],
      [{ start: at(-3), end: at(-1) }],
      [{ start: "2030-01-02T14:00:00", end: "2030-01-02T15:00:00" }],
      [{ start: at(5), end: at(7) }, { start: at(6), end: at(8) }],
    ];
    for (const ranges of invalid) {
      await expect(availability.createMany({ owner: "alice", ranges, audiences: [] })).rejects.toBeInstanceOf(InvalidOpening);
    }
    expect(await stored()).toEqual(before);
  });

  test("accepts adjacent repeated dates and up to the limit in one request", async () => {
    const adjacent = [{ start: at(3), end: at(4) }, { start: at(4), end: at(5) }];
    expect(await availability.createMany({ owner: "alice", ranges: adjacent, audiences: [] })).toEqual({ created: 2, skipped: [] });
    const many = Array.from({ length: MAX_OPENINGS_PER_REQUEST }, (_, index) => ({ start: at(10 + index * 2), end: at(11 + index * 2) }));
    expect(await availability.createMany({ owner: "bob", ranges: many, audiences: [] })).toEqual({ created: MAX_OPENINGS_PER_REQUEST, skipped: [] });
  });

  test("concurrent repeats for one owner never create overlapping openings", async () => {
    const ranges = weekly(3);
    const results = await Promise.all([
      availability.createMany({ owner: "alice", ranges, audiences: [] }),
      availability.createMany({ owner: "alice", ranges, audiences: [] }),
    ]);
    expect(results.map((result) => result.created).sort()).toEqual([0, 3]);
    expect(await availability._owned({ user: "alice" })).toHaveLength(3);
  });
});
