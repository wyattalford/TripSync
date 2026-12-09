# OpenTime: Development Plan

This plan builds OpenTime in vertical slices. Each checkpoint should be a deployed version that someone can use end to end, not a set of disconnected backend pieces. The order follows the core user journey: join a group, share openings, see overlaps, then turn an overlap into a confirmed gathering. We will conduct user testing at every development stage, use what we learn to guide the next stage, and complete a final round of end-to-end user testing before the final demo.

**November 18 scope decision:** The team agreed to target the entire [core user journey](core-user-journey.md) for the November 23 Alpha. This includes proposing and confirming a gathering, editing it into a new version, obtaining fresh responses and reconfirming, Noah's late acceptance, and the in-app notices needed for those steps. This moves part of Gathering and Notifying forward from the original Beta plan. The F4 submission must describe the behavior actually delivered.

**Current status (December 8):** both user studies are complete, their findings are documented, and PR #48’s study-driven improvements are deployed, as confirmed by Wyatt. The final report and repository polish are ready for review. Final code checks, all 286 tests, the production build, and 373 local links passed.

**Historical Beta status (December 1):** Beta implementation, deployment, the reviewed narrated recording, public browser and mobile phone testing, documentation, and F5 submission are complete, per Wyatt's team update. Only representative user testing remains. Later sections supersede this historical status; see Section 18 for the final repository review.

## 1. Timeline

| Date | Stage | What we expect to deliver |
| --- | --- | --- |
| Nov 16 | **F3: Concept design** | Final concept specifications and reactions, user journey, visual design study, design summary, and this plan. |
| Nov 18–19 | Setup and contracts | Adapt the course Sync Engine setup to this existing repository. Wire Bun, TypeScript, the matching Sync Engine HTTP adapter, MongoDB, and Vue/Vite. Agree on shared contracts and run one persisted UI-to-API slice plus a production preview. |
| Nov 20 | Membership and openings slice | Separate accounts can register and sign in, create and join a group, publish dated openings, and see only authorized common intervals. Begin deploying this integrated slice. |
| Nov 21 | First confirmation slice | John proposes from an overlap; Walker and Eli explicitly accept; Noah stays pending; John confirms the exact accepted roster. Stale rosters and conflicts cannot confirm. |
| Nov 22 | Full journey release candidate | Editing releases old commitments and creates a new version; invitees respond again; John reconfirms; Noah later accepts the confirmed version. The necessary in-app notices and Vue screens work. Freeze a reviewed commit for deployment and testing. |
| Nov 23 | **Checkpoint 1: Alpha** | A public deployed app demonstrating the complete core journey with real accounts and persistent data. Also deliver the previously planned sign-out, named and link-based group joins, opening revision/withdrawal, updated F3 designs and progress plan, and a narrated recording. Report any incomplete target honestly. |
| Dec 2 | **F5: Beta checkpoint, 11:59 p.m. ET** | Submit a deployed, functionally complete version with every designed concept and journey working, concept tests and README instructions, matching designs, an updated progress plan, and a narrated Beta recording. Complete member search/removal, group renaming, invite-all selection, the personal availability warning, and integration of Anthony's calendar fixes and Desire's reminders/email work. |
| Dec 3–7 | **F6: User testing and refinement** | At least three real friend groups use the complete app for planning. Schedule participants while finishing Beta. Observe hesitation and confusion between availability and commitment, fix the most important findings, and complete a final validation round. |
| Dec 9 | **Final demo** | UI polish, bug fixes, empty and error states, final documentation (README, updated design docs, testing report), and a rehearsed demo informed by the results of the final user-testing round. |

**Stretch goals** come from our ethical analysis and are attempted only after Beta is stable:

- Levels of willingness on openings, such as "would love to" versus "could be convinced" (Insight 3)
- Optional activity suggestions for an overlap (Insight 4)

Shareable group invitation links are part of the core Grouping design and are scheduled for Alpha. They require an account, but registration-free guest participation remains a possible future extension rather than an MVP commitment.

## 2. Team Responsibilities

