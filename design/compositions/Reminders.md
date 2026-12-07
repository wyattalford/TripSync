# Reminders composition

Some plans matter more than others, so each person can set their own reminder times for one gathering, overriding their default from Settings: up to three times (for example a day and an hour before), or no reminder at all. They can return to their default at any time. Only someone invited to the gathering (organizer or invitee, for its current version) can set or reset reminders for it, checked through `Gathering._visibleTo`; the choice affects only their own reminders. A choice can be made while the gathering is still proposed and carries over when the organizer edits it. The list endpoint returns the person's default, all their per-gathering choices, and their own email state (`Contacting._contact`), so each gathering card can show its reminder times and say whether and how they will be reminded: not until the plan is confirmed, only if they join a confirmed plan, or in Notifications with or without email. Nobody else's choices or email state are returned.

The endpoints are [list reminder choices](reaction:OpenTime.Reminders.List), [set reminders for a gathering](reaction:OpenTime.Reminders.SetForGathering), and [return a gathering to the default](reaction:OpenTime.Reminders.ResetForGathering).

```endpoints
OpenTime.Reminders.List at /reminders/list
OpenTime.Reminders.SetForGathering at /reminders/set
OpenTime.Reminders.ResetForGathering at /reminders/reset
```
