# OpenTime: Concept Design

## Authenticating

```text
concept Authenticating

purpose establish a user's identity so actions can be attributed to
  the correct account

principle a user registers a unique username and password. Matching
  credentials allow them to sign in and receive a session, and that session
  identifies the user until they sign out, after which it cannot
  authenticate further requests.

state
  a set of Users with
    a unique username String
    a passwordVerifier String

  a set of Sessions with
    a user User
    an expiresAt DateTime

actions
  register (username: String, password: String) : return (user: User)
    where username is not blank, password is not blank and has
      at least 8 characters, and no user has the normalized username
    then
      create user with the normalized username and a securely derived
        passwordVerifier for the supplied password
      return user

  signIn (username: String, password: String)
    : return (session: Session, expiresAt: DateTime)
    where a user has the given username,
      and password matches that user's passwordVerifier
    then
      create a new session associated with that user, expiring
        30 minutes from now
      return session and expiresAt

  authenticate (session: Session) : return (user: User)
    where session exists and has not expired
    then
      return the user associated with session

  signOut (session: Session) : return ()
    where session exists and has not expired
    then
      remove session
      return

queries
  _exists (user: User) : one (exists: Flag)
    Returns whether user exists.

  _byUsername (username: String) : optional (user: User)
    Returns the registered user with this username, or no row.

  _username (user: User) : optional (username: String)
    Returns the user's username, or no row.
```

**Notes.** Users and Sessions are introduced by this concept's state, so they do not need external type declarations. Usernames are normalized by trimming whitespace and lowercasing, both when stored and in every lookup (`signIn`, `_byUsername`), so "John" and "john" name the same account and a group invitation by username does not depend on capitalization. Session identifiers are virtually unguessable, expire after 30 minutes, and are carried by an HttpOnly cookie in browser requests. Password verifiers do not store plaintext passwords. OpenTime binds the external User types in its other concepts to Authenticating's User. Application reactions authenticate requests and check the resulting user's role before invoking protected actions. `_byUsername` lets a reaction resolve a named group invitee without passing account details into Grouping; `_username` supplies the authenticated account's display name.

## Grouping

```text
concept Grouping

purpose maintain a shared, consensual record of who belongs to a group

principle a user creates a group and becomes its owner and first member.
  The owner invites others individually or shares the group's join URL.
  Others become members only by accepting an invitation or choosing
  to join through that URL. Members may leave, and the owner may remove
  members or close the group. Receiving an invitation alone does not
  establish membership.

types
  external User
  GroupStatus is ACTIVE or CLOSED
  MembershipStatus is PENDING or MEMBER or DECLINED or LEFT or REMOVED

state
  a set of Groups with
    an owner User
    a name String
    a status GroupStatus
    a unique url String

  a set of Memberships with
    a group Group
    a user User
    a status MembershipStatus
    unique group and user

  Rule: Each group's owner has a MEMBER membership in that group.
    Ownership is fixed.

actions
  create (owner: User, name: String) : return (group: Group)
    where name is not blank
    then
      generate a fresh, unguessable join URL
      create group with the supplied owner and name, status ACTIVE,
        and the generated URL
      create a MEMBER membership for owner in group
      return group

  invite (user: User, group: Group, invitee: User) : return ()
    where group is ACTIVE and user is its owner,
      invitee differs from user,
      and either invitee has no membership in group,
        or invitee's membership has status DECLINED, LEFT, or REMOVED
    then
      create invitee's membership if absent
      set its status to PENDING
      return

  accept (user: User, group: Group) : return ()
    where group is ACTIVE and user's membership is PENDING
    then
      set user's membership to MEMBER
      return

  rename (user: User, group: Group, name: String) : return ()
    where group is ACTIVE, user is its owner, and name is not blank
    then
      replace the group name with the trimmed name
      preserve group identity, membership, and join URL
      return

  decline (user: User, group: Group) : return ()
    where group is ACTIVE and user's membership is PENDING
    then
      set user's membership to DECLINED
      return

  join (user: User, url: String) : return (group: Group)
    where a group has the supplied url and status ACTIVE,
      and user either has no membership in that group or has
        membership status PENDING, DECLINED, or LEFT
    then
      create user's membership in that group if absent
      set that membership's status to MEMBER
      return group

  leave (user: User, group: Group) : return ()
    where group is ACTIVE, user's membership is MEMBER,
      and user is not its owner
    then
      set user's membership to LEFT
      return

  remove (user: User, group: Group, member: User) : return ()
    where group is ACTIVE and user is its owner,
      member differs from user,
      and member's membership is PENDING or MEMBER
    then
      set member's membership to REMOVED
      return

  close (user: User, group: Group) : return ()
    where group is ACTIVE and user is its owner
    then
      set group's status to CLOSED
      return

queries
  _getGroup (group: Group)
    : optional (owner: User, name: String, status: GroupStatus,
      members: set of User)
    Returns the group's owner, name, status, and users whose
      memberships are MEMBER; no row if group does not exist.

  _membership (user: User, group: Group)
    : optional (status: MembershipStatus)
    Returns the user's membership status; no row if absent.

  _groupsFor (user: User) : many (group: Group)
    Returns active groups in which user is a MEMBER, in unspecified order.

  _joinUrl (group: Group) : optional (url: String)
    Returns group's join URL; no row if group does not exist.

  _visibleFor (user: User) : one (groups: set of GroupSummary)
    Returns active groups in which user is a member or pending invitee,
    including each group's identity, name, owner, membership status,
    and current member count. Never includes declined, left, removed,
    or closed groups.

  _canShareWith (user: User, groups: set of Group) : one (allowed: Flag)
    Returns true exactly when every supplied group is active and user is a
    member. An empty set is allowed for a private opening.

  _accessFor (user: User, group: Group)
    : one (allowed: Flag, members: set of User)
    Returns allowed and current members only for an active member;
    otherwise false and no members.
```

**Notes.** Grouping owns membership, not openings or gatherings. The stored join URL is an unguessable relative `/join/` path; the UI attaches its own origin when sharing it, and opening that path does not join a group. Pending invitees may view their invitation but cannot access group overlaps. Reactions check active membership before using shared openings or creating a gathering for a group. Leaving, removal, or closure stops this access without deleting a person's openings. Existing gathering invitations and commitments remain accessible to their participants until explicitly withdrawn or cancelled. The owner closes the group rather than leaving it ownerless because ownership transfer is outside the initial scope.

## AvailabilitySharing

