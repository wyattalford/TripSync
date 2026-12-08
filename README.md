# OpenTime

OpenTime helps friends find shared free time and turn it into confirmed plans, while keeping individual schedules private and participation voluntary.

**MIT 6.1040 Software Design · Fall 2026** · [Team](team.md)

## Beta checkpoint

- **App:** [opentime.mit-sdg.dev](https://opentime.mit-sdg.dev/)
- **Video:** [Narrated Beta walkthrough](https://drive.google.com/file/d/1QykulAX4Rn33zOQ8muzshFdjY7_S1veM/view?usp=sharing)
- **Progress and validation:** [Development plan](design/development-plan.md#11-november-29-beta-completion-and-release-plan)
- **Deployed Beta commit:** [`ca0a5ea`](https://github.com/wyattalford/TripSync/commit/ca0a5ea811b0e55d957003da49088e5f8fa8ab9a) (December 1).

**Beta complete (December 1):** the latest release is deployed, the narrated video is reviewed and accessible, mobile phone testing is complete, and the F5 submission is complete. **Only representative user testing remains**, for F6 on December 7. This completion status reflects the team update from Wyatt.

## Features

Built with Vue/Vite, the course Sync Engine and HTTP adapter, and MongoDB. All seven designed concepts are implemented: Authenticating, Grouping, AvailabilitySharing, Gathering, Notifying, Reminding, and Contacting.

- **Accounts and groups:** sign in, create or rename groups, invite by username or join link, search members, remove selected members, leave, and close groups. Invitations require explicit acceptance. Sessions expire after 30 minutes.
- **Free time:** create purpose-free openings by dragging on the calendar (unsaved selections stay visible until saved) or entering exact times, repeat them weekly on chosen days until a date up to a year ahead, share with all current groups or a chosen subset, and revise or withdraw them. Calendars show shared group names on your own openings. Search everyone or selected members and carry a shared interval into a proposal; for selected members, the calendar shows only times when all of you are free and says so. Other people's individual openings stay private, and confirmed commitments are excluded from overlap results. Clicking any date or time field opens its picker.
- **Gatherings:** propose an activity, place, and time; pick the time by dragging on a week calendar under the form that shades when you and your invitees are all free; select invitees; accept or decline; and confirm the exact accepted roster. Edits require fresh responses and reconfirmation. Pending invitees can join a confirmed plan; attendees can withdraw and organizers can cancel. A private availability warning flags commitments outside your current openings without changing attendance.
- **Notifications and reminders:** linked notices, unread counts, and mark-all-read. Choose a default reminder from 1 minute to 4 weeks before a gathering (in minutes, hours, days, or weeks), and override it on any gathering's card with up to three times or no reminder. Each card also says whether and how you'll be reminded. Email is optional; add it at signup or in Settings, confirm a six-digit code, and toggle email reminders on or off. Unverified addresses receive no reminder emails; in-app reminders still work.

## Run locally

Install Bun 1.4.2 and Podman with Compose, start the Podman machine, then run:

```sh
bun install
bun install --cwd frontend
cp .env.example .env
bun run dev
```

Frontend: `http://127.0.0.1:5173`. Backend: `http://127.0.0.1:3000`; `/health` checks database connectivity. Local MongoDB uses port **27018**. `bun run db:up` starts the authenticated development replica set; `bun run db:down` stops it without deleting data. The app also supports standalone MongoDB, as used by the course platform.

## Tests and checks

Start MongoDB with `bun run db:up` and keep the local `.env` configuration. Run commands from the repository root:

| Command | Coverage |
| --- | --- |
| `bun run test` | All automated tests |
| `bun test tests/concepts` | Actions and queries of all seven concepts in isolation |
| `bun test tests/compositions` | HTTP, sessions, authorization, and cross-concept flows with MongoDB |
| `bun test tests/frontend` | Form, navigation, calendar, inbox, and settings logic |
| `bun test tests/reminders.test.ts tests/mailer.test.ts` | Reminder worker (default and per-gathering times) and fake email provider; no real emails |
| `bun run check && bun run check:design` | Sync Engine, generated artifacts, design, and backend/Vue types |
| `bun run build` | Production frontend build |

Tests reset only guarded `opentime_*_test` databases. After changing API contracts, run `bun run generate` before checking. `bun run preview` builds and serves the app and API together on port 3000.

**Evidence:** on December 2, 217 tests, design/artifact/type checks, and the build passed. Live API checks covered the complete four-person core journey, privacy, stale requests, commitment masking, availability warnings, group controls, and reminders. Local browser checks covered member controls, invite-all, warnings, and roster/proposal layouts at 390 pixels. Live browser and inbox checks confirmed email verification, actual reminder delivery, and email-off behavior. On December 2, the current code also passed checks, the production build, and all 49 frontend tests. Wyatt also confirmed that the public browser walkthrough and mobile phone testing are complete. A fresh live retest on December 1 passed the core journey using browser organizer actions and API-controlled invitee responses, notice/join/deep links, calendar-to-proposal handoff, and two reminder notifications with inbox receipt confirmed by Wyatt. All 300 relative documentation links resolved and all 18 external URLs returned successfully. The reviewed Beta walkthrough is linked above; representative user testing remains.

## Deployment and email

6.1040 Apps deploys an exact GitHub commit from `wyattalford/TripSync`:

| Setting | Value |
| --- | --- |
| Runtime | Bun (`bun@1.4.2` in package.json) |
| Package directories | `.` and `frontend`, one per line |
| Build / start scripts | `build` / `start` |
| Port / health check | `3000` / `/health` |
| Database | Platform MongoDB mapped to `MONGODB_URL` |
| Public origin | `PUBLIC_ORIGIN=https://opentime.mit-sdg.dev` (no trailing slash) |

The platform supplies `HOST`, `PORT`, and `NODE_ENV`. Sessions use Secure, HttpOnly, SameSite=Strict cookies. **Run one app process:** Gathering uses conditional document updates and an in-process change queue, without MongoDB transactions. Multiple app instances can still create conflicting commitments; overlap reads can become stale during concurrent changes.

Production email uses Brevo. Configure these in platform settings, or `.env` for local sending:

| Variable | Value |
| --- | --- |
| `EMAIL_PROVIDER` | `brevo`, `resend`, or `console` (default; logs instead of sending) |
| `EMAIL_API_KEY` | Provider key; never commit it |
| `EMAIL_FROM` | Provider-verified sender address |
| `EMAIL_FROM_NAME` | `OpenTime` |

Resend's unverified-domain test sender is restricted to the account owner's address. Email failures retry with backoff and appear in server logs. Turning email off cancels unsent queued reminder emails; removing the address cancels unsent emails. Messages already in flight cannot be recalled.

For subsequent releases, repeat affected checks for sign-in/reload, group membership, availability, gathering confirmation/editing, notices, and phone-width layouts.

## Design and project records

- [Problem framing and ethical analysis](design/problem-framing.md)
- [Concept design](design/concept-design.md) · [Generated API reference](generated/opentime.md)
- [Core user journey](design/core-user-journey.md)
- [Development plan](design/development-plan.md) · [Design summary](design/design-summary.md)
- [Visual design study](design/visual-design-study.md)
- [User study task list](user-study/task-list.md) · [Study report 1](user-study/study-report-1.md) · [Study 2 report](user-study/study-report-2.md) · [Summary of lessons](user-study/summary-of-lessons.md)
- [Mentor meetings](mentor-meetings/) · [Pitch deck](https://docs.google.com/presentation/d/18HX2CHjc31JB2Bg-s9xxSwk-Zex411e68c8fTyNOnxk/edit?usp=sharing)
- [Earlier Alpha recording](https://drive.google.com/file/d/1GNy_hlNqsa6d0yTXKlV8FH6leV3036St/view?usp=sharing)
