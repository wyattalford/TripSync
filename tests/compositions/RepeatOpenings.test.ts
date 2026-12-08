import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { createGateway } from "@mit-sdg/sync-engine/boundary";
import { createHttpHandler } from "@mit-sdg/sync-engine-http/handler";
import { MongoClient, type Db } from "mongodb";
import { assembleApplication } from "../../src/assembly.ts";
import { policy } from "../../src/http.ts";

// "Repeat on" through the real HTTP handler, cookies, compositions, and MongoDB.

const configuredUrl = process.env.MONGODB_URL;
if (!configuredUrl) throw new Error("MONGODB_URL is required for repeated opening boundary tests.");
const testUrl = new URL(configuredUrl);
testUrl.pathname = "/opentime_repeat_boundary_test";
const client = new MongoClient(testUrl.toString());
let db: Db;
const origin = "http://127.0.0.1:5173";
type Api = ReturnType<typeof handler>;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

async function reset() {
  if (db.databaseName !== "opentime_repeat_boundary_test") throw new Error("Refusing to reset another database.");
  await db.dropDatabase();
}

function post(path: string, body: Record<string, unknown> = {}, cookie?: string) {
  return new Request(`${origin}/api${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  });
}

function handler() {
  const application = assembleApplication(db);
  return createHttpHandler({ application, gateway: createGateway({ application }), policy });
}

async function account(api: Api, username: string) {
  await api(post("/auth/register", { username, password: "safe password" }));
  const signedIn = await api(post("/auth/sign-in", { username, password: "safe password" }));
  return signedIn.headers.get("set-cookie")!.split(";", 1)[0]!;
}

async function json(api: Api, path: string, body: Record<string, unknown>, cookie?: string) {
  const response = await api(post(path, body, cookie));
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
}

/** Tuesdays 2-3 PM (UTC here) for `count` weeks, starting next week. */
function tuesdays(count: number) {
  const base = new Date(Date.now() + 7 * DAY);
  base.setUTCHours(14, 0, 0, 0);
  return Array.from({ length: count }, (_, week) => ({
    start: new Date(base.getTime() + week * 7 * DAY).toISOString(),
    end: new Date(base.getTime() + week * 7 * DAY + HOUR).toISOString(),
  }));
}

describe("Repeated openings at the system boundary", () => {
  beforeAll(async () => { await client.connect(); db = client.db(); });
  beforeEach(reset);
  afterAll(async () => { await reset(); await client.close(); });

  test("requires a session", async () => {
    expect((await handler()(post("/openings/create-many", { ranges: tuesdays(2), audiences: [] }))).status).toBe(401);
  });

  test("saves a year of weekly openings privately or shared with the person's own groups", async () => {
    const api = handler();
    const alice = await account(api, "alice");
    const { group } = (await (await api(post("/groups/create", { name: "Tennis" }, alice))).json()) as { group: string };
    expect(await json(api, "/openings/create-many", { ranges: tuesdays(50), audiences: [group] }, alice))
      .toEqual({ status: 200, body: { created: 50, skipped: [] } });
    const mine = ((await (await api(post("/openings/mine", {}, alice))).json()) as { openings: { audiences: string[] }[] }).openings;
    expect(mine).toHaveLength(50);
    expect(mine.every((opening) => opening.audiences.join() === group)).toBe(true);
    const bob = await account(api, "bob");
    expect(await json(api, "/openings/create-many", { ranges: tuesdays(2), audiences: [] }, bob))
      .toEqual({ status: 200, body: { created: 2, skipped: [] } });
  });

  test("cannot share repeated openings with a group the person does not belong to", async () => {
    const api = handler();
    const alice = await account(api, "alice");
    const eve = await account(api, "eve");
    const { group } = (await (await api(post("/groups/create", { name: "Tennis" }, alice))).json()) as { group: string };
    expect((await api(post("/openings/create-many", { ranges: tuesdays(2), audiences: [group] }, eve))).status).toBe(403);
    expect(((await (await api(post("/openings/mine", {}, eve))).json()) as { openings: unknown[] }).openings).toEqual([]);
  });

  test("reports dates skipped because they overlap existing openings", async () => {
    const api = handler();
    const alice = await account(api, "alice");
    const ranges = tuesdays(3);
    await api(post("/openings/create", ranges[1]!, alice));
    expect(await json(api, "/openings/create-many", { ranges, audiences: [] }, alice))
      .toEqual({ status: 200, body: { created: 2, skipped: [ranges[1]] } });
  });

  test("refuses malformed, too many, or more than a year ahead", async () => {
    const api = handler();
    const alice = await account(api, "alice");
    const yearOut = { start: new Date(Date.now() + 367 * DAY).toISOString(), end: new Date(Date.now() + 367 * DAY + HOUR).toISOString() };
    for (const body of [
      { ranges: [], audiences: [] },
      { ranges: tuesdays(1) },
      { ranges: [{ start: 1, end: 2 }], audiences: [] },
      { ranges: [{ ...tuesdays(1)[0], extra: "x" }], audiences: [] },
      { ranges: "Tuesdays", audiences: [] },
      { ranges: Array.from({ length: 401 }, (_, index) => tuesdays(1).map((range) => ({ start: new Date(Date.parse(range.start) + index * HOUR * 2).toISOString(), end: new Date(Date.parse(range.end) + index * HOUR * 2).toISOString() }))[0]), audiences: [] },
      { ranges: [yearOut], audiences: [] },
    ]) {
      const status = (await api(post("/openings/create-many", body, alice))).status;
      expect({ body: JSON.stringify(body).slice(0, 60), status }).toEqual({ body: JSON.stringify(body).slice(0, 60), status: 400 });
    }
  });
});