```text
concept AvailabilitySharing

purpose communicate free time to selected audiences

principle a user creates a dated free-time opening and publishes it
  to selected audiences that may use it. The user can revise or withdraw
  that opening. One record serves all selected audiences, and an opening
  stops contributing after its end time. Sharing an opening does not
  commit its owner to a particular invitation.

types
  external User
  external Audience

state
  a set of Openings with
    an owner User
    a start DateTime
    an end DateTime
    an audiences set of Audience

  Rule: Each opening has start before end.
    Openings belonging to the same owner must not overlap.
    Openings belonging to different owners may overlap.

actions
  create (owner: User, start: DateTime, end: DateTime)
    : return (opening: Opening)
    where start is before end,
      end is in the future,
      and no opening owned by owner overlaps [start, end)
    then
      create opening with the supplied owner, start, and end,
        and an empty audiences set
      return opening

  createMany (owner: User, ranges: set of Range, audiences: set of Audience)
    : return (created: Number, skipped: set of Range)
    where there are 1 to 400 ranges, each with start before end,
      ending in the future and at most 366 days from now,
      and no two ranges overlap each other
    then
      in one change, create an opening with audiences for each range
        that overlaps no opening owned by owner
      let skipped be the ranges that overlap an existing opening
      return the number created and skipped

  publish (user: User, opening: Opening, audiences: set of Audience)
    : return ()
    where opening exists with owner user
    then
      set opening's audiences to the supplied audiences
      return

  revise (user: User, opening: Opening, start: DateTime,
    end: DateTime, audiences: set of Audience)
    : return ()
    where opening exists with owner user and has not ended,
      start is before end, end is in the future,
      no other opening owned by user overlaps [start, end),
      and at least one supplied value differs from its recorded value
    then
      set opening's start, end, and audiences to the supplied values
      return

  withdraw (user: User, opening: Opening) : return ()
    where opening exists with owner user
    then
      remove opening
      return

queries
  _owned (user: User) : many (opening: Opening, start: DateTime,
    end: DateTime, audiences: set of Audience)
    Returns user's openings, including ended openings, ordered by start
      and then end. Ties have unspecified order; no rows if absent.

  _sharedWith (audience: Audience, from: DateTime, to: DateTime)
    : many (owner: User, start: DateTime, end: DateTime)
    Returns intervals of openings that include audience,
      have not ended, and intersect [from, to). Each interval is clipped
      to that range and the current time. Returns no rows for an empty
      or reversed range. Row order is unspecified.

  _ownedSnapshot (user: User) : one (openings: set of OpeningDetails)
    Returns the same owner-only details in one record for the editor.

  _sharedSnapshot (audience: Audience, from: DateTime,
    to: DateTime, now: DateTime)
    : one (intervals: set of SharedInterval)
    Returns the same clipped intervals in one internal record using the
    request's time instant. It is never a public endpoint.
```

**Notes.** In OpenTime, Audience is bound to Grouping's Group. Only the owner sees an opening's individual details and selected audiences. Other members receive calculated group overlaps through authorized reactions. A changed audience set replaces the previous set and withdrawing removes the opening from every audience. Renewing an ended opening means publishing a new dated opening, so old availability is not assumed to continue. Openings are purpose-free; the purpose is set when proposing a gathering. The UI can select all current groups or a subset for one opening. Groups joined later are not automatically added. Search duration is measured in minutes. Openings belonging to one owner cannot overlap regardless of the intended gathering. The implementation stores one owner's openings together and checks a revision on every update to enforce this rule under concurrent writes. Openings are dated intervals rather than open-ended recurring schedules or calendar imports. Because both user-study participants had to enter a regular schedule one day at a time, the editor offers "Repeat on": choose days of the week and an end date up to a year ahead, and `createMany` saves one ordinary dated opening per date in a single change, skipping and listing any date that overlaps an existing opening. This keeps the rule that availability never continues past a date its owner chose, while each repeated date can still be revised, shared, or withdrawn on its own. Find a time needs no recurring mode, because repeated openings are ordinary openings in every week they cover.

All intervals use [start, end): an interval ending at 7 PM does not conflict with one starting at 7 PM. DateTime values represent absolute instants and are displayed in the user's local time. Adjacent openings belonging to the same owner are combined when calculating coverage. All time checks use the system clock. These interval conventions also apply to Gathering and the reactions below.

## Gathering

