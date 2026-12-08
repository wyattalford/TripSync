import { MongoServerError, type ClientSession, type Collection, type Db } from "mongodb";
import { readCalendarSnapshot, readOverlapSnapshot } from "../overlapSnapshot.ts";

export class InvalidOpening extends Error {}
export class OpeningConflict extends Error {}
export class OpeningForbidden extends Error {}
export class OpeningNotFound extends Error {}

type Opening = {
  opening: string;
  start: Date;
  end: Date;
  audiences: string[];
};

type OwnerDocument = { _id: string; revision: number; openings: Opening[] };
type Change = (openings: Opening[]) => Opening[];

const DAY_MS = 24 * 60 * 60 * 1000;
/** "Repeat on" can reach up to a year ahead (366 days covers a leap year). */
export const MAX_REPEAT_DAYS = 366;
/** Enough for every day of a year, with room for two openings on some days. */
export const MAX_OPENINGS_PER_REQUEST = 400;

const ABSOLUTE_TIME =/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;

function instant(value: string): Date | null {
  if (!ABSOLUTE_TIME.test(value)) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

function overlaps(a: { start: Date; end: Date }, b: { start: Date; end: Date }): boolean {
  return a.start < b.end && b.start < a.end;
}

async function changeOwner(collection: Collection<OwnerDocument>, owner: string, change: Change, opening?: string): Promise<void> {
  for (let attempt = 0; attempt < 20; attempt++) {
    let current = await collection.findOne({ _id: owner });
    if (opening !== undefined && !current?.openings.some((item) => item.opening === opening)) {
      const found = await collection.findOne({ "openings.opening": opening });
      if (!found) throw new OpeningNotFound("This opening cannot be found.");
      if (found._id !== owner) throw new OpeningForbidden("You cannot change this opening.");
      continue;
    }
    if (!current) {
      try {
        await collection.insertOne({ _id: owner, revision: 0, openings: [] });
      } catch (error) {
        if (!(error instanceof MongoServerError && error.code === 11_000)) throw error;
      }
      current = await collection.findOne({ _id: owner });
      if (!current) continue;
    }
    const next = change(current.openings);
    const result = await collection.updateOne(
      { _id: owner, revision: current.revision },
      { $set: { openings: next }, $inc: { revision: 1 } },
    );
    if (result.modifiedCount === 1) return;
  }
  throw new Error("Could not update openings after concurrent changes.");
}

function ownedOpening(openings: Opening[], opening: string): Opening {
  const found = openings.find((item) => item.opening === opening);
  if (!found) throw new OpeningForbidden("You cannot change this opening.");
  return found;
}

async function sharedIntervals(owners: Collection<OwnerDocument>, audience: string, from: string, to: string, now: Date, session?: ClientSession, members?: string[]) {
  const lower = Math.max(instant(from)?.getTime() ?? Number.NaN, now.getTime());
  const upper = instant(to)?.getTime() ?? Number.NaN;
  if (!Number.isFinite(lower) || !Number.isFinite(upper) || lower >= upper) return [];
  const filter = { "openings.audiences": audience, ...(members && { _id: { $in: members } }) };
  const found = await owners.find(filter, { session }).toArray();
  return found.flatMap((owner) => owner.openings.filter((opening) => opening.audiences.includes(audience))
    .map((opening) => ({ owner: owner._id, start: Math.max(opening.start.getTime(), lower), end: Math.min(opening.end.getTime(), upper) }))
    .filter(({ start, end }) => start < end)
    .map(({ owner: member, start, end }) => ({ owner: member, start: new Date(start).toISOString(), end: new Date(end).toISOString() })));
}

export function readSharedIntervals(db: Db, audience: string, from: string, to: string, now: Date, session?: ClientSession, members?: string[]) {
  return sharedIntervals(db.collection<OwnerDocument>("availabilitySharing.owners"), audience, from, to, now, session, members);
}

export class AvailabilitySharingConcept {
  private readonly owners: Collection<OwnerDocument>;

  constructor(private readonly db: Db, private readonly clock: () => Date = () => new Date()) {
    this.owners = db.collection<OwnerDocument>("availabilitySharing.owners");
  }

  async create({ owner, start, end }: { owner: string; start: string; end: string }) {
    const parsedStart = instant(start);
    const parsedEnd = instant(end);
    if (!parsedStart || !parsedEnd || parsedStart >= parsedEnd || parsedEnd <= this.clock()) {
      throw new InvalidOpening("Enter a valid future-ending time range.");
    }
    const opening = crypto.randomUUID();
    await changeOwner(this.owners, owner, (existing) => {
      if (existing.some((item) => overlaps(item, { start: parsedStart, end: parsedEnd }))) {
        throw new OpeningConflict("Your openings cannot overlap.");
      }
      return [...existing, { opening, start: parsedStart, end: parsedEnd, audiences: [] }];
    });
    return { opening };
  }

  /**
   * Creates several dated openings at once (used by "Repeat on"), optionally shared with audiences.
   * All-or-nothing for the openings it keeps: ranges that overlap one of the owner's existing
   * openings are skipped and returned, the rest are saved in one write.
   */
  async createMany({ owner, ranges, audiences }: { owner: string; ranges: { start: string; end: string }[]; audiences: string[] }) {
    const now = this.clock();
    const latest = now.getTime() + MAX_REPEAT_DAYS * DAY_MS;
    const parsed = ranges.map(({ start, end }) => ({ start: instant(start), end: instant(end) }));
    if (!parsed.length || parsed.length > MAX_OPENINGS_PER_REQUEST
      || parsed.some(({ start, end }) => !start || !end || start >= end || end <= now || end.getTime() > latest)) {
      throw new InvalidOpening("Enter between 1 and 400 valid future time ranges within the next year.");
    }
    const valid = (parsed as { start: Date; end: Date }[]).sort((a, b) => a.start.getTime() - b.start.getTime());
    if (valid.some((range, index) => index > 0 && overlaps(valid[index - 1]!, range))) {
      throw new InvalidOpening("The new openings cannot overlap each other.");
    }
    const selected = [...new Set(audiences)];
    let created: Opening[] = [];
    let skipped: { start: Date; end: Date }[] = [];
    await changeOwner(this.owners, owner, (existing) => {
      created = [];
      skipped = [];
      for (const range of valid) {
        if (existing.some((item) => overlaps(item, range))) skipped.push(range);
        else created.push({ opening: crypto.randomUUID(), start: range.start, end: range.end, audiences: selected });
      }
      return [...existing, ...created];
    });
    return {
      created: created.length,
      skipped: skipped.map(({ start, end }) => ({ start: start.toISOString(), end: end.toISOString() })),
    };
  }

  async publish({ user, opening, audiences }: { user: string; opening: string; audiences: string[] }) {
    const selected = [...new Set(audiences)];
    await changeOwner(this.owners, user, (existing) => {
      ownedOpening(existing, opening);
      return existing.map((item) => item.opening === opening ? { ...item, audiences: selected } : item);
    }, opening);
    return {};
  }

  async shareRange({ user, audiences, from, to }: { user: string; audiences: string[]; from: string; to: string }) {
    const start = instant(from), end = instant(to);
    if (!audiences.length || !start || !end || start >= end) {
      throw new InvalidOpening("Choose groups and a valid time range.");
    }
    const now = this.clock();
    let updated = 0;
    await changeOwner(this.owners, user, (existing) => {
      updated = 0;
      return existing.map((item) => {
        if (item.end <= now || item.end <= start || item.start >= end) return item;
        const combined = [...new Set([...item.audiences, ...audiences])];
        if (combined.length === item.audiences.length) return item;
        updated++;
        return { ...item, audiences: combined };
      });
    });
    return { updated };
  }

  async revise({ user, opening, start, end, audiences }: { user: string; opening: string; start: string; end: string; audiences: string[] }) {
    const parsedStart = instant(start);
    const parsedEnd = instant(end);
    const selected = [...new Set(audiences)];
    await changeOwner(this.owners, user, (existing) => {
      const previous = ownedOpening(existing, opening);
      if (!parsedStart || !parsedEnd || parsedStart >= parsedEnd || parsedEnd <= this.clock() || previous.end <= this.clock()) {
        throw new InvalidOpening("Change at least one detail of an active opening to a valid interval.");
      }
      const changed = parsedStart.getTime() !== previous.start.getTime()
        || parsedEnd.getTime() !== previous.end.getTime()
        || selected.length !== previous.audiences.length || selected.some((audience) => !previous.audiences.includes(audience));
      if (!changed) throw new InvalidOpening("Change at least one detail of an active opening to a valid interval.");
      if (existing.some((item) => item.opening !== opening && overlaps(item, { start: parsedStart, end: parsedEnd }))) {
        throw new OpeningConflict("Your openings cannot overlap.");
      }
      return existing.map((item) => item.opening === opening
        ? { opening, start: parsedStart, end: parsedEnd, audiences: selected }
        : item);
    }, opening);
    return {};
  }

  async withdraw({ user, opening }: { user: string; opening: string }) {
    await changeOwner(this.owners, user, (existing) => {
      ownedOpening(existing, opening);
      return existing.filter((item) => item.opening !== opening);
    }, opening);
    return {};
  }

  async _owned({ user }: { user: string }) {
    const current = await this.owners.findOne({ _id: user });
    return (current?.openings ?? []).map((item) => ({
      opening: item.opening, start: item.start.toISOString(), end: item.end.toISOString(), audiences: item.audiences,
    })).sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
  }

  async _sharedWith({ audience, from, to }: { audience: string; from: string; to: string }) {
    return sharedIntervals(this.owners, audience, from, to, this.clock());
  }

  async _sharedSnapshot({ audience, from, to, now }: { audience: string; from: string; to: string; now: Date }) {
    return { intervals: await sharedIntervals(this.owners, audience, from, to, now) };
  }

  async _ownedSnapshot({ user }: { user: string }) {
    return { openings: await this._owned({ user }) };
  }

  async _overlapSnapshot({ user, group, from, to, duration, now }: {
    user: string; group: string; from: string; to: string; duration: number; now: Date;
  }) {
    return readOverlapSnapshot(this.db, { user, group, from, to, duration, now });
  }

  async _selectedOverlapSnapshot(input: {
    user: string; group: string; invitees: string[]; from: string; to: string; duration: number; now: Date;
  }) {
    const { allowed, overlaps } = await readOverlapSnapshot(this.db, input);
    return { allowed, overlaps };
  }

  async _calendarSnapshot({ user, group, from, to, duration, now }: {
    user: string; group: string; from: string; to: string; duration: number; now: Date;
  }) {
    return readCalendarSnapshot(this.db, { user, group, from, to, duration, now });
  }
}
