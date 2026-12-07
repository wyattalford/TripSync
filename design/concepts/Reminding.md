# Reminding

## Purpose

Help attendees remember confirmed plans shortly before they start, as early and as often as each plan matters to them.

## Principle

Each user chooses a default reminder time, from one minute to 4 weeks before a gathering (one hour unless they change it). Because some plans matter more than others, a user can override the default for one gathering: up to three reminder times, such as a week, a day, and an hour before, or no reminder at all, and can later go back to the default. The choice is personal and does not affect anyone else. Each confirmed version of a gathering they attend produces one reminder at each chosen time. Editing a gathering creates a new version, so its new time gets its own reminders, while the person's choice for that gathering carries over.

## Types

```types
external User
external Gathering
external Version
opaque UserSet
  A set of User identities supplied by the reminder worker.
opaque GatheringSet
  A set of Gathering identities supplied by the reminder worker.
opaque LeadTimes
  Up to three distinct reminder times in minutes; an empty set means no reminder.
opaque ReminderPreferences
  Lead times and time zones for the supplied users.
opaque GatheringChoices
  Per-gathering reminder times chosen by users.
```

## State

```state
a set of Preferences with
  a user User
  a leadMinutes Number
  a timeZone String

a set of Choices with
  a user User
  a gathering Gathering
  a leadMinutes LeadTimes
  unique user and gathering

a set of Reminders with
  a user User
  a gathering Gathering
  a version Version
  a leadMinutes Number
  a sentAt DateTime
  unique user and version and leadMinutes

Rule: A lead time is a whole number of minutes from 1 to 40320 (4 weeks). Without a saved preference, it is 60 minutes in America/New_York.
Rule: A choice for a gathering replaces the default for that user and gathering only. Without a choice, the default applies.
Rule: A reminder is recorded once per user, gathering version, and lead time, so changing reminder times after a reminder was sent does not send it again.
```

## Actions

```actions
setPreferences(user: User, leadMinutes: Number, timeZone: String) : returns ()
  where leadMinutes is not a whole number from 1 to 40320, or timeZone is not a known time zone
  then
    refuses INVALID_REMINDER "Choose a reminder time between 1 minute and 4 weeks."
  where the preferences are valid
  then
    save leadMinutes and timeZone for user
    returns

setGatheringReminders(user: User, gathering: Gathering, leadMinutes: LeadTimes) : returns (leadMinutes: LeadTimes)
  where more than three distinct times are given, or any time is not a whole number from 1 to 40320
  then
    refuses INVALID_REMINDER "Choose up to three reminder times between 1 minute and 4 weeks, or no reminder."
  where the times are valid
  then
    save the distinct times, longest first, as user's choice for gathering; an empty set means no reminder
    returns leadMinutes

resetGatheringReminders(user: User, gathering: Gathering) : returns ()
  where always
  then
    remove user's choice for gathering so the default applies again
    returns

record(user: User, gathering: Gathering, version: Version, leadMinutes: Number) : returns (first: Flag)
  where a reminder for user, version, and leadMinutes was already recorded
  then
    set first to false without changing state
    returns first
  where no such reminder exists
  then
    add a reminder with sentAt now and set first to true
    returns first
```

## Queries

```queries
_preferences(user: User) : one (leadMinutes: Number, timeZone: String)
  Returns the user's default lead time and time zone, or the defaults.

_preferencesFor(users: UserSet) : one (preferences: ReminderPreferences)
  Returns default lead times and time zones for each supplied user, using defaults when unset.

_gatheringChoices(user: User) : one (choices: GatheringChoices)
  Returns the user's own per-gathering choices.

_choicesFor(users: UserSet, gatherings: GatheringSet) : one (choices: GatheringChoices)
  Returns the per-gathering choices of the supplied users for the supplied gatherings. Internal to the reminder worker.

_recorded(user: User, version: Version, leadMinutes: Number) : one (recorded: Flag)
  Answers whether the reminder at this lead time was already sent for this version.
```