```text
concept Gathering

purpose establish a definite arrangement among people who explicitly
  agree to attend

principle an organizer proposes details, which counts as their acceptance.
  Invitees accept or decline the current version, and the organizer
  confirms it for the accepted participants. More people may be invited
  after confirmation, and accepting joins them to the existing arrangement.
  Editing creates a new version requiring fresh acceptance. An attendee
  may withdraw, and the organizer may cancel. A confirmed gathering
  closes when its last non-organizer attendee withdraws and no pending
  invitations remain for the current version.

types
  external User
  external Context
  GatheringStatus is PROPOSED or CONFIRMED or CANCELLED
  ResponseStatus is PENDING or ACCEPTED or DECLINED or WITHDRAWN

state
  a set of Gatherings with
    an organizer User
    a context Context
    a status GatheringStatus
    a currentVersion Version
    an attendees set of User

  a set of Versions with
    a gathering Gathering
    a number Number
    a purpose String
    an activity String
    a place String
    a start DateTime
    an end DateTime
    unique gathering and number

  a set of Responses with
    a version Version
    a user User
    a status ResponseStatus
    unique version and user

  Rule: A gathering's organizer and context are fixed. Its currentVersion
    is its latest version. Version contents are immutable and earlier
    versions and their responses are retained.

  Rule: Each version has an ACCEPTED response from its gathering's
    organizer. Responses authorize only their own version.

  Rule: A CONFIRMED gathering's attendees are exactly the users with
    ACCEPTED responses to its currentVersion and include its organizer.
    Other gatherings have no attendees.

  Rule: A user cannot be an attendee of overlapping CONFIRMED gatherings,
    using each gathering's current version's interval.

actions
  propose (organizer: User, context: Context, invitees: set of User,
    purpose: String, activity: String, place: String,
    start: DateTime, end: DateTime)
    : return (gathering: Gathering, version: Version)
    where invitees is not empty and excludes organizer,
      purpose, activity, and place are not blank,
      the current time is before start and start is before end,
      and organizer attends no CONFIRMED gathering overlapping [start, end)
    then
      create gathering with organizer, context, status PROPOSED,
        and no attendees
      create version for gathering with number 1 and all supplied details
      set gathering's currentVersion to version
      create an ACCEPTED response to version for organizer
      create a PENDING response to version for each invitee
      return gathering, version

  invite (user: User, gathering: Gathering, version: Version,
    invitee: User) : return ()
    where gathering is PROPOSED or CONFIRMED,
      user is its organizer, version is its currentVersion,
      version has not started, invitee differs from user,
      and invitee has no response to version or has a response
        with status DECLINED or WITHDRAWN
    then
      create invitee's response to version if absent
      set that response's status to PENDING
      return

  edit (user: User, gathering: Gathering, expectedVersion: Version,
    purpose: String, activity: String, place: String,
    start: DateTime, end: DateTime)
    : return (version: Version, affectedUsers: set of User)
    where gathering is PROPOSED or CONFIRMED,
      user is its organizer, expectedVersion is its currentVersion,
      expectedVersion has not started,
      purpose, activity, and place are not blank,
      the current time is before start and start is before end,
      at least one detail differs from expectedVersion,
      and organizer attends no other CONFIRMED gathering
        overlapping [start, end)
    then
      let affectedUsers be all response users for expectedVersion
        excluding organizer
      create version for gathering with number expectedVersion.number + 1
        and all supplied details
      create an ACCEPTED response to version for organizer
      create a PENDING response to version for each affected user
      set gathering's currentVersion to version and status to PROPOSED
      clear its attendees
      return version, affectedUsers

  accept (user: User, gathering: Gathering, version: Version)
    : return (joined: Flag, affectedUsers: set of User)
    where gathering is PROPOSED or CONFIRMED,
      version is its currentVersion and has not started,
      user's response to version is PENDING, DECLINED, or WITHDRAWN,
      and user attends no other CONFIRMED gathering
        overlapping version's interval
    then
      set user's response to version to ACCEPTED
      if gathering is CONFIRMED,
        let affectedUsers be its existing attendees
        add user to its attendees and set joined to true
      otherwise let affectedUsers be the singleton set containing
        organizer and set joined to false
      return joined, affectedUsers

  decline (user: User, gathering: Gathering, version: Version)
    : return ()
    where gathering is PROPOSED or CONFIRMED,
      version is its currentVersion and has not started,
      and user's response to version is PENDING
    then
      set user's response to version to DECLINED
      return

  confirm (user: User, gathering: Gathering, version: Version,
    expectedAttendees: set of User) : return (attendees: set of User)
    where gathering is PROPOSED, user is its organizer,
      version is its currentVersion and has not started,
      expectedAttendees is exactly version's users with ACCEPTED responses,
      expectedAttendees includes at least one user besides organizer,
      and no user in expectedAttendees attends another CONFIRMED
        gathering overlapping version's interval
    then
      set gathering's status to CONFIRMED
      set its attendees to expectedAttendees
      return expectedAttendees as attendees

  withdraw (user: User, gathering: Gathering, version: Version)
    : return (affectedUsers: set of User, status: GatheringStatus)
    where gathering is PROPOSED or CONFIRMED,
      version is its currentVersion and has not started,
      user is not its organizer,
      and user's response to version is ACCEPTED
    then
      set user's response to version to WITHDRAWN
      if gathering is PROPOSED,
        let affectedUsers be the singleton set containing organizer
      otherwise
        remove user from its attendees
        if its attendees now contain only organizer
          and no response to version has status PENDING,
          set gathering's status to CANCELLED and clear its attendees
          let affectedUsers be all response users for version excluding user
        otherwise let affectedUsers be its remaining attendees
      return affectedUsers, gathering's status as status

  cancel (user: User, gathering: Gathering, version: Version)
    : return (affectedUsers: set of User)
    where gathering is PROPOSED or CONFIRMED,
      user is its organizer,
      and version is its currentVersion and has not started
    then
      let affectedUsers be all response users for version excluding user
      set gathering's status to CANCELLED and clear its attendees
      return affectedUsers

queries
  _get (gathering: Gathering) : optional (organizer: User,
    context: Context, version: Version, purpose: String, activity: String,
    place: String, start: DateTime, end: DateTime, status: GatheringStatus,
    invitees: set of User, accepted: set of User, attendees: set of User)
    Returns gathering's organizer, context, currentVersion as version,
      that version's details, gathering's status and attendees,
      current-version response users excluding organizer as invitees,
      and users with ACCEPTED current-version responses as accepted.
      Returns no row if gathering does not exist.

  _responses (gathering: Gathering)
    : many (user: User, status: ResponseStatus)
    Returns responses to gathering's currentVersion in unspecified order;
      no rows if gathering does not exist.

  _forUser (user: User) : many (gathering: Gathering)
    Returns gatherings whose currentVersion has a response from user,
      ordered by the current version's start. Ties have unspecified order;
      no rows if absent.

  _commitments (user: User, from: DateTime, to: DateTime)
    : many (gathering: Gathering, start: DateTime, end: DateTime)
    Returns CONFIRMED gatherings whose attendees include user, whose
      current versions have not ended, and whose intervals intersect
      [from, to). Intervals are clipped to that range and the current time.
      Returns no rows for an empty or reversed range.
      Row order is unspecified.
```

**Notes.** In OpenTime, Context is bound to Grouping's Group. Reactions check membership before supplying invitees, and Gathering never reads another concept's state. The implemented Gathering actions cover proposal, extra invitation, version-aware accept/decline, confirmation, editing, withdrawal, and cancellation. For Alpha on the course's standalone MongoDB, Gathering serializes changes in one app process, checks conflicting commitments, and conditionally updates each gathering document. This prevents stale versions and ordinary sequential conflicts, but simultaneous changes on multiple app instances could still create overlapping commitments. Revisit that guarantee with the TA for Beta. Adding an invitee does not change existing acceptances. Accepting an already confirmed version immediately adds that person to its attendees. Editing creates a new version, preserves earlier versions and responses, resets invitees to PENDING, and returns the gathering to PROPOSED. Editing a confirmed gathering releases its previous commitments until the revised version is accepted and confirmed again. Requests include the version the user saw, preventing acceptance of unseen changes.
When the last non-organizer attendee withdraws from a CONFIRMED gathering, it becomes CANCELLED only if no responses to its current version remain PENDING. Otherwise, it stays CONFIRMED so pending invitees can still accept and join. A proposal awaiting responses remains PROPOSED. Cancellation clears attendance and releases commitments without erasing responses or past versions. Cancelled gatherings cannot reopen. The organizer cancels rather than withdrawing.

## Notifying

