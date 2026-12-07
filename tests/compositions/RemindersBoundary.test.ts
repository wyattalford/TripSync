import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { createGateway } from "@mit-sdg/sync-engine/boundary";
import { createHttpHandler } from "@mit-sdg/sync-engine-http/handler";
import { MongoClient, type Db } from "mongodb";
import { assembleApplication } from "../../src/assembly.ts";
import { ContactingConcept } from "../../src/concepts/Contacting.ts";
import { policy } from "../../src/http.ts";

// Per-gathering reminder times through the real HTTP handler, cookies, compositions, and MongoDB.

const configuredUrl = process.env.MONGODB_URL;
if (!configuredUrl) throw new Error("MONGODB_URL is required for reminder boundary tests.");
const testUrl = new URL(configuredUrl);
testUrl.pathname = "/opentime_reminders_boundary_test";
const client = new MongoClient(testUrl.toString());
let db: Db;
const origin = "http://127.0.0.1:5173";
type Api = ReturnType<typeof handler>;

async function reset() {
  if (db.databaseName !== "opentime_reminders_boundary_test") throw new Error("Refusing to reset another database.");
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
  const { user } = (await (await api(post("/auth/register", { username, password: "safe password" }))).json()) as { user: string };
  const signedIn = await api(post("/auth/sign-in", { username, password: "safe password" }));
  return { user, cookie: signedIn.headers.get("set-cookie")!.split(";", 1)[0]! };
}

async function json(api: Api, path: string, body: Record<string, unknown>, cookie?: string) {
  const response = await api(post(path, body, cookie));
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
}

/** John proposes Film night to Walker; Eli is in the group but not invited; Ava is an outsider. */
async function filmNight(api: Api) {
  const john = await account(api, "john");
  const walker = await account(api, "walker");
  const eli = await account(api, "eli");
  const ava = await account(api, "ava");
  const { group } = (await (await api(post("/groups/create", { name: "Movie crew" }, john.cookie))).json()) as { group: string };
  for (const [name, member] of [["walker", walker], ["eli", eli]] as const) {
    await api(post("/groups/invite", { group, username: name }, john.cookie));
    await api(post("/groups/accept", { group }, member.cookie));
  }
  const start = new Date(Date.now() + 26 * 3_600_000).toISOString();
  const end = new Date(Date.now() + 28 * 3_600_000).toISOString();
  const proposed = await api(post("/gatherings/propose", {
    group, invitees: [walker.user], purpose: "movie", activity: "Film night", place: "Lounge", start, end,
  }, john.cookie));
  expect(proposed.status).toBe(200);
  const { gathering } = (await proposed.json()) as { gathering: string };
  return { gathering, john, walker, eli, ava };
}

