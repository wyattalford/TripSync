<!-- Generated from the OpenTime assembly. Do not edit. -->
<!-- Manifest producer: @mit-sdg/sync-engine@1.1.0; concept specification: sync-engine.concept-specification@1; renderer: @mit-sdg/sync-engine@1.1.0. -->

# OpenTime — assembled read-back

_Assembled by sync-engine from registered concepts and composition. Edit the concept_
_specifications and composition source, then regenerate this file._

## Concepts

### Authenticating

Defined in [Authenticating](../design/concepts/Authenticating.md), line 1.

#### Actions

- `register(username: String, password: String) : returns (user: User)`
  - Refuses `INVALID_CREDENTIALS`: Enter a username and a password of at least 8 characters.
  - Refuses `USERNAME_TAKEN`: That username is already registered.
- `signIn(username: String, password: String) : returns (session: Session, expiresAt: DateTime)`
  - Refuses `INVALID_CREDENTIALS`: The username or password is incorrect.
- `authenticate(session: Session) : returns (user: User)`
  - Refuses `UNKNOWN_SESSION`: This session is not active.
- `signOut(session: Session) : returns ()`
  - Refuses `UNKNOWN_SESSION`: This session is not active.

#### Queries

- `_exists(user: User) : one (exists: Flag)`
- `_byUsername(username: String) : optional (user: User)`
- `_username(user: User) : optional (username: String)`
- `_usernames(users: UserSet) : one (accounts: AccountLabels)`

#### Instances

- `Authenticating` — instance of `Authenticating` — [Application types](../design/types.md), line 14.

### AvailabilitySharing

Defined in [AvailabilitySharing](../design/concepts/AvailabilitySharing.md), line 1.

#### Actions

- `create(owner: User, start: DateTime, end: DateTime) : returns (opening: Opening)`
  - Refuses `INVALID_OPENING`: Enter a valid future-ending time range.
  - Refuses `OPENING_CONFLICT`: Your openings cannot overlap.
- `createMany(owner: User, ranges: OpeningRanges, audiences: Audiences) : returns (created: Number, skipped: OpeningRanges)`
  - Refuses `INVALID_OPENING`: Enter between 1 and 400 valid future time ranges within the next year.
- `publish(user: User, opening: Opening, audiences: Audiences) : returns ()`
  - Refuses `OPENING_NOT_FOUND`: This opening cannot be found.
  - Refuses `OPENING_FORBIDDEN`: You cannot change this opening.
- `shareRange(user: User, audiences: Audiences, from: DateTime, to: DateTime) : returns (updated: Number)`
  - Refuses `INVALID_OPENING`: Choose groups and a valid time range.
- `revise(user: User, opening: Opening, start: DateTime, end: DateTime, audiences: Audiences) : returns ()`
  - Refuses `OPENING_NOT_FOUND`: This opening cannot be found.
  - Refuses `OPENING_FORBIDDEN`: You cannot change this opening.
  - Refuses `INVALID_OPENING`: Change at least one detail of an active opening to a valid interval.
  - Refuses `OPENING_CONFLICT`: Your openings cannot overlap.
- `withdraw(user: User, opening: Opening) : returns ()`
  - Refuses `OPENING_NOT_FOUND`: This opening cannot be found.
  - Refuses `OPENING_FORBIDDEN`: You cannot change this opening.

#### Queries

- `_owned(user: User) : many (opening: Opening, start: DateTime, end: DateTime, audiences: Audiences)`
- `_sharedWith(audience: Audience, from: DateTime, to: DateTime) : many (owner: User, start: DateTime, end: DateTime)`
- `_sharedSnapshot(audience: Audience, from: DateTime, to: DateTime, now: DateTime) : one (intervals: SharedIntervals)`
- `_overlapSnapshot(user: User, group: Audience, from: DateTime, to: DateTime, duration: Number, now: DateTime) : one (allowed: Flag, overlaps: OverlapIntervals, suggestions: PartialSuggestions)`
- `_selectedOverlapSnapshot(user: User, group: Audience, invitees: SelectedUsers, from: DateTime, to: DateTime, duration: Number, now: DateTime) : one (allowed: Flag, overlaps: OverlapIntervals)`
- `_calendarSnapshot(user: User, group: Audience, from: DateTime, to: DateTime, duration: Number, now: DateTime) : one (allowed: Flag, timeline: AvailabilityTimeline, windows: AvailabilityWindows, total: Number)`
- `_ownedSnapshot(user: User) : one (openings: OwnedOpenings)`

#### Instances

- `AvailabilitySharing` — instance of `AvailabilitySharing` — [Application types](../design/types.md), line 18.
  - `Audience` is `Grouping.Group` — [Application types](../design/types.md), line 20.
  - `User` is `Authenticating.User` — [Application types](../design/types.md), line 19.

### Contacting

Defined in [Contacting](../design/concepts/Contacting.md), line 1.

#### Actions

- `requestVerification(user: User, email: String) : returns ()`
  - Refuses `INVALID_EMAIL`: Enter a valid email address.
  - Refuses `CODE_COOLDOWN`: Wait a minute before requesting another code.
- `verify(user: User, code: String) : returns (email: String)`
  - Refuses `CODE_EXPIRED`: That code has expired. Request a new one.
  - Refuses `INVALID_CODE`: That code is incorrect.
- `removeEmail(user: User) : returns ()`
- `setEmailReminders(user: User, enabled: Flag) : returns ()`
- `sendToUser(user: User, sourceKey: String, subject: String, text: String, html: String) : returns (queued: Flag)`
- `markSent(email: Email) : returns ()`
- `markFailed(email: Email) : returns ()`

#### Queries

- `_contact(user: User) : one (contact: ContactDetails)`
- `_pendingEmails(now: DateTime) : one (emails: PendingEmails)`

#### Instances

- `Contacting` — instance of `Contacting` — [Application types](../design/types.md), line 29.
  - `User` is `Authenticating.User` — [Application types](../design/types.md), line 30.

### Gathering

Defined in [Gathering](../design/concepts/Gathering.md), line 1.

#### Actions

- `propose(organizer: User, context: Context, invitees: Invitees, purpose: String, activity: String, place: String, start: DateTime, end: DateTime) : returns (gathering: Gathering, version: Version)`
  - Refuses `INVALID_GATHERING`: Choose invitees and valid future gathering details.
  - Refuses `GATHERING_CONFLICT`: A participant has a conflicting confirmed gathering.
- `invite(user: User, gathering: Gathering, version: Version, invitee: User) : returns ()`
  - Refuses `GATHERING_FORBIDDEN`: Only the organizer can invite an eligible person to the current gathering.
- `edit(user: User, gathering: Gathering, expectedVersion: Version, purpose: String, activity: String, place: String, start: DateTime, end: DateTime) : returns (version: Version, affectedUsers: AffectedUsers)`
  - Refuses `STALE_GATHERING`: Refresh to review the current gathering.
  - Refuses `INVALID_GATHERING`: Change at least one detail to valid future gathering details.
  - Refuses `GATHERING_CONFLICT`: A participant has a conflicting confirmed gathering.
- `accept(user: User, gathering: Gathering, version: Version) : returns (joined: Flag, affectedUsers: AffectedUsers)`
  - Refuses `STALE_GATHERING`: Refresh to review the current gathering.
  - Refuses `GATHERING_FORBIDDEN`: You cannot respond to this invitation.
  - Refuses `GATHERING_CONFLICT`: A participant has a conflicting confirmed gathering.
- `decline(user: User, gathering: Gathering, version: Version) : returns ()`
  - Refuses `STALE_GATHERING`: Refresh to review the current gathering.
  - Refuses `GATHERING_FORBIDDEN`: You cannot respond to this invitation.
- `withdraw(user: User, gathering: Gathering, version: Version) : returns (affectedUsers: AffectedUsers, status: GatheringStatus)`
  - Refuses `STALE_GATHERING`: Refresh to review the current gathering.
  - Refuses `GATHERING_FORBIDDEN`: Only an accepted invitee can withdraw.
- `cancel(user: User, gathering: Gathering, version: Version) : returns (affectedUsers: AffectedUsers)`
  - Refuses `GATHERING_FORBIDDEN`: Only the organizer can cancel.
  - Refuses `STALE_GATHERING`: Refresh to review the current gathering.
- `confirm(user: User, gathering: Gathering, version: Version, expectedAttendees: Attendees) : returns (attendees: Attendees)`
  - Refuses `GATHERING_FORBIDDEN`: Only the organizer can confirm.
  - Refuses `STALE_GATHERING`: Refresh the accepted roster before confirming.
  - Refuses `GATHERING_CONFLICT`: A participant has a conflicting confirmed gathering.

#### Queries

- `_get(gathering: Gathering) : optional (organizer: User, context: Context, version: Version, purpose: String, activity: String, place: String, start: DateTime, end: DateTime, status: GatheringStatus, invitees: Invitees, accepted: Attendees, attendees: Attendees)`
- `_contextFor(gathering: Gathering) : optional (context: Context)`
- `_visibleTo(user: User, gathering: Gathering) : one (allowed: Flag)`
- `_listFor(user: User) : one (gatherings: GatheringSummaries)`
- `_startingBetween(from: DateTime, to: DateTime) : one (gatherings: UpcomingGatherings)`
- `_commitmentsFor(users: Invitees, from: DateTime, to: DateTime, now: DateTime) : one (commitments: CommitmentIntervals)`