```text
concept Notifying

purpose help recipients notice changes that may require their attention

principle a notice records a message and a destination for its recipient.
  It remains unread until that recipient marks it read. Repeating the
  same delivery does not create another notice.

types
  external User

state
  a set of Notices with
    a recipient User
    a sourceKey String
    a message String
    a destination String
    a createdAt DateTime
    an optional readAt DateTime
    unique recipient and sourceKey

actions
  notify (recipient: User, sourceKey: String, message: String,
    destination: String) : return (notice: Notice)
    where sourceKey, message, and destination are not blank
    then
      if a notice exists for recipient and sourceKey, return that notice
      otherwise create notice with the supplied values, createdAt set
        to the current time, and no readAt
      return notice

  markRead (user: User, notice: Notice) : return ()
    where notice exists with recipient user
    then
      if readAt is absent, set it to the current time
      return

  markAllRead (user: User) : return ()
    then
      set readAt to the current time on every notice of user without readAt
      return

queries
  _inbox (user: User) : many (notice: Notice, message: String,
    destination: String, createdAt: DateTime, readAt?: DateTime)
    Returns user's notices ordered newest first. Ties have unspecified
      order; no rows if absent.
```

**Notes.** Notifications are an in-app inbox. Scheduled reminders come from Reminding and also appear here; email delivery belongs to Contacting, and push delivery is outside scope for now. A sourceKey identifies one triggering action occurrence and notice type, so a retried delivery reuses the key while a later action gets a new one. Destination is an application path identifying exactly one group or gathering (`/groups/<id>` or `/gatherings/<id>`); any other path is refused. Possessing that path does not grant access. `markAllRead` lets a recipient clear their unread notices at once; it never touches another user's notices. Notices describe past changes, and the destination always shows the current authorized state. Reading a notice does not accept an invitation or change attendance.

**Implementation note.** Grouping and Gathering store pending notice events in their own documents with the triggering change. A background dispatcher passes them to Notifying and removes each event after delivery; failed delivery retries. Notifying deduplicates by recipient and sourceKey. The successful domain change remains valid if delivery fails.

## Reminding

```text
concept Reminding

purpose help attendees remember confirmed plans shortly before they start,
  as early and as often as each plan matters to them

principle each user chooses a default reminder time, from 1 minute to
  4 weeks (1 hour by default). Because events differ in importance, a user
  can override it for one gathering: up to three times (such as a week, a
  day, and an hour before) or no reminder, and can return to the default. The choice
  is personal. Each confirmed version of a gathering they attend produces
  one reminder at each chosen time. Editing a gathering creates a new
  version with its own reminders, and the person's choice carries over.

types
  external User
  external Gathering
  external Version

state
  a set of Preferences with
    a user User
    a leadMinutes Number
    a timeZone String

  a set of Choices with
    a user User
    a gathering Gathering
    a leadMinutes set of Number
    unique user and gathering

  a set of Reminders with
    a user User
    a gathering Gathering
    a version Version
    a leadMinutes Number
    a sentAt DateTime
    unique user and version and leadMinutes

actions
  setPreferences (user: User, leadMinutes: Number, timeZone: String) : return ()
    where leadMinutes is a whole number from 1 to 40320 (4 weeks)
      and timeZone is a known time zone
    then
      save leadMinutes and timeZone for user
      return

  setGatheringReminders (user: User, gathering: Gathering,
    leadMinutes: set of Number) : return (leadMinutes: set of Number)
    where leadMinutes has at most three distinct whole numbers,
      each from 1 to 40320 (4 weeks)
    then
      save them, longest first, as user's choice for gathering;
        an empty set means no reminder
      return leadMinutes

  resetGatheringReminders (user: User, gathering: Gathering) : return ()
    then
      remove user's choice for gathering so the default applies
      return

  record (user: User, gathering: Gathering, version: Version,
    leadMinutes: Number) : return (first: Flag)
    then
      if a reminder for user, version, and leadMinutes exists,
        return first = false
      otherwise add one with sentAt now and return first = true

queries
  _preferences (user: User) : one (leadMinutes: Number, timeZone: String)
    Returns the user's default, or 60 minutes in America/New_York.

  _preferencesFor (users: set of User) : one (preferences: set of Preference)
    Returns each supplied user's default, with defaults when unset.

  _gatheringChoices (user: User) : one (choices: set of Choice)
    Returns the user's own per-gathering choices.

  _choicesFor (users: set of User, gatherings: set of Gathering)
    : one (choices: set of Choice)
    Returns those users' choices for those gatherings. Internal to reminders.

  _recorded (user: User, version: Version, leadMinutes: Number)
    : one (recorded: Flag)
    Answers whether the reminder at that time was already sent.
```

**Notes.** Reminding never reads Gathering's state. A reaction supplies the confirmed gatherings and attendees (below), and the Reminders composition checks with Gathering that a person is invited before saving their choice. Per-gathering times answer user feedback that events differ in importance: someone can ask for a week's, a day's, and an hour's notice before a trip, and none for a quick coffee, without changing their default. A second round of feedback asked for longer notice for important events, so times range up to 4 weeks, entered in minutes, hours, days, or weeks, and long reminders read in days and weeks ("starts in 2 weeks", "starts in 1 day 4 hours"). A choice is keyed by gathering rather than version, so it survives the organizer's edits; recording per version and time means an edited, reconfirmed gathering produces fresh reminders, while cancelled, withdrawn, or merely proposed gatherings produce none. A choice can be made while a gathering is still proposed and takes effect once it is confirmed. Reminders recorded before per-gathering times existed count as already sent for every time. The time zone is the browser's, saved with the default, so emailed times read in local time.

## Contacting