Each person owns concepts from backend to frontend. The owner builds the concept, writes its tests, writes the reactions that change its state, and builds the screens for it. Authenticating and Notifying are the simplest concepts, so one person owns both. Each of the other three concepts has its own owner. Areas are paired so each one has a second person who reviews its pull requests.

| Member | Primary ownership | Reviews |
| --- | --- | --- |
| Varun | Grouping: group creation, individual invitations, shared join links, accepting and declining, leaving, removal, and closure. Owns membership screens and the membership checks other reactions rely on. Also owns the frontend shell (shared layout, navigation, and design system from the visual study). | Anthony |
| Anthony | AvailabilitySharing: the openings editor, publishing to groups, the overlap calculation (`_sharedWith` across members), and the group overlap view. | Varun |
| Wyatt | Gathering: proposals, versioning, accept/decline/confirm, withdraw/cancel, the conflict checks against confirmed gatherings, and the gathering detail page. Also owns deployment and the database. | Desire |
| Desire | Authenticating and Notifying: registration, sign-in/sign-out, request authentication, the notice inbox, and all notification reactions. For Beta, also Reminding and Contacting: reminder times, verified email, the reminder worker, and the Settings page. Also coordinates user testing. | Wyatt |
| Everyone | Integration testing at each checkpoint, user testing sessions, documentation, and the final demo. | — |

**Working agreement for the build:**

- We meet weekly with our mentor during Wednesday lecture time and post a short async update in the team chat twice a week.
- Every change goes through a pull request with one reviewer.
- A checkpoint branch is frozen the evening before each deadline so we can test the deployed version together.
- At every development stage, we test the current user-facing slice with representative users, record what we learn, and use the highest-priority findings to plan the next stage. We also conduct a final end-to-end user test after the last fixes and before the final demo.

## 3. Alpha Execution and Evidence

**Architecture and contracts.** The backend uses Sync Engine for concepts and reactions, its matching HTTP adapter for `/api`, and MongoDB for each concept's persistent state. The frontend uses Vue and Vite with the generated typed API client. Convert the existing specifications into Sync Engine's expected design files without losing the readable [concept design](concept-design.md). Before parallel implementation, agree on opaque IDs, request and response shapes, session transport, error codes, and absolute time representation. Regenerate contracts and run design checks after every interface change. Concepts do not read one another's state; reactions authenticate each request, check roles, and coordinate them. Internal queries do not become public endpoints.

**First working path.** The first slice must send a real request from Vue through the Sync Engine HTTP boundary, persist a record in MongoDB, return a typed response, and show it without a manual page reload. Build the next slices through the same path: authentication and membership; private openings and server-computed overlap with partial-group suggestions when no complete-group time exists; proposal, responses, and confirmation; edit, fresh responses, reconfirmation, and late acceptance; then notices and polish. The Vue navigation should follow user tasks rather than expose the backend concept structure. Every slice includes loading, empty, success, and actionable error states.

**Gathering integrity.** Alpha checks the displayed version, exact accepted roster, and conflicting commitments before a conditional update to one gathering document. A single app process serializes these changes; cross-instance concurrency remains a documented limitation for future hardening. Test competing confirmations in the supported Alpha setup. Editing a confirmed gathering releases old commitments and requires fresh acceptance of its new version. Accepting a current confirmed version before it starts joins the roster only if the conflict check succeeds.

**Checks.** Run Sync Engine design and application checks, generated-artifact checks, TypeScript checks, Vue build, and focused concept tests after each slice. Set up test state through concept actions. Exercise the John/Walker/Eli/Noah flow through the UI with separate accounts and real persistence. Verify a pending group invitee cannot view overlaps, another member cannot retrieve private openings, an absent opening prevents a full-group overlap, silence remains pending, an outsider cannot read gathering details, stale version or roster requests fail, and adjacent and expired intervals behave as specified. Check that confirmation removes committed time from overlap and editing releases it. Save results and describe any gaps.

## 4. Key Risks and Mitigations