#### Instances

- `Gathering` — instance of `Gathering` — [Application types](../design/types.md), line 22.
  - `Context` is `Grouping.Group` — [Application types](../design/types.md), line 24.
  - `User` is `Authenticating.User` — [Application types](../design/types.md), line 23.

### Grouping

Defined in [Grouping](../design/concepts/Grouping.md), line 1.

#### Actions

- `create(owner: User, name: String) : returns (group: Group)`
  - Refuses `INVALID_GROUP`: Enter a group name.
- `rename(user: User, group: Group, name: String) : returns ()`
  - Refuses `INVALID_GROUP`: Enter a group name.
  - Refuses `GROUP_FORBIDDEN`: Only the owner can rename an active group.
- `invite(user: User, group: Group, invitee: User) : returns ()`
  - Refuses `GROUP_FORBIDDEN`: Only the owner can invite another account.
  - Refuses `MEMBERSHIP_CONFLICT`: This account is already invited or a member.
- `accept(user: User, group: Group) : returns ()`
  - Refuses `MEMBERSHIP_CONFLICT`: There is no active invitation to accept.
- `decline(user: User, group: Group) : returns ()`
  - Refuses `MEMBERSHIP_CONFLICT`: There is no active invitation to decline.
- `join(user: User, url: String) : returns (group: Group)`
  - Refuses `GROUP_FORBIDDEN`: Ask the owner for a new invitation.
  - Refuses `MEMBERSHIP_CONFLICT`: This link is unavailable or you already belong.
- `leave(user: User, group: Group) : returns ()`
  - Refuses `GROUP_FORBIDDEN`: You cannot leave this group.
- `remove(user: User, group: Group, member: User) : returns ()`
  - Refuses `GROUP_FORBIDDEN`: You cannot remove this person.
- `close(user: User, group: Group) : returns ()`
  - Refuses `GROUP_FORBIDDEN`: Only the owner can close an active group.

#### Queries

- `_getGroup(group: Group) : optional (owner: User, name: String, status: GroupStatus, members: Members)`
- `_membership(user: User, group: Group) : optional (status: MembershipStatus)`
- `_groupsFor(user: User) : many (group: Group)`
- `_joinUrl(group: Group) : optional (url: String)`
- `_visibleFor(user: User) : one (groups: GroupSummaries)`
- `_canShareWith(user: User, groups: GroupIds) : one (allowed: Flag)`
- `_accessFor(user: User, group: Group) : one (allowed: Flag, members: Members)`
- `_canPlanWith(user: User, group: Group, invitees: Members) : one (allowed: Flag)`
- `_canInviteToGathering(user: User, group: Group, invitee: User) : one (allowed: Flag)`

#### Instances

- `Grouping` — instance of `Grouping` — [Application types](../design/types.md), line 15.
  - `User` is `Authenticating.User` — [Application types](../design/types.md), line 16.

### Notifying

Defined in [Notifying](../design/concepts/Notifying.md), line 1.

#### Actions

- `notify(recipient: User, sourceKey: String, message: String, destination: String) : returns (notice: Notice)`
  - Refuses `INVALID_NOTICE`: A notice needs a source, message, and application destination.
- `markRead(user: User, notice: Notice) : returns ()`
  - Refuses `NOTICE_FORBIDDEN`: This notice is not yours.
- `markAllRead(user: User) : returns ()`

#### Queries

- `_inbox(user: User) : one (notices: NoticeSummaries)`

#### Instances

- `Notifying` — instance of `Notifying` — [Application types](../design/types.md), line 26.
  - `User` is `Authenticating.User` — [Application types](../design/types.md), line 27.

### Reminding

Defined in [Reminding](../design/concepts/Reminding.md), line 1.

#### Actions

- `setPreferences(user: User, leadMinutes: Number, timeZone: String) : returns ()`
  - Refuses `INVALID_REMINDER`: Choose a reminder time between 1 minute and 4 weeks.
- `setGatheringReminders(user: User, gathering: Gathering, leadMinutes: LeadTimes) : returns (leadMinutes: LeadTimes)`
  - Refuses `INVALID_REMINDER`: Choose up to three reminder times between 1 minute and 4 weeks, or no reminder.
- `resetGatheringReminders(user: User, gathering: Gathering) : returns ()`
- `record(user: User, gathering: Gathering, version: Version, leadMinutes: Number) : returns (first: Flag)`

#### Queries

- `_preferences(user: User) : one (leadMinutes: Number, timeZone: String)`
- `_preferencesFor(users: UserSet) : one (preferences: ReminderPreferences)`
- `_gatheringChoices(user: User) : one (choices: GatheringChoices)`
- `_choicesFor(users: UserSet, gatherings: GatheringSet) : one (choices: GatheringChoices)`
- `_recorded(user: User, version: Version, leadMinutes: Number) : one (recorded: Flag)`

#### Instances

- `Reminding` — instance of `Reminding` — [Application types](../design/types.md), line 32.
  - `Gathering` is `Gathering.Gathering` — [Application types](../design/types.md), line 34.
  - `User` is `Authenticating.User` — [Application types](../design/types.md), line 33.
  - `Version` is `Gathering.Version` — [Application types](../design/types.md), line 35.

## Computations

- `fullGroupOverlaps(members: Grouping.Members, openings: AvailabilitySharing.SharedIntervals, commitments: AvailabilitySharing.SharedIntervals, from: DateTime, to: DateTime, now: DateTime, durationMinutes: Number) : AvailabilitySharing.OverlapIntervals` — [Openings composition](../design/compositions/Openings.md), line 27.
- `gatheringReviewNeeded(start: DateTime, end: DateTime, status: String, attendees: Attendees, openings: OwnedOpenings, user: User, now: DateTime) : Flag` — [Gatherings composition](../design/compositions/Gatherings.md), line 12.
- `reviewedGatherings(gatherings: GatheringSummaries, openings: OwnedOpenings, user: User, now: DateTime) : ReviewedGatherings` — [Gatherings composition](../design/compositions/Gatherings.md), line 15.

## Reactions

### DeliverFaultToAsker

```reaction
when any action is faulted, not asked by DeliverFaultToAsker
where
  earlier, RequestBoundary.request (requestId)
then
  RequestBoundary.respondFramework (error: "INTERNAL_ERROR", requestId)
```

### DeliverRefusalToAsker

```reaction
when any action is refused (message), except RequestBoundary
where
  earlier, RequestBoundary.request (requestId)
then
  RequestBoundary.respond (error: message, requestId)
```

### OpenTime.Accounts.CurrentUser

Authored path: `OpenTime.Accounts.CurrentUser`.
- Covered by [Accounts composition](../design/compositions/Accounts.md), line 5.
- Covered by [Accounts composition](../design/compositions/Accounts.md), line 10.

```reaction
when RequestBoundary.request (path: "/auth/current", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Accounts.CurrentUser#2

Authored path: `OpenTime.Accounts.CurrentUser`.
- Covered by [Accounts composition](../design/compositions/Accounts.md), line 5.
- Covered by [Accounts composition](../design/compositions/Accounts.md), line 10.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Accounts.CurrentUser
where
  Authenticating._username (user) has (username)
  earlier, RequestBoundary.request (path: "/auth/current", requestId, session)
then
  RequestBoundary.respond (requestId, user, username)
```

### OpenTime.Accounts.Register

Authored path: `OpenTime.Accounts.Register`.
- Covered by [Accounts composition](../design/compositions/Accounts.md), line 5.
- Covered by [Accounts composition](../design/compositions/Accounts.md), line 8.

```reaction
when RequestBoundary.request (password, path: "/auth/register", requestId, username)
then
  Authenticating.register (password, username)
```

### OpenTime.Accounts.Register#2

Authored path: `OpenTime.Accounts.Register`.
- Covered by [Accounts composition](../design/compositions/Accounts.md), line 5.
- Covered by [Accounts composition](../design/compositions/Accounts.md), line 8.

```reaction
when Authenticating.register (password, username, user), asked by OpenTime.Accounts.Register
where
  earlier, RequestBoundary.request (password, path: "/auth/register", requestId, username)
then
  RequestBoundary.respond (requestId, user)
```

### OpenTime.Accounts.SignIn

Authored path: `OpenTime.Accounts.SignIn`.
- Covered by [Accounts composition](../design/compositions/Accounts.md), line 5.
- Covered by [Accounts composition](../design/compositions/Accounts.md), line 9.

```reaction
when RequestBoundary.request (password, path: "/auth/sign-in", requestId, username)
then
  Authenticating.signIn (password, username)
```

### OpenTime.Accounts.SignIn#2

Authored path: `OpenTime.Accounts.SignIn`.
- Covered by [Accounts composition](../design/compositions/Accounts.md), line 5.
- Covered by [Accounts composition](../design/compositions/Accounts.md), line 9.