```text
concept Contacting

purpose reach a person outside the app at an address they have proven
  they control

principle a user enters an email address and receives a short code there.
  Entering the code proves the address is theirs, and only then can
  messages be emailed to them. They can turn email reminders off or
  remove the address at any time. Repeating a message with the same
  source key queues it once.

types
  external User

state
  a set of Contacts with
    a user User
    an optional email String
    an optional pendingEmail String
    an optional codeVerifier String
    an optional codeExpiresAt DateTime
    a codeAttempts Number
    an optional codeSentAt DateTime
    an emailReminders Flag

  a set of Emails with
    a user User
    a sourceKey String
    a to String
    a subject String
    a text String
    a createdAt DateTime
    an optional sentAt DateTime
    an optional cancelledAt DateTime
    a kind String
    an attempts Number
    a nextAttemptAt DateTime
    unique user and sourceKey

actions
  requestVerification (user: User, email: String) : return ()
    where email is a valid address and no code was sent to user
      in the last minute
    then
      set pendingEmail and a new six-digit code expiring in 15 minutes
      queue an email containing the code to that address
      return

  verify (user: User, code: String) : return (email: String)
    where user has an unexpired pending code with fewer than five
      attempts, and code matches it
    then
      make pendingEmail the verified email and clear the code
      return email

  removeEmail (user: User) : return ()
    then
      clear the verified and pending addresses and the code
      cancel unsent queued emails for this user
      return

  setEmailReminders (user: User, enabled: Flag) : return ()
    then
      save enabled as the user's email reminder preference
      if disabled, cancel unsent notification emails, retaining verification codes
      return

  sendToUser (user: User, sourceKey: String, subject: String, text: String)
    : return (queued: Flag)
    then
      if user has a verified email with email reminders on, queue the
        email once per sourceKey and return queued = true
      otherwise return queued = false

  markSent (email: Email) : return ()
  markFailed (email: Email) : return ()
    then add an attempt and back off the next attempt

queries
  _contact (user: User) : one (email, pendingEmail, emailReminders)
  _pendingEmails (now: DateTime) : one (emails: set of Email)
    Internal to delivery; never a public endpoint.
```

**Notes.** Verifying before sending keeps OpenTime from emailing someone who never asked for it. Codes are stored only as a derived hash, expire after 15 minutes, and allow five attempts; a new code can be requested once a minute. A changed address stays pending, and reminders keep going to the old verified address until the new one is confirmed. Delivery uses a free provider (Resend or Brevo) chosen by environment settings; a worker sends queued emails and retries failures with backoff, giving up after five attempts. Without email, reminders still appear in the app.

Signup offers email and an email-reminder preference as optional fields. Adding an address leads to its confirmation step in Settings, while all app features remain available. Settings can toggle email reminders during pending confirmation or afterward. Turning them off cancels queued, unsent notification email but leaves verification codes available; email already in flight cannot be recalled. In-app notices and reminders are independent of this preference.

## Who Receives Reminders, and How

Every attendee of a confirmed gathering is reminded in the app. Email is an addition that depends on the person's email setup:

| Situation | In-app reminder | Email reminder |
| --- | --- | --- |
| No email added | Yes | No |
| Email added but not verified yet (code sent, not entered, or expired) | Yes | No; an unverified address is never emailed |
| Verified email, "Email me reminders" on | Yes | Yes, to the verified address |
| Verified email, "Email me reminders" off | Yes | No |
| Changing to a new address that is not verified yet | Yes | Yes, still to the old verified address until the new one is confirmed |
| Email removed | Yes | No |
| Email provider not configured (local development) | Yes | Printed to the server log instead of sent |
| Provider refuses or is down | Yes | Retried with backoff (2, 4, 8, 16 minutes), then dropped after five attempts |

Which gatherings produce a reminder:

| Situation | Reminder? |
| --- | --- |
| Confirmed gathering the person attends, including the organizer | Yes, at their default time before the start |
| They chose their own times for this gathering (up to three) | Yes, once at each chosen time, instead of the default |
| They chose "No reminder" for this gathering | No, for them only; other attendees are unaffected |
| They chose "Use my default" again | Yes, at their default time |
| Several of their times fall due together (e.g. confirmed late) | One reminder, not a burst; all those times count as sent |
| Accepted a proposal that is not confirmed yet | No; a proposal is not a commitment until confirmed |
| Joined a confirmed gathering late | Yes |
| Withdrew, gathering was cancelled, or was never confirmed | No |
| Confirmed with less time left than the person's lead time | Yes, on the next check, saying the real time left ("starts in 20 minutes") |
| Gathering already started | No |
| Organizer edits the time and reconfirms | Yes, new reminders for the new version at the person's same chosen times; earlier reminders are not repeated |
| Person changes their times after a reminder was sent | A time already sent for that version is not sent again; newly added times that are still ahead are |
| Server was down at the reminder time | Sent when it is back, if the gathering has not started |

The worker checks every 15 seconds, so a reminder arrives within about 15 seconds of its time. Without a saved default, the lead time is 1 hour and emailed times use America/New_York; saving a default also saves the browser's time zone. Per-gathering times are set from the gathering's card and follow the same email rules as default reminders. Each upcoming gathering card states whether and how its reminder will arrive ("Reminders start once this plan is confirmed", "Reminders start if you join this plan", or "You'll get it in Notifications" with or without "and by email"), so people can tell a reminder that is not due yet from one that will never come.

## Essential Reactions

Requesting represents requests someone makes to the app, rather than another concept we need to design. For a request that requires signing in, the app first uses Authenticating to identify the user from their session. It then checks whether that user is allowed to perform the requested action. The authentication result must belong to the request being handled. Another user's successful authentication cannot authorize this request. If authentication or a permission check fails, the requested action does not happen.

Queries beginning with an underscore retrieve facts without changing state. They are internal to the application and are not unrestricted public endpoints. Each query result below belongs to the indicated request or triggering action. A missing required row prevents the reaction. Responses and notices go only to the specified requester or recipients.

### Invite someone to a group

```text
when
  Requesting.inviteMember(session, group, invitee)
  and Authenticating.authenticate(session) returns user
    within that request's flow
where
  Authenticating._exists(invitee) returns exists = true
then
  Grouping.invite(user, group, invitee)
```

**Notes.** Grouping's own preconditions require an active group and its owner. Creating, accepting, declining, leaving, removing, and closing use the same authentication pattern and their corresponding Grouping actions. A group-invitation view retrieves `_membership(user, group)` and `_getGroup(group)`; only a current member or pending invitee receives its details. `_groupsFor(user)` supplies the authenticated user's group list. The reactions below authenticate requests to retrieve a join URL or join through it.

### Retrieve a group's join link

```text
when
  Requesting.viewGroupJoinLink(session, group)
  and Authenticating.authenticate(session) returns user
    within that request's flow
where
  Grouping._getGroup(group) returns owner = user and status = ACTIVE
  Grouping._joinUrl(group) returns url
then
  respond to that requester with url
```

**Notes.** The owner retrieves the link to share through an existing conversation. The link permits authenticated users to request membership; it does not reveal openings or group details before they join.

### Join through a shared link

```text
when
  Requesting.joinGroup(session, url)
  and Authenticating.authenticate(session) returns user
    within that request's flow
then
  Grouping.join(user, url)
```

**Notes.** Authentication establishes the joining account. Grouping checks that the URL identifies an active group and that the user is eligible to join. Opening a link alone does not establish membership. Removed users require a new invitation from the owner.

