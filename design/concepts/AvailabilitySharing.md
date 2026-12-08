# AvailabilitySharing

## Purpose

Communicate when a user is free to selected audiences.

## Principle

A user creates a dated free-time opening and publishes it to selected audiences. They can choose every current group or select particular groups. One opening serves every selected audience. The owner can revise or withdraw it. An opening does not commit its owner to a gathering and stops contributing after its end time. A regular schedule, such as every Tuesday from 2 to 3 PM, is entered once and repeated until a chosen date up to a year ahead; this creates ordinary dated openings, one per date, so availability never continues past the date the owner chose and each date can still be changed on its own.

## Types

```types
external User
external Audience
opaque Audiences
  The set of selected Audience identities for one opening.
opaque SharedIntervals
opaque SelectedUsers
  Intervals contributed to one audience by individual owners; internal to overlap calculation.
opaque OwnedOpenings
  A user's openings with their details and selected audience identities.
opaque OpeningRanges
  Dated start and end pairs, such as the dates produced by repeating one opening weekly on chosen days.
opaque OverlapIntervals
  Continuous common intervals at least the requested duration long, ordered by start.
opaque PartialSuggestions
  Best intervals for the largest available subset when no full-group interval meets the duration, with counts and names of unavailable members.
opaque AvailabilityTimeline
  Continuous intervals with the count of current members available; counts may reveal individual availability in small groups.
opaque AvailabilityWindows
  Intervals with the count of the same members available throughout for at least the requested duration.
```

## State

```state
a set of Openings with
  an owner User
  a start DateTime
  an end DateTime
  an audiences Audiences

Rule: Each opening has start before end.
Rule: An owner's openings do not overlap.
```

## Actions

```actions
create(owner: User, start: DateTime, end: DateTime) : returns (opening: Opening)
  where the interval is invalid or end is not in the future
  then
    refuses INVALID_OPENING "Enter a valid future-ending time range."
  where another opening owned by owner overlaps the interval
  then
    refuses OPENING_CONFLICT "Your openings cannot overlap."
  where the opening is valid and does not overlap another opening
  then
    create an unshared opening
    returns opening

createMany(owner: User, ranges: OpeningRanges, audiences: Audiences) : returns (created: Number, skipped: OpeningRanges)
  where there are no ranges or more than 400, any range is invalid, does not end in the future, or ends more than 366 days from now, or two ranges overlap each other
  then
    refuses INVALID_OPENING "Enter between 1 and 400 valid future time ranges within the next year."
  where the ranges are valid
  then
    create one dated opening shared with audiences for each range that overlaps none of owner's openings, all in one change, and set skipped to the ranges that overlap an existing opening
    returns created, skipped

publish(user: User, opening: Opening, audiences: Audiences) : returns ()
  where opening does not exist
  then
    refuses OPENING_NOT_FOUND "This opening cannot be found."
  where opening does not belong to user
  then
    refuses OPENING_FORBIDDEN "You cannot change this opening."
  where opening belongs to user
  then
    replace the opening's audience set
    returns

shareRange(user: User, audiences: Audiences, from: DateTime, to: DateTime) : returns (updated: Number)
  where audiences is empty or the range is invalid
  then
    refuses INVALID_OPENING "Choose groups and a valid time range."
  where audiences is not empty and from is before to
  then
    add the selected audiences to each of the user's openings that has not ended and intersects the range
    retain existing audiences
    returns updated

revise(user: User, opening: Opening, start: DateTime, end: DateTime, audiences: Audiences) : returns ()
  where opening does not exist
  then
    refuses OPENING_NOT_FOUND "This opening cannot be found."
  where opening does not belong to user
  then
    refuses OPENING_FORBIDDEN "You cannot change this opening."
  where opening has ended, no supplied value changes, or supplied details are invalid
  then
    refuses INVALID_OPENING "Change at least one detail of an active opening to a valid interval."
  where another opening owned by user overlaps the replacement interval
  then
    refuses OPENING_CONFLICT "Your openings cannot overlap."
  where the replacement is valid and does not overlap another opening
  then
    replace interval and audience set
    returns

withdraw(user: User, opening: Opening) : returns ()
  where opening does not exist
  then
    refuses OPENING_NOT_FOUND "This opening cannot be found."
  where opening does not belong to user
  then
    refuses OPENING_FORBIDDEN "You cannot change this opening."
  where opening belongs to user
  then
    remove the opening
    returns
```

## Queries

```queries
_owned(user: User) : many (opening: Opening, start: DateTime, end: DateTime, audiences: Audiences)
  Returns the user's openings, including ended openings, ordered by start then end.

_sharedWith(audience: Audience, from: DateTime, to: DateTime) : many (owner: User, start: DateTime, end: DateTime)
  Returns still-current intervals shared with the audience and clipped to the search range and current time. No rows for an empty or reversed range.

_sharedSnapshot(audience: Audience, from: DateTime, to: DateTime, now: DateTime) : one (intervals: SharedIntervals)
  Returns the same intervals in one internal record for server-side overlap calculation. Never exposed as a public endpoint.

_overlapSnapshot(user: User, group: Audience, from: DateTime, to: DateTime, duration: Number, now: DateTime) : one (allowed: Flag, overlaps: OverlapIntervals, suggestions: PartialSuggestions)
  Uses sequential internal reads of membership, openings, and commitments. Returns full-group overlaps when present; otherwise the best partial-group suggestions. No rows of individual openings are exposed.

_selectedOverlapSnapshot(user: User, group: Audience, invitees: SelectedUsers, from: DateTime, to: DateTime, duration: Number, now: DateTime) : one (allowed: Flag, overlaps: OverlapIntervals)
  Uses the same reads and interval computation. Rejects non-members and includes the requester automatically. Returns only common intervals among the requester and selected current members, using openings shared with the group.

_calendarSnapshot(user: User, group: Audience, from: DateTime, to: DateTime, duration: Number, now: DateTime) : one (allowed: Flag, timeline: AvailabilityTimeline, windows: AvailabilityWindows, total: Number)
  Checks current membership, counts usable shared availability after confirmed commitments, and finds continuous windows of at least duration minutes with the same available members. Returns counts only, never individual openings or member identities.

_ownedSnapshot(user: User) : one (openings: OwnedOpenings)
  Returns only that user's openings as one record for the private editor view.
```
