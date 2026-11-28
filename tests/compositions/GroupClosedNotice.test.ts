import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { createGateway } from "@mit-sdg/sync-engine/boundary";
import { createHttpHandler } from "@mit-sdg/sync-engine-http/handler";
import { MongoClient, type Db } from "mongodb";
import { assembleApplication } from "../../src/assembly.ts";
import { policy } from "../../src/http.ts";
import { deliverPendingNotices } from "../../src/noticeOutbox.ts";

// The owner closing a group notifies its other members and pending invitees, through the real
// HTTP handler, the Grouping notice events, the delivery worker, and Notifying.

const configuredUrl = process.env.MONGODB_URL;
if (!configuredUrl) throw new Error("MONGODB_URL is required for group-closed notice tests.");
const testUrl = new URL(configuredUrl);
testUrl.pathname = "/opentime_group_closed_test";
const client = new MongoClient(testUrl.toString());
let db: Db;
const origin = "http://127.0.0.1:5173";
type Api = ReturnType<typeof handler>;
type Notice = { notice: string; message: string; destination: string; readAt: string | null };

async function reset() {
  if (db.databaseName !== "opentime_group_closed_test") throw new Error("Refusing to reset another database.");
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

async function inbox(api: Api, cookie: string) {
  return ((await (await api(post("/notices/list", {}, cookie))).json()) as { notices: Notice[] }).notices;
}

const deliver = () => deliverPendingNotices(db, assembleApplication(db).concepts.Notifying);

/** Movie crew: walker and eli are members, noah is invited (pending), ava declined, max left, sam was removed. */
async function movieCrew(api: Api) {
  const people = Object.fromEntries(await Promise.all(
    ["john", "walker", "eli", "noah", "ava", "max", "sam", "outsider"].map(async (name) => [name, await account(api, name)] as const),
  )) as Record<string, string>;
  const { group } = (await (await api(post("/groups/create", { name: "Movie crew" }, people.john))).json()) as { group: string };
  for (const name of ["walker", "eli", "noah", "ava", "max", "sam"]) {
    expect((await api(post("/groups/invite", { group, username: name }, people.john))).status).toBe(200);
  }
  for (const name of ["walker", "eli", "max", "sam"]) await api(post("/groups/accept", { group }, people[name]));
  await api(post("/groups/decline", { group }, people.ava));
  await api(post("/groups/leave", { group }, people.max));
  await api(post("/groups/remove", { group, username: "sam" }, people.john));
  await deliver();
  await Promise.all(Object.values(people).map((cookie) => api(post("/notices/mark-all-read", {}, cookie))));
  return { group, people };
}

async function closureNotices(api: Api, cookie: string) {
  return (await inbox(api, cookie)).filter((item) => item.message.includes("was closed"));
}

describe("Notify when a group is closed", () => {
  beforeAll(async () => { await client.connect(); db = client.db(); });
  beforeEach(reset);
  afterAll(async () => { await reset(); await client.close(); });

  test("current members and pending invitees are told; the owner and former members are not", async () => {
    const api = handler();
    const { group, people } = await movieCrew(api);
    expect((await api(post("/groups/close", { group }, people.john))).status).toBe(200);
    await deliver();
    for (const name of ["walker", "eli"]) {
      expect(await closureNotices(api, people[name]!)).toEqual([expect.objectContaining({
        message: "Movie crew was closed by its owner", destination: `/groups/${group}`, readAt: null,
      })]);
    }
    expect(await closureNotices(api, people.noah!)).toEqual([expect.objectContaining({
      message: "Movie crew was closed, so its invitation no longer applies", destination: `/groups/${group}`,
    })]);
    for (const name of ["john", "ava", "max", "sam", "outsider"]) {
      expect({ name, notices: await closureNotices(api, people[name]!) }).toEqual({ name, notices: [] });
    }
  });

  test("only the owner's explicit close notifies: a refused close changes nothing and sends nothing", async () => {
    const api = handler();
    const { group, people } = await movieCrew(api);
    expect((await api(post("/groups/close", { group }, people.walker))).status).toBe(403);
    expect((await api(post("/groups/close", { group }, people.outsider))).status).toBe(403);
    await deliver();
    expect(await closureNotices(api, people.eli!)).toEqual([]);
    const visible = ((await (await api(post("/groups/list", {}, people.eli))).json()) as { groups: { group: string }[] }).groups;
    expect(visible.map((item) => item.group)).toContain(group);
  });

  test("closing again is refused and never duplicates the notice, even if delivery runs repeatedly", async () => {
    const api = handler();
    const { group, people } = await movieCrew(api);
    await api(post("/groups/close", { group }, people.john));
    expect((await api(post("/groups/close", { group }, people.john))).status).toBe(403);
    await deliver();
    await deliver();
    expect(await closureNotices(api, people.walker!)).toHaveLength(1);
    expect(await closureNotices(api, people.noah!)).toHaveLength(1);
  });

  test("closing a group with only its owner sends no notices", async () => {
    const api = handler();
    const john = await account(api, "john");
    const { group } = (await (await api(post("/groups/create", { name: "Solo" }, john))).json()) as { group: string };
    expect((await api(post("/groups/close", { group }, john))).status).toBe(200);
    const stored = await db.collection<{ _id: string; pendingNotices?: unknown[] }>("grouping.groups").findOne({ _id: group });
    expect(stored?.pendingNotices ?? []).toEqual([]);
  });

  test("the closed group leaves everyone's list, and the notice remains as the record", async () => {
    const api = handler();
    const { group, people } = await movieCrew(api);
    await api(post("/groups/close", { group }, people.john));
    await deliver();
    for (const name of ["walker", "noah"]) {
      const visible = ((await (await api(post("/groups/list", {}, people[name]))).json()) as { groups: { group: string }[] }).groups;
      expect(visible.map((item) => item.group)).not.toContain(group);
      expect(await closureNotices(api, people[name]!)).toHaveLength(1);
    }
  });
});