### Creating an opening

```text
when
  Requesting.createOpening(session, start, end)
  and Authenticating.authenticate(session) returns user
    within that request's flow
then
  AvailabilitySharing.create(user, start, end)
```

**Notes.** Users can only create openings for themselves. Openings cannot overlap with existing ones. Upon creation, openings are not shared with anyone.

### Publish an opening to selected groups

```text
when
  Requesting.publishOpening(session, opening, groups)
  and Authenticating.authenticate(session) returns user
    within that request's flow
where
  for every group in groups, Grouping._getGroup(group) returns
    status = ACTIVE and members containing user
then
  AvailabilitySharing.publish(user, opening, groups)
```

**Notes.** Revision uses the same membership check for every group in the replacement audience set and invokes `AvailabilitySharing.revise`. Withdrawal requires authentication and invokes `withdraw`, whose owner check prevents changes to another person's opening. `_owned(user)` supplies the authenticated user's opening editor. Group membership is checked again whenever overlaps are requested, so leaving or closing a group stops its use of an opening immediately without modifying that opening.

### Discover a current group overlap

```text
when
  Requesting.findOverlap(session, group, from, to, duration)
  and Authenticating.authenticate(session) returns user
    within that request's flow
where
  Grouping._getGroup(group) returns status = ACTIVE and members
  user is in members, members contains at least two users,
    from is before to, and duration is positive
  internal reads obtain current membership, shared intervals,
    and confirmed commitments
  each member's usable intervals are the union of their shared intervals
    minus the union of their committed intervals
  overlaps are the intersection of every member's usable intervals,
    restricted to continuous intervals at least duration long
then
  if overlaps exist, respond with those full-group intervals ordered by start
  otherwise, find intervals meeting duration for the largest available
    subset of at least two members and respond with available counts,
    total count, and names of members without usable time there
```

**Notes.** The MVP shows complete-group overlaps first. Only when none exist does it show the best partial-group times, naming members unavailable at each time. A member without a matching shared opening contributes no usable time. The response never includes individual opening intervals, audiences, or details of conflicting gatherings, but naming unavailable members reveals more than the original aggregate-only design. We should test this disclosure with users. A changed opening or membership is reflected on the next calculation. Confirmed Gathering commitments mask conflicting time; edits, withdrawal, and cancellation release them. Alpha reads membership, openings, commitments, and display names sequentially using one request-time instant. A concurrent change can make a displayed result stale; users review details and invitees decide whether to accept.

### Search for time with selected group members

The authenticated requester chooses at least one distinct other current group member. The read coordinator checks the requester's and selected members' membership before reading shared openings and commitments. It automatically includes the requester and intersects only those members’ usable time. The response contains common intervals and has no partial fallback. A proposal started from a result preselects those invitees, who still choose whether to accept.

This lets someone plan with specific friends even when the largest available subset would omit them. A pair search can reveal when another member has shared an opening within the requester’s own shared time. The opening editor describes that disclosure, and the endpoint returns neither individual openings nor reasons for unavailability.

The response deliberately has no per-member counts. With counts, choosing one other person would reveal their whole shared schedule, including times when the requester is not free; returning only common intervals limits disclosure to the requester's own free time. User testing showed the cost of this choice: the calendar drew every non-common time gray, the same gray that means "filtered out or in the past" in whole-group search, so a participant thought the calendar was broken. The calendar now keeps the same privacy and reads like whole-group search: within the searched range, times when everyone selected is free use the "everyone available" teal, other times look empty like "no one free", and gray again means only "outside the filters or in the past". A notice above the calendar names who is included and says that only times when all of them are free are shown, and the legend reads "All of you are free", "Not all of you are free", and "Filtered out". This is a presentation change only; the endpoint and its response are unchanged.

### Propose a gathering

```text
when
  Requesting.proposeGathering(session, group, invitees,
    purpose, activity, place, start, end)
  and Authenticating.authenticate(session) returns user
    within that request's flow
where
  Grouping._getGroup(group) returns status = ACTIVE and members
  user and every invitee are in members
then
  Gathering.propose(user, group, invitees, purpose,
    activity, place, start, end)
```

**Notes.** Gathering validates its interval, required details, invitees, and the organizer's existing commitments. Selected overlap times are suggestions, not reservations. The proposal and edit forms show a week calendar under the From and Until fields: dragging on a day fills them and typing in them moves the chosen time, because the calendar shows and edits the same two values rather than keeping its own. It shades only the times when the organizer and every chosen invitee are free, using the same selected-member search and privacy rule as Find a time, so it reveals nothing Find a time would not. Gatherings are one-time; repeating gatherings are out of scope. A proposal does not block anyone's openings. Invitations can be shared using the gathering's ordinary application URL. Opening it still requires authentication and participation in that gathering.

### Invite another person to a gathering

```text
when
  Requesting.inviteToGathering(session, gathering, version, invitee)
  and Authenticating.authenticate(session) returns user
    within that request's flow
where
  Gathering._get(gathering) returns context
  Grouping._getGroup(context) returns status = ACTIVE and members
  user and invitee are in members
then
  Gathering.invite(user, gathering, version, invitee)
```

**Notes.** Gathering checks that user is the organizer and version is current. Additional invitees must be current group members. Inviting someone before or after confirmation does not change existing acceptances or attendance.

### Edit a gathering

```text
when
  Requesting.editGathering(session, gathering, expectedVersion,
    purpose, activity, place, start, end)
  and Authenticating.authenticate(session) returns user
    within that request's flow
then
  Gathering.edit(user, gathering, expectedVersion,
    purpose, activity, place, start, end)
```

**Notes.** Only the organizer may edit the current version. Editing returns the gathering to PROPOSED and requires fresh acceptance and confirmation. The interface explains that editing a confirmed gathering releases its previous commitments. Adding an invitee alone uses invite instead.

### Accept and confirm the version shown

```text
when
  Requesting.acceptGathering(session, gathering, version)
  and Authenticating.authenticate(session) returns user
    within that request's flow
then
  Gathering.accept(user, gathering, version)
```

**Notes.** The request includes the version the user reviewed. Gathering rejects stale versions and conflicting commitments. Accepting a confirmed version immediately adds the user to its attendees, and accepting a proposal awaits confirmation. Existing invitees retain their response rights after leaving the originating group.

```text
when
  Requesting.confirmGathering(session, gathering, version, expectedAttendees)
  and Authenticating.authenticate(session) returns user
    within that request's flow
then
  Gathering.confirm(user, gathering, version, expectedAttendees)
```

