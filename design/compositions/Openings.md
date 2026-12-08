# Openings composition

Every endpoint authenticates the request cookie. Users create private dated free-time openings, then publish them to chosen active groups in which they are members. They may select every current group in one step or choose particular groups. They can revise or withdraw only their own openings. The owner-only list returns individual details. The overlap endpoint checks current group membership and returns complete-group intervals, minus confirmed gathering commitments, or partial-group suggestions if none exist; it never returns other people's raw opening or gathering details. Duration is measured in minutes. Gathering purpose is chosen only when proposing a plan.

The endpoints are [create](reaction:OpenTime.Openings.Create), [create repeated openings](reaction:OpenTime.Openings.CreateMany), [publish](reaction:OpenTime.Openings.Publish), [revise](reaction:OpenTime.Openings.Revise), [withdraw](reaction:OpenTime.Openings.Withdraw), [mine](reaction:OpenTime.Openings.Mine), [find overlap](reaction:OpenTime.Openings.FindOverlap), [selected-member search](reaction:OpenTime.Openings.FindSelectedOverlap), and [availability calendar](reaction:OpenTime.Openings.Calendar). Search authenticates the requester and reads membership, shared openings, and confirmed commitments sequentially on Alpha's standalone MongoDB. Full-group search returns common intervals or the best partial-group suggestions. Selected-member search includes the requester and returns only common intervals for the selected current members. The calendar returns availability counts and qualifying windows, not identities or individual opening rows. Results may become stale after a concurrent change.

The Vue shared calendar is the entry point for both group-wide and selected-member planning. Both modes use the same colors: teal for available time (darker for more members, or all selected members), empty for times without it, and gray only for times outside the filters or in the past. Selected-member search receives only common intervals, so the calendar fills the rest of the searched range as "not all of you are free" on the client and names the included people above it; no extra availability is requested or exposed. Choosing a slot opens its detail dialog; proposing it carries the interval and selected invitees into the proposal form. The editor supports multiple dated opening drafts, reviews their times, and shares them with selected current groups. Highlighting today and changing the layout do not change endpoint permissions or persistence. In the personal free-time calendar, a dragged selection stays on the grid as a dashed "Not saved" block while it waits in the review form, until it is saved or cancelled.

[Creating repeated openings](reaction:OpenTime.Openings.CreateMany) saves the dates produced by "Repeat on" (weekly on chosen days, until a date up to a year ahead) as ordinary dated openings in one change, shared with the chosen groups after the same membership check as publishing. Dates that overlap one of the person's existing openings are skipped and returned so the editor can list them; the others are saved together.

[Bulk sharing](reaction:OpenTime.Openings.ShareRange) adds selected current groups to all current and future openings or those intersecting the displayed week, without removing existing audiences. Ended openings are excluded. The update is atomic for the owner's openings and applies to existing openings only.

```endpoints
OpenTime.Openings.Create at /openings/create
OpenTime.Openings.CreateMany at /openings/create-many
OpenTime.Openings.Publish at /openings/publish
OpenTime.Openings.ShareRange at /openings/share-range
OpenTime.Openings.Revise at /openings/revise
OpenTime.Openings.Withdraw at /openings/withdraw
OpenTime.Openings.Mine at /openings/mine
OpenTime.Openings.FindOverlap at /openings/overlap
OpenTime.Openings.FindSelectedOverlap at /openings/selected-overlap
OpenTime.Openings.Calendar at /openings/calendar
```

```computations
fullGroupOverlaps(members: Grouping.Members, openings: AvailabilitySharing.SharedIntervals, commitments: AvailabilitySharing.SharedIntervals, from: DateTime, to: DateTime, now: DateTime, durationMinutes: Number) : AvailabilitySharing.OverlapIntervals
  Combine adjacent openings for each member, subtract confirmed commitments, intersect every current member's usable intervals, clip to the current search range, and retain continuous intervals at least durationMinutes long.
```
