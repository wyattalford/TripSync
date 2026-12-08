# Design Summary

## The Problem

Friends can miss opportunities to spend time together even when they are willing and available. Someone must discover that an invitation would be welcome, propose concrete details, and establish who has committed. Group chats can leave these decisions scattered across messages, while an empty calendar does not necessarily communicate willingness to socialize. OpenTime aims to make shared willingness discoverable and help friends turn it into a definite plan without exposing their complete schedules.

## Concepts

- `Authenticating` identifies the account responsible for each request. `Grouping` maintains consensual group membership through individual invitations or shared join links. Reactions use identity and membership to control access.
- `AvailabilitySharing` lets users record free time without a purpose and publish it to all current groups or selected groups. A regular schedule can be entered once and repeated weekly on chosen days until a date up to a year ahead, saved as ordinary dated openings. One opening can serve several groups. Reactions calculate common intervals from current members' shared openings, excluding their confirmed commitments. Other members receive these overlaps rather than individual openings. A gathering gets its purpose when someone proposes it.
- `Gathering` turns a proposal into a confirmed arrangement. An organizer chooses invitees from the group, proposes an activity, time, and place, and confirms those who explicitly accept. Additional invitees can join a confirmed gathering by accepting its current details. Editing creates a new version requiring fresh acceptance and confirmation.
- `Notifying` provides an in-app inbox for invitations, group closure, responses, edits, confirmation, withdrawal, cancellation, and reminders. Reactions specify the recipients of each notice. Reading a notice does not establish acceptance or attendance.
- `Reminding` lets each person choose a default reminder time before confirmed gatherings, from 1 minute to 4 weeks (1 hour by default). Because events differ in importance, they can override it for one gathering with up to three times (such as a week, a day, and an hour before) or no reminder; the choice is personal and survives edits. Each gathering card says whether and how its reminder will arrive. It records each reminder so it is sent once per gathering version and time. Editing a gathering's time produces new reminders.
- `Contacting` reaches a person by email only after they prove they control the address with a six-digit code. They can turn email reminders off or remove the address at any time. Email uses a free provider. Everyone attending a confirmed gathering is reminded in the app; people with no email, an unverified address, or email turned off are reminded only there.

With the seven above concepts, OpenTime aims to reduce the likelihood of encountering the aforementioned bad situations by ensuring one's available times are communicated with others clearly and that tentative plans become gatherings. We will test this theory during user testing.

## Addressed Ethical Analysis Concerns

Our design responds to the following concerns from the [ethical analysis](problem-framing.md#ethical-analysis):

1. **Changing plans without overriding consent:** Participants can withdraw without giving a personal explanation, and affected people receive notices. Editing requires fresh acceptance of the revised details. If the last non-organizer attendee withdraws and no invitations remain pending, the confirmed gathering closes automatically.

2. **Privacy when sharing willingness:** Individual openings remain private to their owners. Authorized group members receive only calculated overlaps, with no details of conflicting gatherings. These aggregate results can still reveal some availability, especially in two-person groups, so privacy is limited rather than absolute. Email addresses are optional, never shown to other users, and used only for a person's own reminders; an address is used only after its owner enters the code sent to it, so OpenTime cannot be used to email someone who did not ask.

3. **Exclusion of people who do not adopt the app:** Group join links reduce individual invitation work, but joining and responding still require an account. A gathering URL identifies an event without granting membership or attendance rights. Nonuser participation remains unresolved and more of a stretch goal.

4. **Pressure to participate and uncertainty for organizers:** Openings do not count as acceptance, and silence remains pending. Explicit responses and withdrawal notices help organizers understand commitments without requiring public reliability ratings or explanations for declining. The app cannot prevent no-shows or guarantee that friends will cooperate.

## Unclear Issues

Beta adds searchable group rosters, owner-selected member removal, owner-only group renaming, and selection of all current group members for a proposal. Selecting invitees still requires their explicit acceptance. A private "Outside your current openings" hint helps each confirmed attendee notice a mismatch between their openings and a future commitment without changing attendance or exposing their schedule to anyone else.

- **Overlaps for selected members:** Members can search for a time with specific current group members. The requester is always included and must pick at least one other person. Results contain common intervals only. In a two-person search someone can infer the other person’s availability within their own shared time. The opening editor explains this before sharing. Results deliberately omit per-member counts, which would reveal a selected person's schedule outside the requester's own free time. User testing showed that drawing every other time gray made the calendar look broken, so it now marks times when everyone selected is free in the same teal as whole-group search, shows other times as empty, keeps gray for filtered or past times, and states above the calendar exactly who is included. We still need to observe whether people find the search useful.

- **Notification volume:** Larger groups may generate too many notices. Testing should establish which changes people need to see and whether notification preferences or batching would help. Beta lets people choose their default reminder time, set more, fewer, or no reminders for individual gatherings, and turn email reminders off; other notices stay in the app.

- **Email delivery:** Reminders are emailed through a free provider without a domain of our own, so some may land in spam, and some free senders only deliver to the account owner until a domain is verified. In-app reminders do not depend on email. We will ask testers whether the emails arrived and where.

- **Adoption and maintaining openings:** The benefit depends on friends keeping their openings current. Both study participants found entering a weekly routine tedious, so openings can now repeat on chosen days until a date up to a year ahead. We need to test whether the opportunities discovered justify that effort and whether nonusers become excluded. Willingness levels, activity suggestions, and guest participation remain possible extensions rather than prerequisites for the core workflow.