**Notes.** The organizer's view obtains version and accepted through `Gathering._get`. The request submits both, using accepted as expectedAttendees. Gathering checks commitments, then conditionally updates the current version and accepted roster in one document. If those details changed, confirmation does not occur and the organizer refreshes before retrying. Cross-instance commitment races remain an Alpha limitation. Requests to decline, withdraw, or cancel follow the same authentication pattern and include gathering and the version shown to the requester. They invoke `Gathering.decline(user, gathering, version)`, `Gathering.withdraw(user, gathering, version)`, or `Gathering.cancel(user, gathering, version)`. Each action enforces its own role and status requirements.

### View a gathering and flag changed willingness

**Implemented for Beta.** Both list and detail views compute the requester's `reviewNeeded` flag from Gathering's authorized query results and AvailabilitySharing's own-opening query through a pure Sync Engine computation. Editing an opening never silently changes a confirmed attendance record. Openings need not be shared with this group to cover the person's commitment, and adjacent openings count as continuous coverage.

```text
when
  Requesting.viewGathering(session, gathering)
  and Authenticating.authenticate(session) returns user
    within that request's flow
where
  Gathering._get(gathering) returns details, including version,
    organizer, invitees, accepted, purpose, start, end, status, and attendees
  user is organizer or is in invitees
  Gathering._responses(gathering) returns responses
  AvailabilitySharing._owned(user) returns own openings
  reviewNeeded is true exactly when gathering is CONFIRMED,
    has not started, user is in attendees, and the union of user's
    current free-time openings do not cover [start, end)
then
  respond to that requester with the gathering details, responses,
    and their own reviewNeeded flag
```

**Notes.** The flag is shown as "Outside your current openings" and does not change attendance. It can also appear when someone deliberately accepts an invitation outside their openings. A person may keep their commitment, update an opening, or explicitly withdraw. Other users' openings and review flags are not returned. `_forUser(user)` supplies the authenticated user's gathering list, including pending invitations. For a cancelled or expired proposal, the view explains that no further responses are accepted. The view returns the version used in subsequent response and confirmation requests.

### Notify a group invitee

```text
when
  Grouping.invite(user, group, invitee) completes
where
  Grouping._getGroup(group) returns name
then
  Notifying.notify(invitee,
    sourceKey = this invitation occurrence and GROUP_INVITATION,
    message = "You have been invited to " followed by name,
    destination = the application path for group)
```

**Notes.** Only the named invitee receives this notice. Re-inviting after a decline creates a new action occurrence and therefore a new notice. A removed invitation may leave an older notice, but following it does not restore access or membership.

### Notify members when a group is closed

```text
when
  Grouping.close(user, group) completes
where
  Grouping._getGroup(group) returns name
  members are the users whose memberships were MEMBER when it closed,
    excluding user
  invitees are the users whose memberships were PENDING when it closed
then
  for each recipient in members, Notifying.notify(recipient,
    sourceKey = this closure occurrence and GROUP_CLOSED,
    message = name followed by " was closed by its owner",
    destination = the application path for group)
  for each recipient in invitees, Notifying.notify(recipient,
    sourceKey = this closure occurrence and GROUP_CLOSED,
    message = name followed by " was closed, so its invitation no longer applies",
    destination = the application path for group)
```

**Notes.** Groups close only when their owner explicitly closes them; nothing closes a group automatically, so this reaction runs only for that deliberate action. A refused close (not the owner, or already closed) sends nothing. The owner is not notified, and people who declined, left, or were removed are not either, because the group no longer concerns them. Pending invitees learn that their invitation no longer applies instead of seeing it silently disappear. Recipients are fixed in the same write that closes the group, so someone who joins at that moment is either notified or the close is retried with the new roster. A closed group leaves everyone's group list; the notice names it, and following its destination reports that the group is no longer available, with no access restored. Closure does not cancel existing gatherings, so their participants keep their own gathering notices.

### Notify gathering invitees

```text
when
  Gathering.propose(organizer, context, invitees, purpose,
    activity, place, start, end) returns gathering, version
then
  for each invitee, Notifying.notify(invitee,
    sourceKey = this proposal occurrence and GATHERING_INVITATION,
    message = "You have been invited to " followed by activity,
    destination = the application path for gathering)
```

**Notes.** Recipients and activity come from that particular proposal's inputs, and gathering comes from its output. The notice prompts a response without treating delivery or reading as acceptance.

### Notify an additional invitee

```text
when
  Gathering.invite(user, gathering, version, invitee) completes
then
  Notifying.notify(invitee,
    sourceKey = this invitation occurrence and GATHERING_INVITATION,
    message = "You have been invited to a gathering",
    destination = the application path for gathering)
```

**Notes.** This applies before or after confirmation. The invitee reviews the current version and decides whether to accept it. Reading the notice does not establish attendance.

### Notify invitees of an edit

```text
when
  Gathering.edit(user, gathering, expectedVersion,
    purpose, activity, place, start, end) returns version, affectedUsers
then
  for each recipient in affectedUsers, Notifying.notify(recipient,
    sourceKey = this edit occurrence and GATHERING_EDITED,
    message = "The gathering changed; review and respond to the new version",
    destination = the application path for gathering)
```

**Notes.** Recipients come from the edit's output. Previous acceptances do not apply to the new version. Any response must identify the version the recipient reviewed.

### Notify affected people of acceptance

```text
when
  Gathering.accept(user, gathering, version) returns joined, affectedUsers
where
  message is "A participant joined the confirmed gathering" if joined,
    otherwise "An invitee accepted your proposal"
then
  for each recipient in affectedUsers, Notifying.notify(recipient,
    sourceKey = this acceptance occurrence and GATHERING_ACCEPTED,
    message = message,
    destination = the application path for gathering)
```

**Notes.** Accepting a proposal notifies the organizer. Joining a confirmed gathering notifies its existing attendees. Recipients come from the action's output rather than a later roster query. The accepting user receives their result directly.

### Notify the organizer of a decline

```text
when
  Gathering.decline(user, gathering, version) completes
where
  Gathering._get(gathering) returns organizer
then
  Notifying.notify(organizer,
    sourceKey = this decline occurrence and GATHERING_DECLINED,
    message = "An invitee declined the gathering",
    destination = the application path for gathering)
```

**Notes.** Declining does not change existing attendance. The destination shows current responses rather than treating the notice as current state.

### Notify attendees of confirmation

