# Summary of Lessons

This summary collects the key design flaws and opportunities found in our two F6 user studies of OpenTime, explains each one, proposes an improvement, and classifies it by level and severity.

| Study | Conducted by | Participant | Date | Tasks |
| --- | --- | --- | --- | --- |
| 1 | Anthony | Participant 1, an MIT student who had used When2Meet | Saturday, December 5, 2026 | All nine tasks in the [task list](task-list.md); see the [Study 2 report](study-report-1.md) |
| 2 | Varun | Participant 2 (NC) | Sunday, December 6, 2026 | All nine tasks in the [task list](task-list.md); see the [Study 2 report](study-report-2.md) |

## Classification

**Level** follows the course's three design levels:

- **Conceptual:** the user's model of what the app does differs from what it does (concepts, states, what a result means).
- **Linguistic:** the wording, labels, or symbols do not communicate the intended meaning.
- **Physical:** the controls, input methods, or layout make an action hard to perform.

**Severity:**

- **Critical:** the participant could not complete a task, or a core guarantee of the app was misunderstood.
- **Major:** the participant completed the task with clear difficulty, extra effort, or a wrong conclusion.
- **Minor:** a hesitation, annoyance, or suggestion that did not affect the outcome.

## Overview

| # | Lesson | Type | Level | Severity | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | Selected-member search showed every time as gray | Flaw | Conceptual | Critical | Fixed |
| 2 | "Who will come" was read from availability, not commitments | Flaw | Conceptual | Major | Open |
| 3 | Drag-to-select availability did not behave as expected | Flaw | Physical | Major | Fixed |
| 4 | Entering repeated availability is tedious | Opportunity | Conceptual | Major | Fixed |
| 5 | Reminder email was not observed during the session | Flaw (unverified) | Conceptual | Major | Fixed |
| 6 | Custom reminder times were too short and could not mix units | Flaw | Physical | Minor | Partly fixed |
| 7 | Started a proposal before finding a time | Flaw | Conceptual | Minor | Fixed |
| 8 | "Purpose" and "Activity" seemed redundant | Flaw | Linguistic | Minor | Open |
| 9 | Date fields did not open a calendar on click | Flaw | Physical | Minor | Fixed |
| 10 | Joining by link should preview the group | Opportunity | Conceptual | Minor | Open |
| 11 | Feedback appears far from the action | Flaw | Physical | Minor | Open |
| 12 | Renaming a group is hard to discover | Flaw | Linguistic | Major | Open |

## Design flaws and opportunities

### 1. Selected-member search showed every time as gray

**Observation.** For the task of finding a time without Jesse, Participant 1 chose "You and selected members", which was the intended approach, and found the whole calendar gray: "that is weird… It shouldn't be all grayed out." Switching back to "Everyone in the group" showed times again. The moderator recorded it as a bug, and Participant 1 could not complete the task as written.

**Explanation.** The recording does not show whether no qualifying time existed or whether something failed. Either way the design made the situation unreadable. For privacy, selected-member search returns only times when *everyone selected* is free, so every other time is drawn gray. In whole-group search, gray means "filtered out or in the past" and partial availability appears as lighter teal. The same gray therefore meant two different things, and an empty result looked like a broken calendar.

**Improvement.** Reserve gray for "filtered out or in the past" in both modes, draw non-shared times as empty (white) like "no one free" in whole-group search, and use the same dark teal for "everyone selected is free". When no time qualifies, say so in the calendar itself and suggest a wider range or shorter duration. We should not show per-person counts here: selecting one member at a time would reveal each person's individual availability, which our [design summary](../design/design-summary.md) commits to avoiding. Before relying on this explanation, we should also reproduce the session's data to rule out a separate bug.

**Status.** Fixed. After discussing the privacy trade-off as a team, we kept the rule of showing only times when everyone selected is free and made it clear instead. In the selected-member view, those times now use the same teal as "everyone available" in whole-group search, other times look empty rather than gray, and gray again means only "outside your filters or in the past". A notice above the calendar names who is included ("Showing only times when you and Walker are all free"), and the legend reads "All of you are free", "Not all of you are free", and "Filtered out". The server and its privacy guarantees are unchanged.

### 2. "Who will come" was read from availability, not commitments

**Observation.** Asked to "check who is now expected to come" after changing their free time, Participant 1 answered from the availability calendar: "everyone can be there 9 to 10. And then there will be 2 of us there from 10 to 11". They did not refer to accepted responses or the confirmed roster.

**Explanation.** OpenTime's central distinction is between being free, accepting an invitation, and being confirmed. The participant treated shared free time as attendance, which is the confusion our [problem framing](../design/problem-framing.md) warns about. The availability view was the most visible source of "who," while the gathering card lists accepted and pending people only as plain text.