describe("OpenTime per-gathering reminders at the system boundary", () => {
  beforeAll(async () => { await client.connect(); db = client.db(); });
  beforeEach(reset);
  afterAll(async () => { await reset(); await client.close(); });

  test("every reminder endpoint requires a session", async () => {
    const api = handler();
    for (const [path, body] of [
      ["/reminders/list", {}], ["/reminders/set", { gathering: "g", leadMinutes: [60] }], ["/reminders/reset", { gathering: "g" }],
    ] as const) {
      expect({ path, status: (await api(post(path, body))).status }).toEqual({ path, status: 401 });
    }
  });

  test("lists the default and no choices for a new account", async () => {
    const api = handler();
    const walker = await account(api, "walker");
    expect(await json(api, "/reminders/list", {}, walker.cookie)).toEqual({ status: 200, body: {
      defaultLeadMinutes: 60, choices: [], contact: { email: "", pendingEmail: "", emailReminders: true },
    } });
    await api(post("/settings/reminders", { leadMinutes: 15, timeZone: "UTC" }, walker.cookie));
    expect((await json(api, "/reminders/list", {}, walker.cookie)).body).toMatchObject({ defaultLeadMinutes: 15, choices: [] });
  });

  test("an invitee and the organizer each set their own times for the gathering, even before it is confirmed", async () => {
    const api = handler();
    const { gathering, john, walker } = await filmNight(api);
    expect(await json(api, "/reminders/set", { gathering, leadMinutes: [60, 1440] }, walker.cookie))
      .toEqual({ status: 200, body: { leadMinutes: [1440, 60] } });
    expect(await json(api, "/reminders/set", { gathering, leadMinutes: [] }, john.cookie))
      .toEqual({ status: 200, body: { leadMinutes: [] } });
    expect((await json(api, "/reminders/list", {}, walker.cookie)).body.choices).toEqual([{ gathering, leadMinutes: [1440, 60] }]);
    expect((await json(api, "/reminders/list", {}, john.cookie)).body.choices).toEqual([{ gathering, leadMinutes: [] }]);
  });

  test("people not invited to the gathering cannot set or reset its reminders", async () => {
    const api = handler();
    const { gathering, eli, ava } = await filmNight(api);
    for (const person of [eli, ava]) {
      expect((await api(post("/reminders/set", { gathering, leadMinutes: [60] }, person.cookie))).status).toBe(403);
      expect((await api(post("/reminders/reset", { gathering }, person.cookie))).status).toBe(403);
    }
    expect((await api(post("/reminders/set", { gathering: crypto.randomUUID(), leadMinutes: [60] }, eli.cookie))).status).toBe(403);
    expect((await json(api, "/reminders/list", {}, eli.cookie)).body.choices).toEqual([]);
  });

  test("refuses invalid times and malformed requests without changing the saved choice", async () => {
    const api = handler();
    const { gathering, walker } = await filmNight(api);
    await api(post("/reminders/set", { gathering, leadMinutes: [30] }, walker.cookie));
    for (const leadMinutes of [[5, 15, 30, 60], [0], [40321], [2.5], 60, ["60"], null]) {
      const status = (await api(post("/reminders/set", { gathering, leadMinutes }, walker.cookie))).status;
      expect({ leadMinutes, status }).toEqual({ leadMinutes, status: 400 });
    }
    expect((await json(api, "/reminders/list", {}, walker.cookie)).body.choices).toEqual([{ gathering, leadMinutes: [30] }]);
  });

  test("accepts times of days and weeks, up to 4 weeks, for the default and for a gathering", async () => {
    const api = handler();
    const { gathering, walker } = await filmNight(api);
    expect(await json(api, "/reminders/set", { gathering, leadMinutes: [3 * 1440, 40320, 10080] }, walker.cookie))
      .toEqual({ status: 200, body: { leadMinutes: [40320, 10080, 4320] } });
    expect((await api(post("/settings/reminders", { leadMinutes: 10080, timeZone: "UTC" }, walker.cookie))).status).toBe(200);
    expect((await json(api, "/reminders/list", {}, walker.cookie)).body.defaultLeadMinutes).toBe(10080);
    expect((await api(post("/settings/reminders", { leadMinutes: 40321, timeZone: "UTC" }, walker.cookie))).status).toBe(400);
  });

  test("the list reports the person's own email state, so cards can say whether reminders are emailed", async () => {
    const api = handler();
    const walker = await account(api, "walker");
    const eli = await account(api, "eli");
    await api(post("/settings/email/request", { email: "walker@example.com" }, walker.cookie));
    expect((await json(api, "/reminders/list", {}, walker.cookie)).body.contact)
      .toEqual({ email: "", pendingEmail: "walker@example.com", emailReminders: true });
    const { emails } = await new ContactingConcept(db)._pendingEmails({ now: new Date(Date.now() + 3_600_000) });
    const code = /(\d{6})$/.exec(emails.find((item) => item.to === "walker@example.com")!.subject)![1]!;
    await api(post("/settings/email/verify", { code }, walker.cookie));
    expect((await json(api, "/reminders/list", {}, walker.cookie)).body.contact)
      .toEqual({ email: "walker@example.com", pendingEmail: "", emailReminders: true });
    expect((await json(api, "/reminders/list", {}, eli.cookie)).body.contact).toEqual({ email: "", pendingEmail: "", emailReminders: true });
  });

  test("reset returns the gathering to the default", async () => {
    const api = handler();
    const { gathering, walker } = await filmNight(api);
    await api(post("/reminders/set", { gathering, leadMinutes: [] }, walker.cookie));
    expect(await json(api, "/reminders/reset", { gathering }, walker.cookie)).toEqual({ status: 200, body: { reset: true } });
    expect((await json(api, "/reminders/list", {}, walker.cookie)).body.choices).toEqual([]);
  });
});