| Risk | Why it matters | Mitigation | Fallback |
| --- | --- | --- | --- |
| **The full journey is too complex to finish by Alpha** | Versioning, fresh acceptance, confirmation, late joins, notices, and conflict checks interact, while F4 is due November 23. | Build and deploy the vertical slices above; pair on cross-concept reactions; target a reviewed release candidate on November 22. | If the team changes scope, update the concept design, reactions, user journey, design summary, and this plan to match the real behavior, then report the limitation in the recording and submission. Do not simulate a completed journey. |
| **Concurrent confirmations create conflicting attendance** | Two organizers could read the same availability and both confirm a shared attendee. | Alpha serializes Gathering changes within one app process and uses conditional single-document writes; test competing confirmations in that setup. | Keep the supported deployment to one app process. Cross-instance guarantees remain future hardening rather than an unfinished Beta task. |
| **Deployment access or packaging delays** | F4 requires a public URL and a successful local run does not prove the deployed app works. | Verify platform access early, test production preview, deploy an integrated slice before the final day, and smoke-test the release commit. | If access is missing, contact course staff promptly and record the blocker; local-only is not considered deployed. |
| **Overlaps reveal people's private openings** | Our privacy commitment ([ethical analysis](problem-framing.md#ethical-analysis)) is that members see only shared overlaps, never someone's individual openings. Computing overlaps in the browser from raw openings would break this. | Compute overlaps only on the server, inside the reaction that checks group membership. Responses contain aggregate intervals and, for partial suggestions, unavailable members' names; they never contain raw openings. Add tests checking that no other member's opening appears in any response. | Limit overlap searches to a single selected day and use a simple server-side list view. Defer longer-range searches and interactive calendar views. Keep the same membership checks and return only overlap intervals. No fallback exposes other users' raw openings. |
| **We can't test the core idea with real groups** | OpenTime only works when several people in the same group keep their openings up to date. Testing with individuals won't tell us whether the app actually helps friends meet, which is the main assumption our problem framing says we must test. | Recruit three real friend groups before Beta, such as a dorm floor, a sports team, and a study group. In the first session, have each group add a week of openings together so the app isn't empty. | Run moderated sessions in which team members play the other group members, and report this limitation honestly in the testing results. |

## 5. Priority Order If Time Runs Short

When we have to cut scope, we protect the core journey and cut in this order, first item first:

1. Stretch goals: willingness levels and activity suggestions.
2. Richer calendar interaction and longer-range overlap searches. Instead, retain a simple view for a selected day.
3. Additional Grouping and Gathering controls outside the core journey, after the previously promised Alpha flows are reviewed explicitly with the team.
4. Visual polish beyond the design study's typography, color, and layout basics.

We protect consensual membership, private openings, server-computed overlaps, explicit version-aware acceptance and confirmation, and the notices needed for the Alpha journey. Remaining notice triggers for later actions are in Beta unless those actions move forward.

If we adopt a fallback, we update the affected concept specifications, reactions, user journey, and design summary to describe the behavior we will actually deliver.

## 6. Progress on November 18

The Bun, Sync Engine, HTTP adapter, MongoDB, and Vue/Vite foundation is running locally. Authenticating is the first implemented concept: registration, sign-in, current-account lookup, and sign-out work through the Vue UI, generated HTTP client, Sync Engine composition, and persistent MongoDB state. Browser sessions use the documented HttpOnly cookie. The design and generated-contract checks, TypeScript checks, Vue build, three account integration tests, and a browser sign-in/reload/sign-out walkthrough passed. The browser walkthrough used a disposable account in the guarded test database, which the test suite cleared afterward.

The Grouping slice provided authenticated creation, named invitations, acceptance and decline, explicit link joining, member departure, owner removal and closure, and a requester-scoped group list. Integration tests exercised membership transitions and link reuse after removal. AvailabilitySharing provided private dated openings, selected-group publication, revision, withdrawal, and member-only full-group overlap search. The initial design used exact purpose matching; on November 19 the team simplified openings to purpose-free availability and moved purpose to Gathering proposals. Search duration remains in minutes, one owner's openings cannot overlap, and confirmed commitments mask overlap results. Tests cover privacy, concurrent creation, revision, withdrawal, and revoked membership.