```reaction
when Authenticating.signIn (password, username, expiresAt, session), asked by OpenTime.Accounts.SignIn
where
  earlier, RequestBoundary.request (password, path: "/auth/sign-in", requestId, username)
then
  RequestBoundary.respond (expiresAt, requestId, session)
```

### OpenTime.Accounts.SignOut

Authored path: `OpenTime.Accounts.SignOut`.
- Covered by [Accounts composition](../design/compositions/Accounts.md), line 5.
- Covered by [Accounts composition](../design/compositions/Accounts.md), line 11.

```reaction
when RequestBoundary.request (path: "/auth/sign-out", requestId, session)
then
  Authenticating.signOut (session)
```

### OpenTime.Accounts.SignOut#2

Authored path: `OpenTime.Accounts.SignOut`.
- Covered by [Accounts composition](../design/compositions/Accounts.md), line 5.
- Covered by [Accounts composition](../design/compositions/Accounts.md), line 11.

```reaction
when Authenticating.signOut (session), asked by OpenTime.Accounts.SignOut
where
  earlier, RequestBoundary.request (path: "/auth/sign-out", requestId, session)
then
  RequestBoundary.respond (requestId, signedOut: true)
```

### OpenTime.Gatherings.Accept

Authored path: `OpenTime.Gatherings.Accept`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 23.

```reaction
when RequestBoundary.request (gathering, path: "/gatherings/accept", requestId, session, version)
then
  Authenticating.authenticate (session)
```

### OpenTime.Gatherings.Accept#2

Authored path: `OpenTime.Gatherings.Accept`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 23.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Gatherings.Accept
where
  earlier, RequestBoundary.request (gathering, path: "/gatherings/accept", requestId, session, version)
then
  Gathering.accept (gathering, user, version)
```

### OpenTime.Gatherings.Accept#3

Authored path: `OpenTime.Gatherings.Accept`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 23.

```reaction
when Gathering.accept (gathering, user, version, affectedUsers, joined), asked by OpenTime.Gatherings.Accept#2
where
  earlier, RequestBoundary.request (gathering, path: "/gatherings/accept", requestId, session, version)
then
  RequestBoundary.respond (joined, requestId)
```

### OpenTime.Gatherings.Cancel

Authored path: `OpenTime.Gatherings.Cancel`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 27.

```reaction
when RequestBoundary.request (gathering, path: "/gatherings/cancel", requestId, session, version)
then
  Authenticating.authenticate (session)
```

### OpenTime.Gatherings.Cancel#2

Authored path: `OpenTime.Gatherings.Cancel`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 27.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Gatherings.Cancel
where
  earlier, RequestBoundary.request (gathering, path: "/gatherings/cancel", requestId, session, version)
then
  Gathering.cancel (gathering, user, version)
```

### OpenTime.Gatherings.Cancel#3

Authored path: `OpenTime.Gatherings.Cancel`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 27.

```reaction
when Gathering.cancel (gathering, user, version, affectedUsers), asked by OpenTime.Gatherings.Cancel#2
where
  earlier, RequestBoundary.request (gathering, path: "/gatherings/cancel", requestId, session, version)
then
  RequestBoundary.respond (cancelled: true, requestId)
```

### OpenTime.Gatherings.Confirm

Authored path: `OpenTime.Gatherings.Confirm`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 25.

```reaction
when RequestBoundary.request (expectedAttendees, gathering, path: "/gatherings/confirm", requestId, session, version)
then
  Authenticating.authenticate (session)
```

### OpenTime.Gatherings.Confirm#2

Authored path: `OpenTime.Gatherings.Confirm`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 25.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Gatherings.Confirm
where
  earlier, RequestBoundary.request (expectedAttendees, gathering, path: "/gatherings/confirm", requestId, session, version)
then
  Gathering.confirm (expectedAttendees, gathering, user, version)
```

### OpenTime.Gatherings.Confirm#3

Authored path: `OpenTime.Gatherings.Confirm`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 25.

```reaction
when Gathering.confirm (expectedAttendees, gathering, user, version, attendees), asked by OpenTime.Gatherings.Confirm#2
where
  earlier, RequestBoundary.request (expectedAttendees, gathering, path: "/gatherings/confirm", requestId, session, version)
then
  RequestBoundary.respond (attendees, requestId)
```

### OpenTime.Gatherings.Decline

Authored path: `OpenTime.Gatherings.Decline`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 24.

```reaction
when RequestBoundary.request (gathering, path: "/gatherings/decline", requestId, session, version)
then
  Authenticating.authenticate (session)
```

### OpenTime.Gatherings.Decline#2

Authored path: `OpenTime.Gatherings.Decline`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 24.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Gatherings.Decline
where
  earlier, RequestBoundary.request (gathering, path: "/gatherings/decline", requestId, session, version)
then
  Gathering.decline (gathering, user, version)
```

### OpenTime.Gatherings.Decline#3

Authored path: `OpenTime.Gatherings.Decline`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 24.

```reaction
when Gathering.decline (gathering, user, version), asked by OpenTime.Gatherings.Decline#2
where
  earlier, RequestBoundary.request (gathering, path: "/gatherings/decline", requestId, session, version)
then
  RequestBoundary.respond (declined: true, requestId)
```

### OpenTime.Gatherings.Edit

Authored path: `OpenTime.Gatherings.Edit`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 22.

```reaction
when RequestBoundary.request (activity, end, expectedVersion, gathering, path: "/gatherings/edit", place, purpose, requestId, session, start)
then
  Authenticating.authenticate (session)
```

### OpenTime.Gatherings.Edit#2

Authored path: `OpenTime.Gatherings.Edit`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 22.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Gatherings.Edit
where
  earlier, RequestBoundary.request (activity, end, expectedVersion, gathering, path: "/gatherings/edit", place, purpose, requestId, session, start)
then
  Gathering.edit (activity, end, expectedVersion, gathering, place, purpose, start, user)
```

### OpenTime.Gatherings.Edit#3

Authored path: `OpenTime.Gatherings.Edit`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 22.

```reaction
when Gathering.edit (activity, end, expectedVersion, gathering, place, purpose, start, user, affectedUsers, version), asked by OpenTime.Gatherings.Edit#2
where
  earlier, RequestBoundary.request (activity, end, expectedVersion, gathering, path: "/gatherings/edit", place, purpose, requestId, session, start)
then
  RequestBoundary.respond (requestId, version)
