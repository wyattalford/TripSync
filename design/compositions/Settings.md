# Settings composition

Authenticated users manage only their own reminder and email settings. The reminder time saved here is the default for the confirmed gatherings they attend; the [Reminders composition](Reminders.md) lets them override it for individual gatherings. An email address is used only after the user enters the code sent to it, and email reminders can be turned off or the address removed at any time. Responses never include verification codes.

Email stays optional for signup and all app features. The registration form can collect an optional address and reminder preference; after account creation and sign-in, it saves that preference and requests a code through these existing endpoints, then opens Settings for confirmation. Users can leave and return to confirmation without losing access to the app. The reminder toggle is available for both pending and verified addresses. Turning it off cancels unsent queued notification emails while retaining confirmation emails. Removing an address cancels unsent queued emails; messages already in flight cannot be recalled.

A background worker (not an endpoint) reads confirmed gatherings starting soon through `Gathering._startingBetween`, each attendee's default through `Reminding._preferencesFor` and any per-gathering times through `Reminding._choicesFor`, and sends one reminder per gathering version and chosen time: `Notifying.notify` for the in-app notice and `Contacting.sendToUser` for email, then `Reminding.record`. Every attendee gets the in-app reminder; `Contacting.sendToUser` queues an email only when the attendee has a verified address with email reminders on, so people without email, with an unverified address, or with email turned off are reminded only in the app. A second worker delivers queued emails through the configured free provider.

The endpoints are [settings](reaction:OpenTime.Settings.Get), [save reminder time](reaction:OpenTime.Settings.SaveReminders), [request an email code](reaction:OpenTime.Settings.RequestEmailCode), [verify email](reaction:OpenTime.Settings.VerifyEmail), [remove email](reaction:OpenTime.Settings.RemoveEmail), and [email reminders on or off](reaction:OpenTime.Settings.SetEmailReminders).

```endpoints
OpenTime.Settings.Get at /settings/get
OpenTime.Settings.SaveReminders at /settings/reminders
OpenTime.Settings.RequestEmailCode at /settings/email/request
OpenTime.Settings.VerifyEmail at /settings/email/verify
OpenTime.Settings.RemoveEmail at /settings/email/remove
OpenTime.Settings.SetEmailReminders at /settings/email/reminders
```