## 7. November 19 progress (historical)

This section records the November 19 implementation state. The transaction plan and unfinished items below were superseded by the November 22 database decision and the current status in Section 8.

The Gathering actions are implemented locally: current group members can be invited initially or later, proposals preserve the organizer's acceptance and others' pending responses, invitees can accept or decline, and the organizer confirms the exact accepted roster. Editing preserves past versions, releases old commitments, and requires fresh responses before reconfirmation. A late acceptance joins a confirmed gathering immediately. Accepted invitees can withdraw and organizers can cancel; the last non-organizer withdrawal closes a confirmed gathering when no response remains pending. Confirmed attendee intervals mask group overlaps. Shared MongoDB transaction writes serialize conflicting confirmations and late joins. The Notifying inbox and notices for group invitations and all Gathering actions are implemented locally. Each domain action commits an outbox event with its state change; a worker retries delivery, and recipient plus source key deduplicates notices. Local MongoDB runs as an authenticated single-node replica set. The hosted 6.1040 Apps MongoDB transaction capability has not yet been verified.

Overlap reads now use a single MongoDB snapshot for membership, shared openings, commitments, and display names. A failed snapshot produces a retry error. When no full-group interval exists, search suggests intervals for the largest available subset of at least two members and names unavailable members. Integration tests cover partial and full-group results and a concurrent opening withdrawal during a snapshot read. A browser walkthrough verified four disposable users joining one group; the remainder of their gathering journey still needs a UI walkthrough.

The deployment preflight now checks snapshot transaction support before the backend starts. The local production preview builds and serves `/health`, the home page, and gathering deep links. The team created the `opentime` app in 6.1040 Apps and configured its MongoDB connection variable, but the platform still shows "Not deployed"; hosted transaction support and a release have not yet been verified. `PUBLIC_ORIGIN` was added in platform settings; its saved value still needs checking against the public app URL.

On November 19, the design form check, Sync Engine application and generated-artifact checks, backend and Vue type checks, and production build passed. All 22 MongoDB-backed tests passed, including full and partial overlap, privacy, the four-person confirmation flow, edit and fresh responses, reconfirmation, late acceptance, notices, and conflicting commitments. A local production smoke check returned HTTP 200 for `/health`, `/`, and a gathering deep link. This evidence covers the backend boundary and production serving; it does not replace a four-person browser walkthrough or a deployed smoke test. The personal warning for a confirmed gathering outside someone's revised openings is deferred until after Alpha by team decision.

The overlap screen now clears its results when group, range, or duration changes, so an old interval cannot be proposed against different search criteria.

## 8. Alpha release status

On November 22, merged `main` at `ac7d22e` passed 147 tests against a disposable standalone MongoDB, Sync Engine and design checks, backend and Vue type checks, and the production build. The tests include selected-member search, privacy and membership boundaries, versioned confirmation, notices, and conflict checks.

A local four-person browser walkthrough verified the full John/Walker/Eli/Noah journey: group invitations, shared openings, selected-member overlap, a proposal, confirmation with Noah pending, editing with an explicit release warning, fresh responses, reconfirmation without Eli, Noah's late acceptance, and John's linked notice. After PR #21 merged, a separate local browser check verified that the combined shared calendar showed John and Walker's Friday interval and carried Walker into a correctly timed proposal. The hourglass header mark and favicon were visually inspected locally. These checks do not establish that the new commit works on the public deployment.

The `opentime` app is deployed and its public `/health` returned HTTP 200 with `{"status":"ok"}` before these pending changes. Before submission, review and deploy the updated commit, repeat the core journey and phone-width check on the public build, conduct representative user testing and fix blockers, then record the narrated F4 walkthrough. Link the recording in the README and submit it with the public URL and deployed commit SHA. Confirm the saved `PUBLIC_ORIGIN` is exactly `https://opentime.mit-sdg.dev`.