```text
when
  Gathering.confirm(user, gathering, version, expectedAttendees)
    returns attendees
then
  for each recipient in attendees excluding user, Notifying.notify(recipient,
    sourceKey = this confirmation occurrence and GATHERING_CONFIRMED,
    message = "Your gathering has been confirmed",
    destination = the application path for gathering)
```

**Notes.** Only confirmed attendees receive this notice, using the returned roster. The organizer receives confirmation directly. Other invitees retain their invitations and may accept the current version before it starts, and they are not told that they committed.

### Notify affected people of withdrawal

```text
when
  Gathering.withdraw(user, gathering, version) returns affectedUsers, status
where
  status is PROPOSED or CONFIRMED
then
  for each recipient in affectedUsers, Notifying.notify(recipient,
    sourceKey = this withdrawal occurrence and GATHERING_WITHDRAWAL,
    message = "A participant has withdrawn from the gathering",
    destination = the application path for gathering)
```

**Notes.** Recipients are the organizer for a proposal or the remaining attendees for a confirmed gathering. This reaction applies when withdrawal leaves the gathering open. No explanation for withdrawal is collected or disclosed.

### Notify affected people of automatic closure

```text
when
  Gathering.withdraw(user, gathering, version) returns affectedUsers, status
where
  status is CANCELLED
then
  for each recipient in affectedUsers, Notifying.notify(recipient,
    sourceKey = this withdrawal occurrence and GATHERING_CANCELLED,
    message = "The gathering closed because only the organizer remained and no invitations were pending",
    destination = the application path for gathering)
```

**Notes.** Closure occurs within withdraw only when the organizer is the sole remaining attendee and no current-version responses are PENDING. The withdrawing user receives the result directly. The two withdrawal notification reactions are mutually exclusive.

### Notify invitees of organizer cancellation

```text
when
  Gathering.cancel(user, gathering, version) returns affectedUsers
then
  for each recipient in affectedUsers, Notifying.notify(recipient,
    sourceKey = this cancellation occurrence and GATHERING_CANCELLED,
    message = "The gathering has been cancelled",
    destination = the application path for gathering)
```

**Notes.** Recipients come from cancel's output, so clearing attendance does not lose the notification audience. Notification deliveries reuse their sourceKey when retried. A notification failure does not undo the gathering transition.

### View and acknowledge personal notices

```text
when
  Requesting.viewInbox(session)
  and Authenticating.authenticate(session) returns user
    within that request's flow
where
  Notifying._inbox(user) returns notices
then
  respond to that requester with notices
```

**Notes.** Marking a notice read follows the same authentication pattern and invokes `Notifying.markRead(user, notice)`. The concept's recipient check prevents acknowledging another person's notice. Following a destination uses the group or gathering access checks above rather than trusting the notification path.

### Remind attendees before a confirmed gathering

```text
when
  the reminder clock ticks at now
where
  Gathering._startingBetween(now, now + 4 weeks) returns gathering,
    version, activity, place, start, and attendees
  Reminding._preferencesFor(attendees) returns each attendee's default
    leadMinutes and timeZone
  Reminding._choicesFor(attendees, gatherings) returns their
    per-gathering choices
  an attendee's times are their choice for gathering if any, else
    their default; due times are those with now at least start - time
  Reminding._recorded(attendee, version, time) returns recorded = false
    for at least one due time
then
  Notifying.notify(attendee, sourceKey = "reminder:" + version + ":"
      + the shortest unsent due time,
    message = "Reminder: " + activity + " at " + place + " starts in ...",
    destination = the application path for gathering)
  Contacting.sendToUser(attendee, the same sourceKey,
    subject and text with the start in the attendee's time zone)
  Reminding.record(attendee, gathering, version, time)
    for each unsent due time
```

**Notes.** Every step is idempotent by source key or by version and time, so a missed or repeated tick never duplicates a reminder. When several of a person's times are due at once, for example because the gathering was confirmed late, they get one reminder with the real time remaining, and all those times are recorded. An empty choice gives no due times, so that person is not reminded. Late joiners are attendees and are reminded; people who withdrew, proposals, cancelled gatherings, and gatherings that already started are not.

### Choose reminder times for one gathering

```text
when
  Requesting.setGatheringReminders(session, gathering, leadMinutes)
  and Authenticating.authenticate(session) returns user
    within that request's flow
where
  Gathering._visibleTo(user, gathering) returns allowed = true
then
  Reminding.setGatheringReminders(user, gathering, leadMinutes)
```

**Notes.** Only the organizer and invitees of the current version may set reminders for a gathering; anyone else is refused with GATHERING_FORBIDDEN, and nothing is saved. Returning to the default follows the same check and invokes `Reminding.resetGatheringReminders(user, gathering)`. Listing returns the user's default and their own choices only, so nobody sees another person's reminder times.

### Manage reminder and email settings

```text
when
  Requesting.saveReminders(session, leadMinutes, timeZone)
  and Authenticating.authenticate(session) returns user
    within that request's flow
then
  Reminding.setPreferences(user, leadMinutes, timeZone)
```

**Notes.** Requesting and confirming an email code, turning email reminders off, and removing the address follow the same pattern with `Contacting.requestVerification`, `verify`, `setEmailReminders`, and `removeEmail`. Responses never contain codes; the code reaches the person only by email.

## Roles of the Concepts

Authenticating identifies the account responsible for each request. Grouping establishes which people belong to a planning audience. AvailabilitySharing records when invitations would be welcome, while Gathering records responses and definite commitments. This separation lets a person change their openings without rewriting a confirmed plan. Notifying draws attention to invitations and changes without deciding what anyone has accepted. Reminding decides when each attendee should be reminded of a confirmed plan, by default or at times they chose for that plan, and Contacting delivers those reminders by email only to addresses people have verified.

All external User types are bound to Authenticating's User. AvailabilitySharing's Audience and Gathering's Context are bound to Grouping's Group. These are identities, not objects whose fields another concept may read. Reactions retrieve the necessary facts through each concept's queries and pass values through its actions. Group overlaps combine authorized openings with confirmed commitments showing complete-group intervals first, then the best partial-group intervals with counts and unavailable members if no complete-group time exists. Confirmation, withdrawal, and cancellation change these calculated overlaps without deleting or copying opening records.

Beta includes all seven concepts, dated openings, versioned gathering proposals, in-app notifications, and reminders in the app and by verified email. Its central distinction is between belonging to a group, welcoming an invitation, accepting specific details, and having a confirmed plan. Each requires its own explicit evidence, and none is inferred from silence or an empty calendar.
