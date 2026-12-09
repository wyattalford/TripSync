# OpenTime

OpenTime helps friends find shared free time and turn it into confirmed plans, while keeping individual schedules private and participation voluntary.

**MIT 6.1040 Software Design · Fall 2026** · [Team](team.md)

## Final project

- **App:** [opentime.mit-sdg.dev](https://opentime.mit-sdg.dev/)
- **Project report:** [Turning “We Should Hang Out” into a Plan](project-report.md)
- **User studies:** [Tasks](user-study/task-list.md), [study 1](user-study/study-report-1.md), [study 2](user-study/study-report-2.md), and [findings and improvements](user-study/summary-of-lessons.md)
- **Walkthrough:** [Narrated Beta video](https://drive.google.com/file/d/1QykulAX4Rn33zOQ8muzshFdjY7_S1veM/view?usp=sharing), recorded before the final study-driven improvements

Two user studies motivated repeating weekly free time and a shared-availability calendar inside gathering proposals and edits. The [report](project-report.md#what-two-users-changed-about-the-app) connects those observations to the implementation; the [development plan](design/development-plan.md#18-december-8-final-repository-review) records final validation and release status.

## Features

Built with Vue/Vite, the course Sync Engine and HTTP adapter, and MongoDB. All seven designed concepts are implemented: Authenticating, Grouping, AvailabilitySharing, Gathering, Notifying, Reminding, and Contacting.

- **Accounts and groups:** register, sign in, create and rename groups, invite by username or join link, search/remove members, leave, and close groups. Membership requires explicit consent; sessions last 30 minutes.
- **Free time:** drag or enter dated openings, repeat weekly on selected days until an end date, and share with chosen groups. Search full or selected-member overlaps without exposing individual schedules. Confirmed commitments are excluded from results.
- **Gatherings:** propose an activity, place, and time using shared-availability calendars; respond and confirm the accepted roster. Edits require fresh responses and reconfirmation. Pending invitees can join late; attendees can withdraw. A private warning flags plans outside your current openings.
- **Reminders:** linked in-app notices and optional verified email. Choose a default from 1 minute to 4 weeks, or up to three personal reminder times per gathering. Cards explain delivery status; email can be switched off independently.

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

Tests create and reset their own guarded test databases on the configured MongoDB server. After changing API contracts, run `bun run generate` before checking. `bun run preview` builds and serves the app and API together on port 3000.

**Validation:** all 286 tests, code/design/artifact/type checks, and the production build passed against a disposable standalone MongoDB. All 373 local documentation links resolve. The core journey and real email delivery were validated earlier; the latest suite covers repeating openings, calendar selection, and reminder settings. See the [development plan](design/development-plan.md#18-december-8-final-repository-review) for the dated final check results and the distinction between local checks and deployed validation.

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
