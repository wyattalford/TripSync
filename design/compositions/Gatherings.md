# Gatherings composition

Every request is authenticated. Only an active group member may propose to distinct current members of that group. Additional invitations require both organizer and invitee to be current group members. The organizer's proposal counts as acceptance. Invitees can accept or decline the version they reviewed, and silence remains pending. The organizer confirms only the exact currently accepted roster, with at least one other attendee. The organizer can edit the current version before it starts; this preserves the old version and responses, releases any confirmed commitment, and makes all invitees respond afresh. An invited person can accept a confirmed version before its start and immediately join its attendees. An accepted invitee can withdraw; the organizer can cancel. Alpha serializes changes within one app process, checks commitments, and conditionally updates each gathering document; multiple app instances cannot guarantee conflict exclusion. The list and detail views include only gatherings in which the requester has a current response.

The proposal and edit forms include a week calendar tied to their From and Until fields: dragging on a day sets both, and typing in them moves the chosen block, so the two can never disagree. The calendar shades only times when the organizer and all chosen invitees are free, through the existing selected-member search (`/openings/selected-overlap`), which already checks membership and returns only common intervals; no new endpoint or data is involved. Gatherings stay one-time.

The endpoints are [propose](reaction:OpenTime.Gatherings.Propose), [invite](reaction:OpenTime.Gatherings.Invite), [edit](reaction:OpenTime.Gatherings.Edit), [accept](reaction:OpenTime.Gatherings.Accept), [decline](reaction:OpenTime.Gatherings.Decline), [confirm](reaction:OpenTime.Gatherings.Confirm), [withdraw](reaction:OpenTime.Gatherings.Withdraw), [cancel](reaction:OpenTime.Gatherings.Cancel), [list](reaction:OpenTime.Gatherings.List), and [get](reaction:OpenTime.Gatherings.Get).

Both list and detail responses compute the requester's personal `reviewNeeded` flag using their own openings. It is true only for a future confirmed gathering they attend whose full interval is not covered by the union of their openings, including private and adjacent openings. No other person's openings or review flags are returned. This hint never changes attendance.

```computations
gatheringReviewNeeded(start: DateTime, end: DateTime, status: String, attendees: Attendees, openings: OwnedOpenings, user: User, now: DateTime) : Flag
  Answers whether a future confirmed commitment is outside the requester's own openings.

reviewedGatherings(gatherings: GatheringSummaries, openings: OwnedOpenings, user: User, now: DateTime) : ReviewedGatherings
  Adds the requester's reviewNeeded flag to each authorized gathering summary.
```

```endpoints
OpenTime.Gatherings.Propose at /gatherings/propose
OpenTime.Gatherings.Invite at /gatherings/invite
OpenTime.Gatherings.Edit at /gatherings/edit
OpenTime.Gatherings.Accept at /gatherings/accept
OpenTime.Gatherings.Decline at /gatherings/decline
OpenTime.Gatherings.Confirm at /gatherings/confirm
OpenTime.Gatherings.Withdraw at /gatherings/withdraw
OpenTime.Gatherings.Cancel at /gatherings/cancel
OpenTime.Gatherings.List at /gatherings/list
OpenTime.Gatherings.Get at /gatherings/get
```