```

### OpenTime.Gatherings.Get

Authored path: `OpenTime.Gatherings.Get`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 29.

```reaction
when RequestBoundary.request (gathering, path: "/gatherings/get", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Gatherings.Get:outsider#2

Authored path: `OpenTime.Gatherings.Get`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 29.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Gatherings.Get
where
  earlier, RequestBoundary.request (gathering, path: "/gatherings/get", requestId, session)
  Gathering._visibleTo (gathering, user) has (allowed: false)
then
  RequestBoundary.respond (error: "GATHERING_FORBIDDEN", requestId)
```

### OpenTime.Gatherings.Get:participant#2

Authored path: `OpenTime.Gatherings.Get`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 29.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Gatherings.Get
where
  AvailabilitySharing._ownedSnapshot (user) has (openings)
  instant is the current flow's instant
  earlier, RequestBoundary.request (gathering, path: "/gatherings/get", requestId, session)
  Gathering._visibleTo (gathering, user) has (allowed: true)
  Gathering._get (gathering) has (accepted, activity, attendees, context, end, invitees, organizer, place, purpose, start, status, version)
  reviewNeeded is gatheringReviewNeeded (attendees, end, now: instant, openings, start, status, user)
then
  RequestBoundary.respond (accepted, activity, attendees, context, end, gathering, invitees, organizer, place, purpose, requestId, reviewNeeded, start, status, version)
```

### OpenTime.Gatherings.Invite

Authored path: `OpenTime.Gatherings.Invite`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 21.

```reaction
when RequestBoundary.request (gathering, invitee, path: "/gatherings/invite", requestId, session, version)
then
  Authenticating.authenticate (session)
```

### OpenTime.Gatherings.Invite:eligible#2

Authored path: `OpenTime.Gatherings.Invite`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 21.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Gatherings.Invite
where
  earlier, RequestBoundary.request (gathering, invitee, path: "/gatherings/invite", requestId, session, version)
  Gathering._contextFor (gathering) has (context)
  Grouping._canInviteToGathering (group: context, invitee, user) has (allowed: true)
then
  Gathering.invite (gathering, invitee, user, version)
```

### OpenTime.Gatherings.Invite:eligible#3

Authored path: `OpenTime.Gatherings.Invite`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 21.

```reaction
when Gathering.invite (gathering, invitee, user, version), asked by OpenTime.Gatherings.Invite:eligible#2
where
  earlier, RequestBoundary.request (gathering, invitee, path: "/gatherings/invite", requestId, session, version)
then
  RequestBoundary.respond (invited: true, requestId)
```

### OpenTime.Gatherings.Invite:ineligible#2

Authored path: `OpenTime.Gatherings.Invite`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 21.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Gatherings.Invite
where
  earlier, RequestBoundary.request (gathering, invitee, path: "/gatherings/invite", requestId, session, version)
  Gathering._contextFor (gathering) has (context)
  Grouping._canInviteToGathering (group: context, invitee, user) has (allowed: false)
then
  RequestBoundary.respond (error: "GROUP_FORBIDDEN", requestId)
```

### OpenTime.Gatherings.List

Authored path: `OpenTime.Gatherings.List`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 28.

```reaction
when RequestBoundary.request (path: "/gatherings/list", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Gatherings.List#2

Authored path: `OpenTime.Gatherings.List`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 28.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Gatherings.List
where
  Gathering._listFor (user) has (gatherings)
  AvailabilitySharing._ownedSnapshot (user) has (openings)
  instant is the current flow's instant
  reviewed is reviewedGatherings (gatherings, now: instant, openings, user)
  earlier, RequestBoundary.request (path: "/gatherings/list", requestId, session)
then
  RequestBoundary.respond (gatherings: reviewed, requestId)
```

### OpenTime.Gatherings.Propose

Authored path: `OpenTime.Gatherings.Propose`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 20.

```reaction
when RequestBoundary.request (activity, end, group, invitees, path: "/gatherings/propose", place, purpose, requestId, session, start)
then
  Authenticating.authenticate (session)
```

### OpenTime.Gatherings.Propose:eligible#2

Authored path: `OpenTime.Gatherings.Propose`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 20.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Gatherings.Propose
where
  earlier, RequestBoundary.request (activity, end, group, invitees, path: "/gatherings/propose", place, purpose, requestId, session, start)
  Grouping._canPlanWith (group, invitees, user) has (allowed: true)
then
  Gathering.propose (activity, context: group, end, invitees, organizer: user, place, purpose, start)
```

### OpenTime.Gatherings.Propose:eligible#3

Authored path: `OpenTime.Gatherings.Propose`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 20.

```reaction
when Gathering.propose (activity, context: group, end, invitees, organizer: user, place, purpose, start, gathering, version), asked by OpenTime.Gatherings.Propose:eligible#2
where
  earlier, RequestBoundary.request (activity, end, group, invitees, path: "/gatherings/propose", place, purpose, requestId, session, start)
then
  RequestBoundary.respond (gathering, requestId, version)
```

### OpenTime.Gatherings.Propose:ineligible#2

Authored path: `OpenTime.Gatherings.Propose`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 20.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Gatherings.Propose
where
  earlier, RequestBoundary.request (activity, end, group, invitees, path: "/gatherings/propose", place, purpose, requestId, session, start)
  Grouping._canPlanWith (group, invitees, user) has (allowed: false)
then
  RequestBoundary.respond (error: "GROUP_FORBIDDEN", requestId)
```

### OpenTime.Gatherings.Withdraw

Authored path: `OpenTime.Gatherings.Withdraw`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 26.

```reaction
when RequestBoundary.request (gathering, path: "/gatherings/withdraw", requestId, session, version)
then
  Authenticating.authenticate (session)
```

### OpenTime.Gatherings.Withdraw#2

Authored path: `OpenTime.Gatherings.Withdraw`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 26.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Gatherings.Withdraw
where
  earlier, RequestBoundary.request (gathering, path: "/gatherings/withdraw", requestId, session, version)
then
  Gathering.withdraw (gathering, user, version)
```

### OpenTime.Gatherings.Withdraw#3

Authored path: `OpenTime.Gatherings.Withdraw`.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 7.
- Covered by [Gatherings composition](../design/compositions/Gatherings.md), line 26.

```reaction
when Gathering.withdraw (gathering, user, version, affectedUsers, status), asked by OpenTime.Gatherings.Withdraw#2
where
  earlier, RequestBoundary.request (gathering, path: "/gatherings/withdraw", requestId, session, version)
then
  RequestBoundary.respond (requestId, status)
```

### OpenTime.Groups.Accept

Authored path: `OpenTime.Groups.Accept`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 13.

```reaction
when RequestBoundary.request (group, path: "/groups/accept", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Groups.Accept#2

Authored path: `OpenTime.Groups.Accept`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 13.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Groups.Accept
where
  earlier, RequestBoundary.request (group, path: "/groups/accept", requestId, session)
then
  Grouping.accept (group, user)
```

### OpenTime.Groups.Accept#3

Authored path: `OpenTime.Groups.Accept`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 13.

```reaction
when Grouping.accept (group, user), asked by OpenTime.Groups.Accept#2
where
  earlier, RequestBoundary.request (group, path: "/groups/accept", requestId, session)
then
  RequestBoundary.respond (accepted: true, requestId)
```

### OpenTime.Groups.Close

Authored path: `OpenTime.Groups.Close`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 21.

```reaction
when RequestBoundary.request (group, path: "/groups/close", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Groups.Close#2

Authored path: `OpenTime.Groups.Close`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 21.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Groups.Close
where
  earlier, RequestBoundary.request (group, path: "/groups/close", requestId, session)
then
  Grouping.close (group, user)
```

### OpenTime.Groups.Close#3

Authored path: `OpenTime.Groups.Close`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 21.

```reaction
when Grouping.close (group, user), asked by OpenTime.Groups.Close#2
where
  earlier, RequestBoundary.request (group, path: "/groups/close", requestId, session)
then
  RequestBoundary.respond (closed: true, requestId)
```

### OpenTime.Groups.Create

Authored path: `OpenTime.Groups.Create`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 10.

```reaction
when RequestBoundary.request (name, path: "/groups/create", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Groups.Create#2

Authored path: `OpenTime.Groups.Create`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 10.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Groups.Create
where
  earlier, RequestBoundary.request (name, path: "/groups/create", requestId, session)
then
  Grouping.create (name, owner: user)
```

### OpenTime.Groups.Create#3

Authored path: `OpenTime.Groups.Create`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 10.

```reaction
when Grouping.create (name, owner: user, group), asked by OpenTime.Groups.Create#2
where
  earlier, RequestBoundary.request (name, path: "/groups/create", requestId, session)
then
  RequestBoundary.respond (group, requestId)
```

### OpenTime.Groups.Decline

Authored path: `OpenTime.Groups.Decline`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 14.

```reaction
when RequestBoundary.request (group, path: "/groups/decline", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Groups.Decline#2

Authored path: `OpenTime.Groups.Decline`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 14.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Groups.Decline
where
  earlier, RequestBoundary.request (group, path: "/groups/decline", requestId, session)
then
  Grouping.decline (group, user)
```

### OpenTime.Groups.Decline#3

Authored path: `OpenTime.Groups.Decline`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 14.

```reaction
when Grouping.decline (group, user), asked by OpenTime.Groups.Decline#2
where
  earlier, RequestBoundary.request (group, path: "/groups/decline", requestId, session)
then
  RequestBoundary.respond (declined: true, requestId)
```

### OpenTime.Groups.Invite

Authored path: `OpenTime.Groups.Invite`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 12.

```reaction
when RequestBoundary.request (group, path: "/groups/invite", requestId, session, username)
then
  Authenticating.authenticate (session)
```

### OpenTime.Groups.Invite:account-exists#2

Authored path: `OpenTime.Groups.Invite`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 12.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Groups.Invite
where
  earlier, RequestBoundary.request (group, path: "/groups/invite", requestId, session, username)
  Authenticating._byUsername (username) has (user: invitee)
then
  Grouping.invite (group, invitee, user)
```

### OpenTime.Groups.Invite:account-exists#3

Authored path: `OpenTime.Groups.Invite`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 12.

```reaction
when Grouping.invite (group, invitee, user), asked by OpenTime.Groups.Invite:account-exists#2
where
  earlier, RequestBoundary.request (group, path: "/groups/invite", requestId, session, username)
then
  RequestBoundary.respond (invited: true, requestId)
```

### OpenTime.Groups.Invite:account-missing#2

Authored path: `OpenTime.Groups.Invite`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 12.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Groups.Invite
where
  earlier, RequestBoundary.request (group, path: "/groups/invite", requestId, session, username)
  no Authenticating._byUsername (username)
then
  RequestBoundary.respond (error: "GROUP_NOT_FOUND", requestId)
```

### OpenTime.Groups.Join

Authored path: `OpenTime.Groups.Join`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 15.

```reaction
when RequestBoundary.request (path: "/groups/join", requestId, session, url)
then
  Authenticating.authenticate (session)
```

### OpenTime.Groups.Join#2

Authored path: `OpenTime.Groups.Join`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 15.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Groups.Join
where
  earlier, RequestBoundary.request (path: "/groups/join", requestId, session, url)
then
  Grouping.join (url, user)
```

### OpenTime.Groups.Join#3

Authored path: `OpenTime.Groups.Join`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 15.

```reaction
when Grouping.join (url, user, group), asked by OpenTime.Groups.Join#2
where
  earlier, RequestBoundary.request (path: "/groups/join", requestId, session, url)
then
  RequestBoundary.respond (group, requestId)
```

### OpenTime.Groups.Leave

Authored path: `OpenTime.Groups.Leave`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 19.

```reaction
when RequestBoundary.request (group, path: "/groups/leave", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Groups.Leave#2

Authored path: `OpenTime.Groups.Leave`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 19.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Groups.Leave
where
  earlier, RequestBoundary.request (group, path: "/groups/leave", requestId, session)
then
  Grouping.leave (group, user)
```

### OpenTime.Groups.Leave#3

Authored path: `OpenTime.Groups.Leave`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 19.

```reaction
when Grouping.leave (group, user), asked by OpenTime.Groups.Leave#2
where
  earlier, RequestBoundary.request (group, path: "/groups/leave", requestId, session)
then
  RequestBoundary.respond (left: true, requestId)
```

### OpenTime.Groups.Link

Authored path: `OpenTime.Groups.Link`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 18.

```reaction
when RequestBoundary.request (group, path: "/groups/link", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Groups.Link:group-missing#2

Authored path: `OpenTime.Groups.Link`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 18.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Groups.Link
where
  earlier, RequestBoundary.request (group, path: "/groups/link", requestId, session)
  no Grouping._getGroup (group)
then
  RequestBoundary.respond (error: "GROUP_NOT_FOUND", requestId)
```

### OpenTime.Groups.Link:not-owner#2

Authored path: `OpenTime.Groups.Link`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 18.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Groups.Link
where
  earlier, RequestBoundary.request (group, path: "/groups/link", requestId, session)
  Grouping._getGroup (group)
  no Grouping._getGroup (group) has (owner: user, status: "ACTIVE")
then
  RequestBoundary.respond (error: "GROUP_FORBIDDEN", requestId)
```

### OpenTime.Groups.Link:owner#2

Authored path: `OpenTime.Groups.Link`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 18.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Groups.Link
where
  earlier, RequestBoundary.request (group, path: "/groups/link", requestId, session)
  Grouping._getGroup (group) has (owner: user, status: "ACTIVE")
  Grouping._joinUrl (group) has (url)
then
  RequestBoundary.respond (requestId, url)
```

### OpenTime.Groups.List

Authored path: `OpenTime.Groups.List`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 16.

```reaction
when RequestBoundary.request (path: "/groups/list", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Groups.List#2

Authored path: `OpenTime.Groups.List`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 16.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Groups.List
where
  Grouping._visibleFor (user) has (groups)
  earlier, RequestBoundary.request (path: "/groups/list", requestId, session)
then
  RequestBoundary.respond (groups, requestId)
```

### OpenTime.Groups.Members

Authored path: `OpenTime.Groups.Members`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 17.

```reaction
when RequestBoundary.request (group, path: "/groups/members", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Groups.Members:member#2

Authored path: `OpenTime.Groups.Members`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 17.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Groups.Members
where
  earlier, RequestBoundary.request (group, path: "/groups/members", requestId, session)
  Grouping._accessFor (group, user) has (allowed: true, members)
  Authenticating._usernames (users: members) has (accounts)
then
  RequestBoundary.respond (accounts, requestId)
```

### OpenTime.Groups.Members:not-member#2

Authored path: `OpenTime.Groups.Members`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 17.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Groups.Members
where
  earlier, RequestBoundary.request (group, path: "/groups/members", requestId, session)
  Grouping._accessFor (group, user) has (allowed: false)
then
  RequestBoundary.respond (error: "GROUP_FORBIDDEN", requestId)
```

### OpenTime.Groups.Remove

Authored path: `OpenTime.Groups.Remove`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 20.

```reaction
when RequestBoundary.request (group, path: "/groups/remove", requestId, session, username)
then
  Authenticating.authenticate (session)
```

### OpenTime.Groups.Remove:account-exists#2

Authored path: `OpenTime.Groups.Remove`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 20.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Groups.Remove
where
  earlier, RequestBoundary.request (group, path: "/groups/remove", requestId, session, username)
  Authenticating._byUsername (username) has (user: member)
then
  Grouping.remove (group, member, user)
```

### OpenTime.Groups.Remove:account-exists#3

Authored path: `OpenTime.Groups.Remove`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 20.

```reaction
when Grouping.remove (group, member, user), asked by OpenTime.Groups.Remove:account-exists#2
where
  earlier, RequestBoundary.request (group, path: "/groups/remove", requestId, session, username)
then
  RequestBoundary.respond (removed: true, requestId)
```

### OpenTime.Groups.Remove:account-missing#2

Authored path: `OpenTime.Groups.Remove`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 5.
- Covered by [Groups composition](../design/compositions/Groups.md), line 20.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Groups.Remove
where
  earlier, RequestBoundary.request (group, path: "/groups/remove", requestId, session, username)
  no Authenticating._byUsername (username)
then
  RequestBoundary.respond (error: "GROUP_NOT_FOUND", requestId)
```

### OpenTime.Groups.Rename

Authored path: `OpenTime.Groups.Rename`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 7.
- Covered by [Groups composition](../design/compositions/Groups.md), line 11.

```reaction
when RequestBoundary.request (group, name, path: "/groups/rename", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Groups.Rename#2

Authored path: `OpenTime.Groups.Rename`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 7.
- Covered by [Groups composition](../design/compositions/Groups.md), line 11.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Groups.Rename
where
  earlier, RequestBoundary.request (group, name, path: "/groups/rename", requestId, session)
then
  Grouping.rename (group, name, user)
```

### OpenTime.Groups.Rename#3

Authored path: `OpenTime.Groups.Rename`.
- Covered by [Groups composition](../design/compositions/Groups.md), line 7.
- Covered by [Groups composition](../design/compositions/Groups.md), line 11.

```reaction
when Grouping.rename (group, name, user), asked by OpenTime.Groups.Rename#2
where
  earlier, RequestBoundary.request (group, name, path: "/groups/rename", requestId, session)
then
  RequestBoundary.respond (renamed: true, requestId)
```

### OpenTime.Notices.List

Authored path: `OpenTime.Notices.List`.
- Covered by [Notices composition](../design/compositions/Notices.md), line 5.
- Covered by [Notices composition](../design/compositions/Notices.md), line 8.

```reaction
when RequestBoundary.request (path: "/notices/list", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Notices.List#2

Authored path: `OpenTime.Notices.List`.
- Covered by [Notices composition](../design/compositions/Notices.md), line 5.
- Covered by [Notices composition](../design/compositions/Notices.md), line 8.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Notices.List
where
  Notifying._inbox (user) has (notices)
  earlier, RequestBoundary.request (path: "/notices/list", requestId, session)
then
  RequestBoundary.respond (notices, requestId)
```

### OpenTime.Notices.MarkAllRead

Authored path: `OpenTime.Notices.MarkAllRead`.
- Covered by [Notices composition](../design/compositions/Notices.md), line 5.
- Covered by [Notices composition](../design/compositions/Notices.md), line 10.

```reaction
when RequestBoundary.request (path: "/notices/mark-all-read", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Notices.MarkAllRead#2

Authored path: `OpenTime.Notices.MarkAllRead`.
- Covered by [Notices composition](../design/compositions/Notices.md), line 5.
- Covered by [Notices composition](../design/compositions/Notices.md), line 10.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Notices.MarkAllRead
then
  Notifying.markAllRead (user)
```

### OpenTime.Notices.MarkAllRead#3

Authored path: `OpenTime.Notices.MarkAllRead`.
- Covered by [Notices composition](../design/compositions/Notices.md), line 5.
- Covered by [Notices composition](../design/compositions/Notices.md), line 10.

```reaction
when Notifying.markAllRead (user), asked by OpenTime.Notices.MarkAllRead#2
where
  earlier, RequestBoundary.request (path: "/notices/mark-all-read", requestId, session)
then
  RequestBoundary.respond (markedRead: true, requestId)
```

### OpenTime.Notices.MarkRead

Authored path: `OpenTime.Notices.MarkRead`.
- Covered by [Notices composition](../design/compositions/Notices.md), line 5.
- Covered by [Notices composition](../design/compositions/Notices.md), line 9.

```reaction
when RequestBoundary.request (notice, path: "/notices/mark-read", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Notices.MarkRead#2

Authored path: `OpenTime.Notices.MarkRead`.
- Covered by [Notices composition](../design/compositions/Notices.md), line 5.
- Covered by [Notices composition](../design/compositions/Notices.md), line 9.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Notices.MarkRead
where
  earlier, RequestBoundary.request (notice, path: "/notices/mark-read", requestId, session)
then
  Notifying.markRead (notice, user)
```

### OpenTime.Notices.MarkRead#3

Authored path: `OpenTime.Notices.MarkRead`.
- Covered by [Notices composition](../design/compositions/Notices.md), line 5.
- Covered by [Notices composition](../design/compositions/Notices.md), line 9.

```reaction
when Notifying.markRead (notice, user), asked by OpenTime.Notices.MarkRead#2
where
  earlier, RequestBoundary.request (notice, path: "/notices/mark-read", requestId, session)
then
  RequestBoundary.respond (markedRead: true, requestId)
```

### OpenTime.Openings.Calendar

Authored path: `OpenTime.Openings.Calendar`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 23.

```reaction
when RequestBoundary.request (duration, from, group, path: "/openings/calendar", requestId, session, to)
then
  Authenticating.authenticate (session)
```

### OpenTime.Openings.Calendar:member#2

Authored path: `OpenTime.Openings.Calendar`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 23.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Openings.Calendar
where
  instant is the current flow's instant
  earlier, RequestBoundary.request (duration, from, group, path: "/openings/calendar", requestId, session, to)
  AvailabilitySharing._calendarSnapshot (duration, from, group, now: instant, to, user) has (allowed: true, timeline, total, windows)
then
  RequestBoundary.respond (requestId, timeline, total, windows)
```

### OpenTime.Openings.Calendar:not-member#2

Authored path: `OpenTime.Openings.Calendar`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 23.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Openings.Calendar
where
  instant is the current flow's instant
  earlier, RequestBoundary.request (duration, from, group, path: "/openings/calendar", requestId, session, to)
  AvailabilitySharing._calendarSnapshot (duration, from, group, now: instant, to, user) has (allowed: false)
then
  RequestBoundary.respond (error: "GROUP_FORBIDDEN", requestId)
```

### OpenTime.Openings.Create

Authored path: `OpenTime.Openings.Create`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 14.

```reaction
when RequestBoundary.request (end, path: "/openings/create", requestId, session, start)
then
  Authenticating.authenticate (session)
```

### OpenTime.Openings.Create#2

Authored path: `OpenTime.Openings.Create`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 14.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Openings.Create
where
  earlier, RequestBoundary.request (end, path: "/openings/create", requestId, session, start)
then
  AvailabilitySharing.create (end, owner: user, start)
```

### OpenTime.Openings.Create#3

Authored path: `OpenTime.Openings.Create`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 14.

```reaction
when AvailabilitySharing.create (end, owner: user, start, opening), asked by OpenTime.Openings.Create#2
where
  earlier, RequestBoundary.request (end, path: "/openings/create", requestId, session, start)
then
  RequestBoundary.respond (opening, requestId)
```

### OpenTime.Openings.CreateMany

Authored path: `OpenTime.Openings.CreateMany`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 9.
- Covered by [Openings composition](../design/compositions/Openings.md), line 15.

```reaction
when RequestBoundary.request (audiences, path: "/openings/create-many", ranges, requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Openings.CreateMany:allowed#2

Authored path: `OpenTime.Openings.CreateMany`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 9.
- Covered by [Openings composition](../design/compositions/Openings.md), line 15.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Openings.CreateMany
where
  earlier, RequestBoundary.request (audiences, path: "/openings/create-many", ranges, requestId, session)
  Grouping._canShareWith (groups: audiences, user) has (allowed: true)
then
  AvailabilitySharing.createMany (audiences, owner: user, ranges)
```

### OpenTime.Openings.CreateMany:allowed#3

Authored path: `OpenTime.Openings.CreateMany`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 9.
- Covered by [Openings composition](../design/compositions/Openings.md), line 15.

```reaction
when AvailabilitySharing.createMany (audiences, owner: user, ranges, created, skipped), asked by OpenTime.Openings.CreateMany:allowed#2
where
  earlier, RequestBoundary.request (audiences, path: "/openings/create-many", ranges, requestId, session)
then
  RequestBoundary.respond (created, requestId, skipped)
```

### OpenTime.Openings.CreateMany:not-member#2

Authored path: `OpenTime.Openings.CreateMany`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 9.
- Covered by [Openings composition](../design/compositions/Openings.md), line 15.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Openings.CreateMany
where
  earlier, RequestBoundary.request (audiences, path: "/openings/create-many", ranges, requestId, session)
  Grouping._canShareWith (groups: audiences, user) has (allowed: false)
then
  RequestBoundary.respond (error: "GROUP_FORBIDDEN", requestId)
```

### OpenTime.Openings.FindOverlap

Authored path: `OpenTime.Openings.FindOverlap`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 21.

```reaction
when RequestBoundary.request (duration, from, group, path: "/openings/overlap", requestId, session, to)
then
  Authenticating.authenticate (session)
```

### OpenTime.Openings.FindOverlap:member#2

Authored path: `OpenTime.Openings.FindOverlap`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 21.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Openings.FindOverlap
where
  instant is the current flow's instant
  earlier, RequestBoundary.request (duration, from, group, path: "/openings/overlap", requestId, session, to)
  AvailabilitySharing._overlapSnapshot (duration, from, group, now: instant, to, user) has (allowed: true, overlaps, suggestions)
then
  RequestBoundary.respond (overlaps, requestId, suggestions)
```

### OpenTime.Openings.FindOverlap:not-member#2

Authored path: `OpenTime.Openings.FindOverlap`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 21.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Openings.FindOverlap
where
  instant is the current flow's instant
  earlier, RequestBoundary.request (duration, from, group, path: "/openings/overlap", requestId, session, to)
  AvailabilitySharing._overlapSnapshot (duration, from, group, now: instant, to, user) has (allowed: false)
then
  RequestBoundary.respond (error: "GROUP_FORBIDDEN", requestId)
```

### OpenTime.Openings.FindSelectedOverlap

Authored path: `OpenTime.Openings.FindSelectedOverlap`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 22.

```reaction
when RequestBoundary.request (duration, from, group, invitees, path: "/openings/selected-overlap", requestId, session, to)
then
  Authenticating.authenticate (session)
```

### OpenTime.Openings.FindSelectedOverlap:ineligible#2

Authored path: `OpenTime.Openings.FindSelectedOverlap`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 22.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Openings.FindSelectedOverlap
where
  instant is the current flow's instant
  earlier, RequestBoundary.request (duration, from, group, invitees, path: "/openings/selected-overlap", requestId, session, to)
  AvailabilitySharing._selectedOverlapSnapshot (duration, from, group, invitees, now: instant, to, user) has (allowed: false)
then
  RequestBoundary.respond (error: "GROUP_FORBIDDEN", requestId)
```

### OpenTime.Openings.FindSelectedOverlap:member#2

Authored path: `OpenTime.Openings.FindSelectedOverlap`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 22.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Openings.FindSelectedOverlap
where
  instant is the current flow's instant
  earlier, RequestBoundary.request (duration, from, group, invitees, path: "/openings/selected-overlap", requestId, session, to)
  AvailabilitySharing._selectedOverlapSnapshot (duration, from, group, invitees, now: instant, to, user) has (allowed: true, overlaps)
then
  RequestBoundary.respond (overlaps, requestId)
```

### OpenTime.Openings.Mine

Authored path: `OpenTime.Openings.Mine`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 20.

```reaction
when RequestBoundary.request (path: "/openings/mine", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Openings.Mine#2

Authored path: `OpenTime.Openings.Mine`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 20.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Openings.Mine
where
  AvailabilitySharing._ownedSnapshot (user) has (openings)
  earlier, RequestBoundary.request (path: "/openings/mine", requestId, session)
then
  RequestBoundary.respond (openings, requestId)
```

### OpenTime.Openings.Publish

Authored path: `OpenTime.Openings.Publish`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 16.

```reaction
when RequestBoundary.request (audiences, opening, path: "/openings/publish", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Openings.Publish:allowed#2

Authored path: `OpenTime.Openings.Publish`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 16.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Openings.Publish
where
  earlier, RequestBoundary.request (audiences, opening, path: "/openings/publish", requestId, session)
  Grouping._canShareWith (groups: audiences, user) has (allowed: true)
then
  AvailabilitySharing.publish (audiences, opening, user)
```

### OpenTime.Openings.Publish:allowed#3

Authored path: `OpenTime.Openings.Publish`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 16.

```reaction
when AvailabilitySharing.publish (audiences, opening, user), asked by OpenTime.Openings.Publish:allowed#2
where
  earlier, RequestBoundary.request (audiences, opening, path: "/openings/publish", requestId, session)
then
  RequestBoundary.respond (published: true, requestId)
```

### OpenTime.Openings.Publish:not-member#2

Authored path: `OpenTime.Openings.Publish`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 16.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Openings.Publish
where
  earlier, RequestBoundary.request (audiences, opening, path: "/openings/publish", requestId, session)
  Grouping._canShareWith (groups: audiences, user) has (allowed: false)
then
  RequestBoundary.respond (error: "GROUP_FORBIDDEN", requestId)
```

### OpenTime.Openings.Revise

Authored path: `OpenTime.Openings.Revise`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 18.

```reaction
when RequestBoundary.request (audiences, end, opening, path: "/openings/revise", requestId, session, start)
then
  Authenticating.authenticate (session)
```

### OpenTime.Openings.Revise:allowed#2

Authored path: `OpenTime.Openings.Revise`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 18.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Openings.Revise
where
  earlier, RequestBoundary.request (audiences, end, opening, path: "/openings/revise", requestId, session, start)
  Grouping._canShareWith (groups: audiences, user) has (allowed: true)
then
  AvailabilitySharing.revise (audiences, end, opening, start, user)
```

### OpenTime.Openings.Revise:allowed#3

Authored path: `OpenTime.Openings.Revise`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 18.

```reaction
when AvailabilitySharing.revise (audiences, end, opening, start, user), asked by OpenTime.Openings.Revise:allowed#2
where
  earlier, RequestBoundary.request (audiences, end, opening, path: "/openings/revise", requestId, session, start)
then
  RequestBoundary.respond (requestId, revised: true)
```

### OpenTime.Openings.Revise:not-member#2

Authored path: `OpenTime.Openings.Revise`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 18.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Openings.Revise
where
  earlier, RequestBoundary.request (audiences, end, opening, path: "/openings/revise", requestId, session, start)
  Grouping._canShareWith (groups: audiences, user) has (allowed: false)
then
  RequestBoundary.respond (error: "GROUP_FORBIDDEN", requestId)
```

### OpenTime.Openings.ShareRange

Authored path: `OpenTime.Openings.ShareRange`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 11.
- Covered by [Openings composition](../design/compositions/Openings.md), line 17.

```reaction
when RequestBoundary.request (audiences, from, path: "/openings/share-range", requestId, session, to)
then
  Authenticating.authenticate (session)
```

### OpenTime.Openings.ShareRange:allowed#2

Authored path: `OpenTime.Openings.ShareRange`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 11.
- Covered by [Openings composition](../design/compositions/Openings.md), line 17.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Openings.ShareRange
where
  earlier, RequestBoundary.request (audiences, from, path: "/openings/share-range", requestId, session, to)
  Grouping._canShareWith (groups: audiences, user) has (allowed: true)
then
  AvailabilitySharing.shareRange (audiences, from, to, user)
```

### OpenTime.Openings.ShareRange:allowed#3

Authored path: `OpenTime.Openings.ShareRange`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 11.
- Covered by [Openings composition](../design/compositions/Openings.md), line 17.

```reaction
when AvailabilitySharing.shareRange (audiences, from, to, user, updated), asked by OpenTime.Openings.ShareRange:allowed#2
where
  earlier, RequestBoundary.request (audiences, from, path: "/openings/share-range", requestId, session, to)
then
  RequestBoundary.respond (requestId, updated)
```

### OpenTime.Openings.ShareRange:not-member#2

Authored path: `OpenTime.Openings.ShareRange`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 11.
- Covered by [Openings composition](../design/compositions/Openings.md), line 17.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Openings.ShareRange
where
  earlier, RequestBoundary.request (audiences, from, path: "/openings/share-range", requestId, session, to)
  Grouping._canShareWith (groups: audiences, user) has (allowed: false)
then
  RequestBoundary.respond (error: "GROUP_FORBIDDEN", requestId)
```

### OpenTime.Openings.Withdraw

Authored path: `OpenTime.Openings.Withdraw`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 19.

```reaction
when RequestBoundary.request (opening, path: "/openings/withdraw", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Openings.Withdraw#2

Authored path: `OpenTime.Openings.Withdraw`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 19.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Openings.Withdraw
where
  earlier, RequestBoundary.request (opening, path: "/openings/withdraw", requestId, session)
then
  AvailabilitySharing.withdraw (opening, user)
```

### OpenTime.Openings.Withdraw#3

Authored path: `OpenTime.Openings.Withdraw`.
- Covered by [Openings composition](../design/compositions/Openings.md), line 5.
- Covered by [Openings composition](../design/compositions/Openings.md), line 19.

```reaction
when AvailabilitySharing.withdraw (opening, user), asked by OpenTime.Openings.Withdraw#2
where
  earlier, RequestBoundary.request (opening, path: "/openings/withdraw", requestId, session)
then
  RequestBoundary.respond (requestId, withdrawn: true)
```

### OpenTime.Reminders.List

Authored path: `OpenTime.Reminders.List`.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 5.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 8.

```reaction
when RequestBoundary.request (path: "/reminders/list", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Reminders.List#2

Authored path: `OpenTime.Reminders.List`.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 5.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 8.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Reminders.List
where
  Reminding._preferences (user) has (leadMinutes)
  Reminding._gatheringChoices (user) has (choices)
  Contacting._contact (user) has (contact)
  earlier, RequestBoundary.request (path: "/reminders/list", requestId, session)
then
  RequestBoundary.respond (choices, contact, defaultLeadMinutes: leadMinutes, requestId)
```

### OpenTime.Reminders.ResetForGathering

Authored path: `OpenTime.Reminders.ResetForGathering`.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 5.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 10.

```reaction
when RequestBoundary.request (gathering, path: "/reminders/reset", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Reminders.ResetForGathering:invited#2

Authored path: `OpenTime.Reminders.ResetForGathering`.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 5.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 10.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Reminders.ResetForGathering
where
  earlier, RequestBoundary.request (gathering, path: "/reminders/reset", requestId, session)
  Gathering._visibleTo (gathering, user) has (allowed: true)
then
  Reminding.resetGatheringReminders (gathering, user)
```

### OpenTime.Reminders.ResetForGathering:invited#3

Authored path: `OpenTime.Reminders.ResetForGathering`.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 5.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 10.

```reaction
when Reminding.resetGatheringReminders (gathering, user), asked by OpenTime.Reminders.ResetForGathering:invited#2
where
  earlier, RequestBoundary.request (gathering, path: "/reminders/reset", requestId, session)
then
  RequestBoundary.respond (requestId, reset: true)
```

### OpenTime.Reminders.ResetForGathering:not-invited#2

Authored path: `OpenTime.Reminders.ResetForGathering`.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 5.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 10.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Reminders.ResetForGathering
where
  earlier, RequestBoundary.request (gathering, path: "/reminders/reset", requestId, session)
  Gathering._visibleTo (gathering, user) has (allowed: false)
then
  RequestBoundary.respond (error: "GATHERING_FORBIDDEN", requestId)
```

### OpenTime.Reminders.SetForGathering

Authored path: `OpenTime.Reminders.SetForGathering`.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 5.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 9.

```reaction
when RequestBoundary.request (gathering, leadMinutes, path: "/reminders/set", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Reminders.SetForGathering:invited#2

Authored path: `OpenTime.Reminders.SetForGathering`.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 5.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 9.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Reminders.SetForGathering
where
  earlier, RequestBoundary.request (gathering, leadMinutes, path: "/reminders/set", requestId, session)
  Gathering._visibleTo (gathering, user) has (allowed: true)
then
  Reminding.setGatheringReminders (gathering, leadMinutes, user)
```

### OpenTime.Reminders.SetForGathering:invited#3

Authored path: `OpenTime.Reminders.SetForGathering`.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 5.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 9.

```reaction
when Reminding.setGatheringReminders (gathering, leadMinutes, user, result.leadMinutes: saved), asked by OpenTime.Reminders.SetForGathering:invited#2
where
  earlier, RequestBoundary.request (gathering, leadMinutes, path: "/reminders/set", requestId, session)
then
  RequestBoundary.respond (leadMinutes: saved, requestId)
```

### OpenTime.Reminders.SetForGathering:not-invited#2

Authored path: `OpenTime.Reminders.SetForGathering`.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 5.
- Covered by [Reminders composition](../design/compositions/Reminders.md), line 9.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Reminders.SetForGathering
where
  earlier, RequestBoundary.request (gathering, leadMinutes, path: "/reminders/set", requestId, session)
  Gathering._visibleTo (gathering, user) has (allowed: false)
then
  RequestBoundary.respond (error: "GATHERING_FORBIDDEN", requestId)
```

### OpenTime.Settings.Get

Authored path: `OpenTime.Settings.Get`.
- Covered by [Settings composition](../design/compositions/Settings.md), line 9.
- Covered by [Settings composition](../design/compositions/Settings.md), line 12.

```reaction
when RequestBoundary.request (path: "/settings/get", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Settings.Get#2

Authored path: `OpenTime.Settings.Get`.
- Covered by [Settings composition](../design/compositions/Settings.md), line 9.
- Covered by [Settings composition](../design/compositions/Settings.md), line 12.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Settings.Get
where
  Reminding._preferences (user) has (leadMinutes, timeZone)
  Contacting._contact (user) has (contact)
  earlier, RequestBoundary.request (path: "/settings/get", requestId, session)
then
  RequestBoundary.respond (contact, leadMinutes, requestId, timeZone)
```

### OpenTime.Settings.RemoveEmail

Authored path: `OpenTime.Settings.RemoveEmail`.
- Covered by [Settings composition](../design/compositions/Settings.md), line 9.
- Covered by [Settings composition](../design/compositions/Settings.md), line 16.

```reaction
when RequestBoundary.request (path: "/settings/email/remove", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Settings.RemoveEmail#2

Authored path: `OpenTime.Settings.RemoveEmail`.
- Covered by [Settings composition](../design/compositions/Settings.md), line 9.
- Covered by [Settings composition](../design/compositions/Settings.md), line 16.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Settings.RemoveEmail
then
  Contacting.removeEmail (user)
```

### OpenTime.Settings.RemoveEmail#3

Authored path: `OpenTime.Settings.RemoveEmail`.
- Covered by [Settings composition](../design/compositions/Settings.md), line 9.
- Covered by [Settings composition](../design/compositions/Settings.md), line 16.

```reaction
when Contacting.removeEmail (user), asked by OpenTime.Settings.RemoveEmail#2
where
  earlier, RequestBoundary.request (path: "/settings/email/remove", requestId, session)
then
  RequestBoundary.respond (removed: true, requestId)
```

### OpenTime.Settings.RequestEmailCode

Authored path: `OpenTime.Settings.RequestEmailCode`.
- Covered by [Settings composition](../design/compositions/Settings.md), line 9.
- Covered by [Settings composition](../design/compositions/Settings.md), line 14.

```reaction
when RequestBoundary.request (email, path: "/settings/email/request", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Settings.RequestEmailCode#2

Authored path: `OpenTime.Settings.RequestEmailCode`.
- Covered by [Settings composition](../design/compositions/Settings.md), line 9.
- Covered by [Settings composition](../design/compositions/Settings.md), line 14.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Settings.RequestEmailCode
where
  earlier, RequestBoundary.request (email, path: "/settings/email/request", requestId, session)
then
  Contacting.requestVerification (email, user)
```

### OpenTime.Settings.RequestEmailCode#3

Authored path: `OpenTime.Settings.RequestEmailCode`.
- Covered by [Settings composition](../design/compositions/Settings.md), line 9.
- Covered by [Settings composition](../design/compositions/Settings.md), line 14.

```reaction
when Contacting.requestVerification (email, user), asked by OpenTime.Settings.RequestEmailCode#2
where
  earlier, RequestBoundary.request (email, path: "/settings/email/request", requestId, session)
then
  RequestBoundary.respond (requestId, sent: true)
```

### OpenTime.Settings.SaveReminders

Authored path: `OpenTime.Settings.SaveReminders`.
- Covered by [Settings composition](../design/compositions/Settings.md), line 9.
- Covered by [Settings composition](../design/compositions/Settings.md), line 13.

```reaction
when RequestBoundary.request (leadMinutes, path: "/settings/reminders", requestId, session, timeZone)
then
  Authenticating.authenticate (session)
```

### OpenTime.Settings.SaveReminders#2

Authored path: `OpenTime.Settings.SaveReminders`.
- Covered by [Settings composition](../design/compositions/Settings.md), line 9.
- Covered by [Settings composition](../design/compositions/Settings.md), line 13.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Settings.SaveReminders
where
  earlier, RequestBoundary.request (leadMinutes, path: "/settings/reminders", requestId, session, timeZone)
then
  Reminding.setPreferences (leadMinutes, timeZone, user)
```

### OpenTime.Settings.SaveReminders#3

Authored path: `OpenTime.Settings.SaveReminders`.
- Covered by [Settings composition](../design/compositions/Settings.md), line 9.
- Covered by [Settings composition](../design/compositions/Settings.md), line 13.

```reaction
when Reminding.setPreferences (leadMinutes, timeZone, user), asked by OpenTime.Settings.SaveReminders#2
where
  earlier, RequestBoundary.request (leadMinutes, path: "/settings/reminders", requestId, session, timeZone)
then
  RequestBoundary.respond (requestId, saved: true)
```

### OpenTime.Settings.SetEmailReminders

Authored path: `OpenTime.Settings.SetEmailReminders`.
- Covered by [Settings composition](../design/compositions/Settings.md), line 9.
- Covered by [Settings composition](../design/compositions/Settings.md), line 17.

```reaction
when RequestBoundary.request (enabled, path: "/settings/email/reminders", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Settings.SetEmailReminders#2

Authored path: `OpenTime.Settings.SetEmailReminders`.
- Covered by [Settings composition](../design/compositions/Settings.md), line 9.
- Covered by [Settings composition](../design/compositions/Settings.md), line 17.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Settings.SetEmailReminders
where
  earlier, RequestBoundary.request (enabled, path: "/settings/email/reminders", requestId, session)
then
  Contacting.setEmailReminders (enabled, user)
```

### OpenTime.Settings.SetEmailReminders#3

Authored path: `OpenTime.Settings.SetEmailReminders`.
- Covered by [Settings composition](../design/compositions/Settings.md), line 9.
- Covered by [Settings composition](../design/compositions/Settings.md), line 17.

```reaction
when Contacting.setEmailReminders (enabled, user), asked by OpenTime.Settings.SetEmailReminders#2
where
  earlier, RequestBoundary.request (enabled, path: "/settings/email/reminders", requestId, session)
then
  RequestBoundary.respond (requestId, saved: true)
```

### OpenTime.Settings.VerifyEmail

Authored path: `OpenTime.Settings.VerifyEmail`.
- Covered by [Settings composition](../design/compositions/Settings.md), line 9.
- Covered by [Settings composition](../design/compositions/Settings.md), line 15.

```reaction
when RequestBoundary.request (code, path: "/settings/email/verify", requestId, session)
then
  Authenticating.authenticate (session)
```

### OpenTime.Settings.VerifyEmail#2

Authored path: `OpenTime.Settings.VerifyEmail`.
- Covered by [Settings composition](../design/compositions/Settings.md), line 9.
- Covered by [Settings composition](../design/compositions/Settings.md), line 15.

```reaction
when Authenticating.authenticate (session, user), asked by OpenTime.Settings.VerifyEmail
where
  earlier, RequestBoundary.request (code, path: "/settings/email/verify", requestId, session)
then
  Contacting.verify (code, user)
```

### OpenTime.Settings.VerifyEmail#3

Authored path: `OpenTime.Settings.VerifyEmail`.
- Covered by [Settings composition](../design/compositions/Settings.md), line 9.
- Covered by [Settings composition](../design/compositions/Settings.md), line 15.

```reaction
when Contacting.verify (code, user, email), asked by OpenTime.Settings.VerifyEmail#2
where
  earlier, RequestBoundary.request (code, path: "/settings/email/verify", requestId, session)
then
  RequestBoundary.respond (email, requestId)
```

## Endpoint input contracts

Before recording an action ask, the boundary rejects a body that is not an
object or lacks a required key. The response uses `INVALID_INPUT` and names
the path or missing key. A declared default fills an absent key. Endpoints
not listed here have no explicit input contract.

- `/auth/current` — requires `session`
- `/auth/register` — requires `username`, `password`
- `/auth/sign-in` — requires `username`, `password`
- `/auth/sign-out` — requires `session`
- `/gatherings/accept` — requires `session`, `gathering`, `version`
- `/gatherings/cancel` — requires `session`, `gathering`, `version`
- `/gatherings/confirm` — requires `session`, `gathering`, `version`, `expectedAttendees`
- `/gatherings/decline` — requires `session`, `gathering`, `version`
- `/gatherings/edit` — requires `session`, `gathering`, `expectedVersion`, `purpose`, `activity`, `place`, `start`, `end`
- `/gatherings/get` — requires `session`, `gathering`
- `/gatherings/invite` — requires `session`, `gathering`, `version`, `invitee`
- `/gatherings/list` — requires `session`
- `/gatherings/propose` — requires `session`, `group`, `invitees`, `purpose`, `activity`, `place`, `start`, `end`
- `/gatherings/withdraw` — requires `session`, `gathering`, `version`
- `/groups/accept` — requires `session`, `group`
- `/groups/close` — requires `session`, `group`
- `/groups/create` — requires `session`, `name`
- `/groups/decline` — requires `session`, `group`
- `/groups/invite` — requires `session`, `group`, `username`
- `/groups/join` — requires `session`, `url`
- `/groups/leave` — requires `session`, `group`
- `/groups/link` — requires `session`, `group`
- `/groups/list` — requires `session`
- `/groups/members` — requires `session`, `group`
- `/groups/remove` — requires `session`, `group`, `username`
- `/groups/rename` — requires `session`, `group`, `name`
- `/notices/list` — requires `session`
- `/notices/mark-all-read` — requires `session`
- `/notices/mark-read` — requires `session`, `notice`
- `/openings/calendar` — requires `session`, `group`, `from`, `to`, `duration`
- `/openings/create` — requires `session`, `start`, `end`
- `/openings/create-many` — requires `session`, `ranges`, `audiences`
- `/openings/mine` — requires `session`
- `/openings/overlap` — requires `session`, `group`, `from`, `to`, `duration`
- `/openings/publish` — requires `session`, `opening`, `audiences`
- `/openings/revise` — requires `session`, `opening`, `start`, `end`, `audiences`
- `/openings/selected-overlap` — requires `session`, `group`, `invitees`, `from`, `to`, `duration`
- `/openings/share-range` — requires `session`, `audiences`, `from`, `to`
- `/openings/withdraw` — requires `session`, `opening`
- `/reminders/list` — requires `session`
- `/reminders/reset` — requires `session`, `gathering`
- `/reminders/set` — requires `session`, `gathering`, `leadMinutes`
- `/settings/email/reminders` — requires `session`, `enabled`
- `/settings/email/remove` — requires `session`
- `/settings/email/request` — requires `session`, `email`
- `/settings/email/verify` — requires `session`, `code`
- `/settings/get` — requires `session`
- `/settings/reminders` — requires `session`, `leadMinutes`, `timeZone`
