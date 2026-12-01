# OpenTime

OpenTime helps friends discover when invitations would be welcome and turn shared openings into confirmed plans, while keeping personal schedules private and participation voluntary.

**Course:** MIT 6.1040 Software Design, Fall 2026
**Team:** [Team members and working agreement](team.md)

## Current build

The repository has the Sync Engine, MongoDB, and Vue/Vite foundation. Users can register, sign in, restore a session after reload, and sign out. Usernames are case-insensitive, passwords need at least 8 characters, and if the session ends while the app is open (it expires after 30 minutes, or the person signed out elsewhere), the app returns to sign-in with "You were signed out." They can create groups, invite registered users by username, accept or decline invitations, and explicitly join through an owner-shared link. Owners can remove people or close a group; members can leave. Users can create purpose-free dated openings, share them with all current groups or a selected subset, revise or withdraw them, and view aggregate availability in the shared calendar. New groups are not added to an existing opening automatically. The calendar can show everyone or only selected members, filter by date and minimum duration, and carry a chosen interval and invitees into a proposal. Individual openings remain private; confirmed commitments are subtracted from shared availability. An organizer can propose a gathering with a purpose to current group members, invite more members, edit details into a new version, confirm the exact accepted roster, and cancel. Invitees can accept or decline; an accepted invitee can withdraw, and a pending invitee can join an already confirmed plan. Editing requires fresh responses and reconfirmation. An in-app inbox shows group invitation, group closure, and Gathering notices, with read state, destination links, and "mark all as read"; the header shows the unread count. Notification events are durable and retried after delivery failure. Under **Settings**, people choose how long before a confirmed gathering to be reminded (1 minute to 24 hours, 1 hour by default) and can add an email address, verified with a 6-digit code. Every attendee is reminded in the app; those with a verified address and email reminders on are also emailed.