## 9. November 22 Alpha database decision

The course MongoDB does not support transactions. Alpha now uses conditional single-document writes and serializes Gathering changes within one app process. Grouping and Gathering keep pending notice events in their own documents for retry; overlap and calendar reads are sequential and may become stale during a concurrent change. This preserves the ordinary core journey on standalone MongoDB, but multiple app instances cannot guarantee exclusion of simultaneous conflicting commitments. Cross-instance guarantees remain future hardening; the supported Beta deployment retains one app process. This update supersedes the transaction and snapshot requirements described in the November 19 progress record above.

## 10. Beta progress: accounts, notifications, and reminders (Desire)

Since F4, accounts and notifications were hardened and reminders were added:

- **Authenticating:** usernames are case-insensitive, passwords need at least 8 characters, and the sign-in screen has inline errors and password visibility. A session that ends mid-use (expiry or signing out elsewhere) returns the person to sign-in with "You were signed out."
- **Notifying:** "mark all as read", a notice to members and pending invitees when the owner closes a group, stricter destinations, and a redesigned inbox showing which group or gathering each notice concerns. The header shows the unread count.
- **Reminding (new concept):** each person chooses a reminder time from 1 minute to 24 hours (1 hour by default) under Settings. Every confirmed gathering they attend produces one reminder per version, in the app and by email. Edits produce a fresh reminder; cancelled, withdrawn, proposed, and already-started gatherings produce none.
- **Contacting (new concept):** email is used only after the person enters a six-digit code sent to the address. They can turn email reminders off or remove the address. Email goes through a free provider (Resend or Brevo); without one configured, emails are printed to the server log.

Tests cover both new concepts, the reminder worker with a controlled clock, the email sender with a fake provider, the settings endpoints over HTTP, and the settings form logic. A local browser walkthrough added and verified an email and received an in-app and email reminder for a gathering confirmed 20 minutes ahead.

**November 29 update:** production Brevo configuration and inbox delivery are now verified; see Section 11. Longer sessions for user testing (the 30-minute fixed session interrupts testers), notices for group joins and removals, clearer notice wording with names, and optional phone push notifications remain candidates for prioritization. User testing for F6 needs participants scheduled now.

## 11. November 29 Beta completion and release plan

The F5 assignment moves the Beta deadline to **Wednesday, December 2 at 11:59 p.m. ET**. It requires a functionally complete deployed app, all designed concepts and journeys, concept tests with README instructions, matching F3 designs, an updated progress plan, and a narrated Beta recording. The submitted commit must match the deployed app. F6 user testing is due December 7 and F7 remains December 9.

With Wyatt's approval, the Beta completion work for Varun's issues #24 (searchable roster and selected-member removal) and #28 (owner-only rename), Wyatt's #29 (select all proposal invitees), and the previously deferred personal availability warning is merged and deployed. Group IDs, membership, and join URLs survive renaming. Removal uses existing individual requests, shows names before confirmation, and reports partial completion if a request fails. Invite-all selects current members other than the organizer; individual adjustments and selected-calendar handoffs remain available.

The private `reviewNeeded` flag is computed in Sync Engine from authorized Gathering results and the requester's own AvailabilitySharing query. Future confirmed attendees see the warning if the union of their openings does not cover the gathering. Sharing audiences do not affect personal coverage. No other user's openings are returned, and attendance never changes automatically.

Validation on November 29: all **216 tests passed** on disposable standalone MongoDB. Sync Engine, generated-artifact, design, backend/Vue type checks and production build passed. Focused regressions cover rename permissions and preserved join URLs, adjacent opening coverage, missing intervals, requester privacy, both gathering views, and unchanged confirmed attendance. A local browser check exercised rename, search and selected removal, updated membership counts, invite-all selection/clearing, and covered versus uncovered confirmed plans. The roster and proposal layouts were inspected at 390-pixel width.