**Improvement.** On each gathering card, lead with a clear "Coming" list (confirmed attendees) and a separate "Waiting on" list, with status tags in the colors from the visual design study. In Find a time, label results as "free, not committed". When someone's free time changes, point them to the gathering card for who is actually coming.

### 3. Drag-to-select availability did not behave as expected

**Observation.** Participant 1 tried to drag across the calendar to mark free time, as in When2Meet, then said "oh crap. Why is that?… I'm used to just dragging and… highlighting the boxes… I guess that's a little unintuitive". They switched to entering each opening in the form below.

**Explanation.** The calendar supports click-and-drag, so the gesture Participant 1 expected exists, but it did not produce what they expected. The recording does not show whether the drag failed, selected a different range, or opened the editor unexpectedly. Because Participant 1 recognized the When2Meet pattern immediately, any difference from that familiar behavior is especially noticeable.

**Improvement.** Reproduce the drag on a trackpad and a mouse and fix any failure. Make the selection visible while dragging and keep it on the grid instead of switching to a separate form. A short first-use hint ("Drag across the times you're free") would set the expectation.

**Status.** Fixed. Reproducing the drag with a mouse showed that dragging itself worked and highlighted the cells, but on release the highlight disappeared from the grid and the page jumped down to the "Review your openings" form, so nothing on the calendar showed what had been selected until it was saved. That matches the participant's surprise. The review-then-save step is unchanged, but the selection now stays on the grid as a dashed "Not saved" block until it is saved (when the saved opening replaces it) or cancelled.

### 4. Entering repeated availability is tedious

**Observation.** Participant 1 created openings one by one: "I just have to do this 5 times, probably a total of 7 times", asked for a way to handle "a repeating thing every day", and simplified their schedule to avoid "having to… click around too many different things".

**Explanation.** OpenTime deliberately uses dated openings, so old availability is not assumed to continue. That protects people from being invited at times they no longer want, but the cost is repetition for regular schedules. Because the app depends on people keeping their availability current, this effort threatens adoption.

**Study 2.** Participant 2 (NC) made four identical 3:00 to 8:30 PM openings for Monday to Thursday, one day at a time, and asked for a way to copy a time to more days. Two of two participants hit this, which made it the first change we made after the studies (see Status).

**Improvement.** Add "Repeat" when creating an opening (for example, a "Repeat on" row of day checkboxes, or every weekday for the next two weeks) and "Copy last week", both creating ordinary dated openings that people can still change individually. This keeps the design's guarantee that each opening is a deliberate, dated choice.