[Generated API reference](generated/opentime.md) · [Beta release status and validation](design/development-plan.md#11-november-29-beta-completion-and-release-plan)

The OpenTime hourglass is a local SVG used in the header and as the browser icon: [hourglass.svg](frontend/public/hourglass.svg).

### Run locally

Install Bun 1.4.2 and Podman with Compose. Start the Podman machine if needed, then run from the repository root:

```sh
bun install
bun install --cwd frontend
cp .env.example .env
bun run dev
```

The Vue development server is at `http://127.0.0.1:5173`. The backend is at `http://127.0.0.1:3000`; `GET /health` returns `{"status":"ok"}` when MongoDB is reachable. The project's MongoDB container uses local port 27018 so it can run beside another project using 27017. `bun run db:up` starts the existing authenticated local replica set; the app also runs on standalone MongoDB, as provided by the course. `MONGODB_URL` names the database; production uses the platform-provided connection string and `client.db()`. Browser sessions use a Secure, HttpOnly, SameSite=Strict cookie. Set `PUBLIC_ORIGIN` to the exact browser origin in deployment settings.

To check the current project and run a production-style preview:

```sh
bun run generate
bun run check
bun run test
bun run preview
```

The preview serves built Vue files and `/api` from port 3000, with a fallback for Vue deep links. Tests use and reset only guarded `opentime_*_test` databases. `bun run db:down` stops the local MongoDB container without deleting its data.

### Tests

Start MongoDB first (`bun run db:up`, or `bun run dev` already does it), then run from the repository root:

| Command | What it runs |
| --- | --- |
| `bun run test` | Everything |
| `bun test tests/concepts` | Concept tests: each concept's actions and queries in isolation (Authenticating, Grouping, AvailabilitySharing, Gathering, Notifying, Contacting, Reminding) |
| `bun test tests/compositions` | System tests through the real HTTP handler, cookies, and MongoDB (sign-in and sessions, groups, openings, gatherings, notices, settings) |
| `bun test tests/frontend` | Frontend logic without a browser (forms, navigation, calendar, inbox, settings) |
| `bun test tests/reminders.test.ts tests/mailer.test.ts` | The reminder worker and email sending (no real emails are sent) |
| `bun test tests/concepts/Notifying.test.ts` | A single file |

### Email reminders

Reminders always appear in Notifications. To also send them by email, set these in `.env` locally and in the 6.1040 Apps settings for deployment. Never commit API keys.

| Setting | Value |
| --- | --- |
| `EMAIL_PROVIDER` | `console` (default: prints emails to the terminal), `resend`, or `brevo` |
| `EMAIL_API_KEY` | The provider's API key |
| `EMAIL_FROM` | Sender address. Resend without a verified domain must use `onboarding@resend.dev`, and then only delivers to the Resend account owner's own address; Brevo accepts any sender address verified in Brevo. |
| `EMAIL_FROM_NAME` | `OpenTime` |

People add and verify their address under **Settings** (gear icon). Delivery failures are retried with backoff and logged as "Email delivery will retry".

### Beta completion work

[Watch the narrated Beta user journey](https://drive.google.com/file/d/1QykulAX4Rn33zOQ8muzshFdjY7_S1veM/view?usp=sharing)

The Beta adds searchable member lists under **Members and group details**, owner-selected member removal, owner-only group renaming, and **Select all current members** when proposing a gathering. Renaming preserves the group ID and join link. Removing multiple members uses individual authorized requests and reports partial progress if one fails. Existing username removal remains available to revoke pending invitations.

Confirmed attendees also see a private **Outside your current openings** hint when a future gathering is not fully covered by their own openings. Private openings and adjacent intervals count as coverage. The hint does not change attendance; each person can keep their commitment, update free time, or explicitly withdraw (organizers can edit or cancel).

Email remains optional. Signup can collect an address and an email-reminder preference, then open Settings to confirm the six-digit code. You can use the app without an address or while confirmation is pending. Settings can enable or disable email reminders before or after confirmation; reminders are emailed only to a confirmed address with the preference on. Turning the preference off cancels unsent queued reminder emails, while confirmation emails remain available. Removing the address cancels unsent emails; messages already in flight cannot be recalled.

Today is highlighted in both calendars, opening drafts and shared-time filters have clearer layouts, global status messages clear after five seconds or navigation, and roster/notice navigation checks current membership. The proposal invite-all control uses the same divider styling as opening sharing.

On November 29, these changes passed all 216 tests against disposable standalone MongoDB, design and generated-artifact checks, backend and Vue type checks, and the production build. A local browser check verified rename, member search/removal, invite-all selection/clearing, and the difference between covered and uncovered confirmed plans. The roster and proposal layouts were inspected at 390-pixel width.

The public Beta at [opentime.mit-sdg.dev](https://opentime.mit-sdg.dev/) was tested on November 29 using deployed commit [42d157d46d522d5c8179db3aaade5cccb7dadde6](https://github.com/wyattalford/TripSync/commit/42d157d46d522d5c8179db3aaade5cccb7dadde6). Isolated live API accounts exercised the four-person core journey: group invitations, purpose-free openings, full and selected-member overlap, calendar queries, exact-roster confirmation with Noah pending, editing and fresh responses, reconfirmation, and Noah's late acceptance. Checks also passed for privacy, stale-version rejection, commitment masking, personal availability warnings, owner rename and removal, withdrawal/cancellation, group closure, settings persistence, in-app reminders, and marking notices read. These API checks do not replace a complete browser walkthrough or representative user testing.

Production Brevo settings are configured. A live browser check and inbox confirmation verified delivery of a verification code, successful address confirmation, and a real gathering reminder. Turning email off persisted after reload and preserved in-app reminders; the tester confirmed the reminder arrived with email on and the off case behaved correctly. Email reminders were restored to on, both reminder test gatherings were canceled, and their test group was closed. No credentials or verification codes belong in the repository.

Before F5 (December 2, 11:59 p.m. ET): complete a public browser walkthrough and phone-width check, and review the single-process Gathering deployment constraint. The [narrated Beta recording](https://drive.google.com/file/d/1QykulAX4Rn33zOQ8muzshFdjY7_S1veM/view?usp=sharing) is linked above; the Alpha recording below describes the earlier version. Submit the exact deployed commit URL, public app URL, and Beta recording link in Commons. If code changes before submission, redeploy and repeat the affected live checks. Schedule F6 participants while finishing the release.

### Alpha validation and release

[Watch the narrated Alpha user journey](https://drive.google.com/file/d/1GNy_hlNqsa6d0yTXKlV8FH6leV3036St/view?usp=sharing)

On November 22, the merged `main` branch passed 147 tests against a disposable standalone MongoDB, Sync Engine and design checks, backend and Vue type checks, and the production build. A local four-person browser walkthrough covered group invitations, purpose-free openings, selected-member search, proposal, confirmation, versioned editing, fresh responses, reconfirmation, late acceptance, and the organizer's notification.

### Deploy on 6.1040 Apps

The course platform deploys a GitHub commit. The `opentime` app is live at [opentime.mit-sdg.dev](https://opentime.mit-sdg.dev/). Its settings are:

| Setting | Value |
| --- | --- |
| Repository | `https://github.com/wyattalford/TripSync` |
| Branch | `main` is currently configured in 6.1040 Apps; deployment uses the exact chosen commit SHA |
| Runtime | Bun |
| Package directories | `.` and `frontend` |
| Build script | `build` |
| Start script | `start` |
| Port | `3000` |
| Health check | `/health` |

The platform MongoDB is configured to expose `MONGODB_URL`. Check that `PUBLIC_ORIGIN` equals the exact HTTPS origin, `https://opentime.mit-sdg.dev`, without a trailing slash. The platform supplies `HOST`, `PORT`, and `NODE_ENV`; do not copy local `.env` values into its settings. Alpha uses conditional document updates and a single-process Gathering change queue; it does not require MongoDB transactions. Concurrent changes across multiple app instances can still produce conflicting commitments. After each release, smoke-test sign-in, an opening, a gathering confirmation, notices, and a reload at the public URL.

## Pitch

[View the OpenTime pitch deck](https://docs.google.com/presentation/d/18HX2CHjc31JB2Bg-s9xxSwk-Zex411e68c8fTyNOnxk/edit?usp=sharing)

## Design Documents

- [Problem Framing](design/problem-framing.md) — Domain, stakeholders, bad situations, supporting evidence, comparables, solution sketch, and ethical analysis.
- [Concept Design](design/concept-design.md) — Concept specifications, essential reactions, design notes, and how the concepts work together.
- [Core User Journey](design/core-user-journey.md) — A narrative following a friend from a missed opportunity through proposing, revising, and confirming a gathering.
- [Development Plan](design/development-plan.md) — Checkpoint timeline, team responsibilities, and key risks with fallbacks.
- [Design Summary](design/design-summary.md) — A summary of how the concepts work together to solve the problem and address ethical concerns.
- [Visual Design Study](design/visual-design-study.md) — Two annotated slides establishing the app's typography, color, and layout.

## Mentor Meetings

[Meeting agendas and notes](mentor-meetings/)