Anthony's PR #32 is merged in `main` at `1768c2c` and integrated into the deployed Beta. It highlights today in both calendars, simplifies opening drafts and shared-time filters, clears global messages after five seconds or a section change, and checks current group membership before loading rosters. Group notice navigation refreshes groups without trying to refresh unrelated gathering rosters. The Beta preserves those changes and uses the same select-all divider styling in proposals. Desire's issues #26 and #30 and the Contacting/Reminding concepts are also merged.

Email scope was clarified on November 29: email and email reminders remain optional. Signup offers an address and a reminder preference, then leads to code confirmation in Settings. All app features remain available without confirmation; only email reminder delivery requires a confirmed address and the preference on. The toggle works during pending confirmation and after verification. Turning it off cancels queued unsent reminder emails, and removing the address cancels unsent email. Tests and a local browser check cover signup with and without email, confirmation, opt-in/out, and persistence after reload.

**Public release validation, November 29:** PR #33 was merged, and the public app was tested at commit [42d157d46d522d5c8179db3aaade5cccb7dadde6](https://github.com/wyattalford/TripSync/commit/42d157d46d522d5c8179db3aaade5cccb7dadde6). Live API checks with isolated accounts passed the full John/Walker/Eli/Noah sequence, including confirmation with Noah pending, edit and fresh responses, reconfirmation without Eli, and Noah's late acceptance. Additional checks passed for full and selected-member overlap, calendar queries, private rosters and gathering details, stale-version and roster rejection, commitment masking, personal availability warnings without attendance changes, owner rename with a preserved join link, member removal, withdrawal, cancellation, group closure, persisted settings, in-app reminder generation, and mark-all-read. This records deployed API evidence. The Beta walkthrough is now reviewed. Wyatt subsequently confirmed the public browser walkthrough and mobile phone testing complete; representative user testing remains for F6.

**Live email gate passed:** the initial deployment printed emails to its logs. Production settings now use Brevo, and the corrected provider key is saved only in platform settings. The tester received a verification email, confirmed a fresh code through the live Settings page, and received the actual gathering reminder in their inbox. The reminder's activity, timezone, location, and gathering button rendered visibly in the supplied screenshot. Turning email off persisted after reload, while the second test still generated an in-app reminder; the tester confirmed the on/off results looked correct. Email reminders were restored to on. Both reminder test gatherings were canceled and their group closed. No API keys or verification codes are recorded here.