**Status.** Fixed. When creating free time, "Repeat weekly" adds a "Repeat on" row of days (defaulting to the opening's own day) and an "Until" date up to a year ahead. A preview states the result ("Every Tue until Jan 11, 2027 · 4 openings"), the dates in view appear on the calendar as dashed "Not saved" blocks, and saving creates every date at once as its own ordinary dated opening, shared with the chosen groups. Dates that overlap an existing opening are skipped and listed. Availability still never continues past the chosen date, and each date can be changed or withdrawn on its own. "Copy last week" was not added, since repeating covers the same need.

### 5. Reminder email was not observed during the session

**Observation.** Participant 1 added and verified an email address (the code email arrived) and set a reminder time, adjusting it to try to receive the reminder sooner. The session ended without anyone confirming that the gathering reminder itself arrived.

**Explanation.** Reminders are sent only for **confirmed** gatherings the person is attending, at their chosen time before the start. The recording does not show whether Fernando's movie gathering was confirmed or whether Participant 1 accepted it, and changing the reminder time near the start may have left no time for it to fire. Nothing on screen told Participant 1 whether a reminder was scheduled, so they could not tell a delay from a failure.

**Improvement.** Show the reminder status on each gathering card, for example "Reminder: 30 minutes before, by email" or "No reminder yet: this plan isn't confirmed".

**Status.** Fixed. Each upcoming gathering card now shows the person's reminder times and, underneath, whether and how they will be reminded: "Reminders start once this plan is confirmed" for a proposal, "Reminders start if you join this plan" for an invitee who has not joined a confirmed plan, and for attendees "You'll get it in Notifications and by email" or, without a verified email, "You'll get it in Notifications. Add an email in Settings to also get it by email." It updates as soon as the email is verified, turned off, or removed in Settings.

### 6. Custom reminder times were too short and could not mix units

**Observation.** Participant 1 liked the preset reminder times and the custom option but noted that custom allowed only minutes and hours: "what if it's… a wedding that you have to know 3 months ahead of time". Later they wanted "hour and minute" together.

**Explanation.** Reminder times were capped at 24 hours and entered in a single unit, which suited same-week plans but not important events.

**Improvement and status.** Partly fixed: reminder times now go up to 4 weeks, can be entered in minutes, hours, days, or weeks, and can be set per gathering. A 3-month notice and mixed units such as "1 hour 30 minutes" are still not supported; a second unit field would cover mixed times, and a longer limit would need the reminder worker to look further ahead.

### 7. Started a proposal before finding a time

**Observation.** To find when everyone could play tennis, Participant 1 first opened the gathering proposal: "it seems like it would probably be a gathering thing". They then went to Find a time and read the member counts correctly.

**Explanation.** The proposal form asks for a time without showing availability, so it looks like the natural starting point, and the app's intended order (find a time, then propose from it) is not visible from the form.

**Improvement.** In the proposal form, add "Find a time that works" next to the time fields, opening Find a time for the chosen group and returning the chosen interval to the form.

**Status.** Fixed differently: rather than sending people to Find a time, the proposal and edit forms now include a week calendar under the time fields that shades when the organizer and every chosen invitee are free. Dragging on it fills the From and Until fields, and typing in them moves the chosen block, so the form itself shows when everyone can come. It uses the same selected-member search and privacy rule as Find a time.

### 8. "Purpose" and "Activity" seemed redundant

**Observation.** "Purpose and activity are all kind of the same thing". Participant 1 entered "exercising" as the purpose and "tennis" as the activity.

**Explanation.** Both labels describe what the gathering is for, so the distinction we intended is not communicated.

**Improvement.** Merge them into one "What" field, or keep both with hints and examples ("What: Tennis" and "Why (optional): Exercise").

### 9. Date fields did not open a calendar on click

**Observation.** While entering the gathering's date, Participant 1 said "it'd be nice if the calendar popped up right away… whenever you click on it".

**Explanation.** The browser's date-time field opens its picker only from its small icon, so clicking the field itself does nothing obvious.

**Improvement.** Open the picker when the field is clicked or focused.

**Status.** Fixed. Clicking anywhere in a date or time field now opens the browser's picker, in every form of the app (proposals, edits, openings, and search filters). Typing still works, and browsers that do not allow opening the picker this way keep their normal behavior.

### 10. Joining by link should preview the group

**Observation.** At the end, Participant 1 suggested testing the join-link feature and said the page shown after opening a link should give "all the relevant information. Like, oh, are these the people that I want to be in the group with?".

**Explanation.** Joining is an explicit choice in our design, but a choice is only informed if people can see what they are joining.

**Improvement.** Before the "Join" button, show the group's name, owner, and member count or names.

### 11. Feedback appears far from the action

**Observation.** In Study 2, when NC created the group and invited friends, confirmations such as "Invitation sent to Jesse" appeared in a banner at the top of the page while NC was working in the group card further down. The banner disappears after five seconds.

**Explanation.** All forms share one status banner at the top of the page. The user acts in one place but has to look somewhere else to learn whether it worked, which widens the gulf of evaluation. NC recovered without help, so the cost was attention rather than errors.

**Improvement.** Show each confirmation or error right below the field or button that triggered it, and keep it until the user's next action.

### 12. Renaming a group is hard to discover

**Observation.** In Study 2, after removing Jesse quickly through "Manage group", NC spent about 45 seconds checking Find a time, Groups and Settings before finding Rename under "Members and group details", and called it not very intuitive.

**Explanation.** Rename sits inside a panel labelled for members, separate from both the group's name and "Manage group", so nothing near the name signals that it can be edited. Participant 1 renamed without help, so the label may only fail for people who look near the name first; it still cost NC clear extra effort.

**Improvement.** Add an Edit button beside the group name so renaming happens in place.

## What worked well

- **First impression and visual design.** Participant 1 liked the hourglass logo and found the sign-in page familiar and clean.
- **Group management.** Creating a group, inviting by username, removing a member, and renaming the group needed no help in Study 1. In Study 2, removing a member was quick but renaming was not (lesson 12).
- **Familiar availability grid.** Participant 1 recognized the When2Meet pattern immediately and called it "pretty intuitive"; clicking a time to pre-fill the form helped.
- **Reading group availability.** Participant 1 used member counts to find times and to reason that a later start would leave too few people, then shortened the game instead.
- **Notifications.** The unread badge drew attention to a new invitation, and the inbox was described as "pretty clean" with a familiar "mark all as read".
- **Email verification.** The verification code arrived and confirmed the address.

## Reflections

- **Familiar patterns are a strength and a risk.** Borrowing from When2Meet made availability instantly understandable, but every difference from it (drag behavior, no repetition) was noticed immediately.
- **Our core distinction needs to be visible, not only correct.** The app stores availability, invitations, and commitments separately, but when asked who was coming, Participant 1 reached for the most visible source, availability (lesson 2).
- **Privacy rules need explanations in the interface.** The selected-member view hides partial availability on purpose, but nothing on screen said so, and the result looked broken (lesson 1).
- **Features without visible state are hard to trust.** Reminders worked behind the scenes but gave no sign of being scheduled (lesson 5).
- **Study design.** Some tasks depended on background setup by the moderator, and the reminder task ended before its outcome could be seen. Future sessions should leave time to see the reminder email arrive and include joining by link.