**December 1 release status:** the latest `main` commit, [`e64763d`](https://github.com/wyattalford/TripSync/commit/e64763d2184378ba54a0e33e2ccf49d644e0fe3c), is deployed. The [narrated Beta demonstration](https://drive.google.com/file/d/1QykulAX4Rn33zOQ8muzshFdjY7_S1veM/view?usp=sharing) is reviewed, working, accessible to course staff, and linked in the README. This status reflects Wyatt's release update. PR #34's shared group names on the personal free-time calendar are included. The README contains the app and recording links, concept-test instructions, deployment configuration, and updated design links. Sync Engine/artifact/design/type checks, the production build, and all 48 frontend tests passed on December 1; relative documentation links resolve. The full database-backed suite was last run on November 29.

**Beta completion confirmed, December 1:** Wyatt reports all Beta work complete, including the public browser walkthrough, mobile phone testing, deployment, reviewed recording, documentation, and Commons submission. Mobile validation is team-reported; the automated and browser checks above retain their original dates and scope.

**Remaining work: representative user testing (F6, due December 7).** Run sessions with at least three real friend groups December 3–7, record observations and limitations, and use the findings to guide any refinements and design updates before the December 9 final demo. Longer sessions, additional notices, wording improvements, and push delivery are optional candidates driven by those findings, not unfinished Beta commitments.

**Continuing deployment constraint:** retain one app process. MongoDB transactions remain unavailable, and cross-instance conflict guarantees remain a documented limitation. Repeat affected checks if implementation changes after user testing.

## 12. December 1 final live journey and link retest

The latest release, [`ca0a5ea`](https://github.com/wyattalford/TripSync/commit/ca0a5ea811b0e55d957003da49088e5f8fa8ab9a), is live and healthy. Fresh isolated API tests passed the full four-person journey, privacy and stale-request checks, commitment masking, availability warnings, group controls, settings persistence, and reminder generation. The release rollover briefly returned `APP_STARTING`; retrying after startup succeeded. The intervening release changes were documentation only.

Using the account with the verified test email, the browser retest created and shared Friday availability, opened full and selected-member overlap details, and verified that the proposal link carried the selected invitee and exact time. The organizer proposed to three invitees, confirmed with one still pending, edited 7–9:30 PM to 7:30–10 PM after the explicit release warning, received fresh acceptance/decline responses, reconfirmed, and followed the late-acceptance notice to the correct current gathering. Invitee responses were driven through the live API; organizer actions and link navigation were exercised in Chrome. Direct gathering reload, all section links, the home logo, and sign-out/sign-in worked. Opening a join link while signed out required sign-in and then an explicit join action; it did not automatically establish membership.

The link audit found no missing relative paths or heading anchors across the tracked Markdown documents: 300 relative links resolve, and 18 external URLs returned successfully. Sync Engine's 43 reaction references were treated as design references, with the design form check passing. The Beta video was playable and its sharing control showed anyone with the link can access without signing in.

Two requested reminder tests, **OpenTime final check — reminder 1** and **OpenTime final check — reminder 2**, generated in-app reminders with email enabled; no new email-delivery errors appeared on the final deployment. Wyatt confirmed receipt of both emails in the test inbox, including their distinct activity names, start times, EST timezone, and test-only location. This completes inbox delivery verification for the fresh pair. Test gatherings were canceled, test groups closed, and the temporary opening withdrawn. The verified email and enabled preference were preserved. No application fixes were needed. Representative user testing remains outstanding.

## 13. December 6 feedback: reminder times per gathering

Feedback noted that events differ in importance, so one reminder time for every gathering is too coarse. Reminding now keeps the Settings time as each person's default and lets them override it on any gathering's card: up to three times (for example a day and an hour before), no reminder, or back to the default. The choice is personal, can be made while a gathering is still proposed, and carries over when the organizer edits it. Only the organizer and invitees can set reminders for a gathering. When several chosen times fall due together, the person gets one reminder rather than a burst. Reminders sent before this change count as sent, so no one is reminded twice after the upgrade.

New concept, worker, endpoint, and frontend tests cover choosing, clearing, and resetting times, invalid times, authorization, carry-over across edits, and email delivery at chosen times. A local browser check set "1 day and 1 hour before" on a proposed gathering's card at desktop and phone widths.

## 14. December 6 feedback: longer reminder times

A second piece of feedback asked for reminders further ahead of important events. Reminder times, both the Settings default and per-gathering times, now range from 1 minute to 4 weeks (previously 24 hours). Custom times can be entered in minutes, hours, days, or weeks, the presets add "3 days" and "1 week", and long reminders read naturally ("starts in 2 weeks", "1 day 4 hours before"). The reminder worker now looks 4 weeks ahead. This supersedes the 24-hour limit described in section 10.

Tests cover the new limit at both ends (40320 minutes accepted, 40321 refused) for the default and per-gathering times, unit conversion and wording for days and weeks, and reminders delivered two weeks and three days ahead.

## 15. December 6 feedback: clearer selected-member search

User testing found that searching with selected members drew every time gray except those when everyone selected was free, while whole-group search uses gray only for filtered or past times and shades partial availability. A participant took the gray calendar for a bug. The team kept the privacy rule (selected-member results contain only common times, because per-member counts would reveal a selected person's schedule outside the requester's own free time) and changed the presentation: shared times use the "everyone available" teal, other times look empty, gray again means only filtered or past, a notice names who is included, and the legend matches whole-group search. The change is in the Vue calendar only; the endpoint and its response are unchanged. Frontend tests cover the filled range, the past and filter grays, minimum-duration filtering, clipping, and overlapping results, and a browser check confirmed the notice, legend, and colors.

## 16. December 6 user-study fixes in Desire's areas

From the summary of lessons, three further problems were clear, needed no change to an earlier design decision, and were fixed directly:

- **Reminder status (lesson 5).** Each upcoming gathering card now says whether and how its reminder will arrive: not until the plan is confirmed, only if the person joins a confirmed plan, or in Notifications with or without email. The reminder list endpoint also returns the person's own email state for this; Settings changes update the cards immediately.
- **Date pickers (lesson 9).** Clicking anywhere in a date or time field opens the browser's picker, in every form.
- **Drag selection (lesson 3).** Reproducing the participant's drag showed that dragging worked, but the selection vanished from the grid and the page jumped to the review form. A dragged selection now stays on the grid as a dashed "Not saved" block until it is saved or cancelled; the review-then-save step is unchanged.

Lessons 2, 4, 7, 8, and 10 remain open: they belong to teammates' screens or would change earlier design decisions (dated openings, the purpose field, and join links that reveal nothing before joining), so they need a team decision. Tests cover the delivery wording, the list endpoint's email state, the date-picker behavior, and draft blocks on the calendar; browser checks confirmed the status line and the dashed draft block replaced by the saved opening.

## 17. December 7: repeating free time and a calendar on the gathering forms

Meeting 5 made "Repeat on" the top change from user testing, since both participants entered a weekly routine one day at a time.

- **Repeating free time (lesson 4).** When creating free time, "Repeat weekly" adds days of the week and an "Until" date up to a year ahead. A new `AvailabilitySharing.createMany` action and `/openings/create-many` endpoint save every date in one change as ordinary dated openings, shared with the chosen groups after the usual membership check; dates that overlap an existing opening are skipped and listed. Openings stay dated, so availability never continues past the chosen date, and each date can still be changed on its own. Find a time needs no change, because repeated openings are ordinary openings in every week they cover.
- **Calendar on the gathering forms (lesson 7).** The proposal and edit forms now have a week calendar under the From and Until fields, so all three planning pages (My free time, Find a time, Gatherings) show a calendar. Dragging fills the fields and typing moves the chosen block; the calendar keeps no time of its own, so they cannot disagree. It shades only times when the organizer and all chosen invitees are free, through the existing selected-member search, so it reveals nothing beyond Find a time.

Repeating gatherings were considered and left out: each date would need its own responses and confirmation, a larger change to Gathering than the code freeze allows. Tests cover the new action (including the one-year limit, skipped dates, and concurrent repeats), the endpoint and its membership check, and date expansion across days, overnight openings, and the yearly limit. Browser checks confirmed saving four weekly openings and picking a time on the gathering calendar, which shaded the shared hours and stayed in sync with the fields.

## 18. December 8 final repository review

The two user studies are complete and documented in the [task list](../user-study/task-list.md), [study reports](../user-study/study-report-1.md), [second report](../user-study/study-report-2.md), and [summary of lessons](../user-study/summary-of-lessons.md). This supersedes earlier entries that say representative user testing remains outstanding. The [final report](../project-report.md) presents the problem, changing design choices, implementation, study observations, and resulting improvements for readers outside the course.

PR #48 implemented the required tangible study-driven improvements: repeating weekly availability as finite dated openings (lesson 4) and a shared-time calendar inside proposal/edit forms (lesson 7). Other changes clarified selected-member search, visible draft selection, and reminder delivery/settings. These implementation changes do not establish that the usability problems are eliminated: no follow-up participant study has been reported. Attendance wording, group rename discoverability, join previews, redundant purpose/activity wording, and inline feedback remain documented opportunities rather than claimed fixes.

The repository review promoted the report and study evidence in the README, removed stale Beta-only status, corrected the Study 1 link label, and tightened both study reports to the requested length. No individual reflection was authored in the team repo; each member submits their own reflection from their personal repository.

**Validation, December 8:** all 286 tests passed against a separate disposable standalone MongoDB, with no failures. Sync Engine/application, generated-artifact, design, backend/Vue type checks, and the production build passed. All 373 relative documentation links and heading anchors resolve. The existing local database and production data were not used for this suite. These are local release checks, not a new post-study production journey or a follow-up user study.
