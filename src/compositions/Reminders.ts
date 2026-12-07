import { endpoint, receive, respond } from "@mit-sdg/sync-engine/boundary";
import { where } from "@mit-sdg/sync-engine/language";
import { concepts } from "../concepts.ts";
import { validateReminderRequest } from "../reminderValidation.ts";

const { Authenticating, Contacting, Gathering, Reminding } = concepts;
const options = { validators: { input: validateReminderRequest } };

// Also returns the person's own email state so each gathering card can say how they will be reminded.
const List = endpoint(
  "/reminders/list",
  ({ session, user, leadMinutes, choices, contact }) => receive({ session })
    .then(Authenticating.authenticate({ session }).responds({ user }))
    .then(where(
      Reminding._preferences({ user }).is({ leadMinutes }),
      Reminding._gatheringChoices({ user }).is({ choices }),
      Contacting._contact({ user }).is({ contact }),
    ).then(respond({ defaultLeadMinutes: leadMinutes, choices, contact }))),
  { ...options, input: { required: ["session"] } },
);

const SetForGathering = endpoint(
  "/reminders/set",
  ({ session, gathering, leadMinutes, user, saved }) => receive({ session, gathering, leadMinutes })
    .then(Authenticating.authenticate({ session }).responds({ user }))
    .then(
      where(Gathering._visibleTo({ user, gathering }).is({ allowed: true }))
        .then(Reminding.setGatheringReminders({ user, gathering, leadMinutes }).responds({ leadMinutes: saved }))
        .then(respond({ leadMinutes: saved })).named("invited"),
      where(Gathering._visibleTo({ user, gathering }).is({ allowed: false }))
        .then(respond({ error: "GATHERING_FORBIDDEN" })).named("not-invited"),
    ),
  { ...options, input: { required: ["session", "gathering", "leadMinutes"] } },
);

const ResetForGathering = endpoint(
  "/reminders/reset",
  ({ session, gathering, user }) => receive({ session, gathering })
    .then(Authenticating.authenticate({ session }).responds({ user }))
    .then(
      where(Gathering._visibleTo({ user, gathering }).is({ allowed: true }))
        .then(Reminding.resetGatheringReminders({ user, gathering }).responds({}))
        .then(respond({ reset: true })).named("invited"),
      where(Gathering._visibleTo({ user, gathering }).is({ allowed: false }))
        .then(respond({ error: "GATHERING_FORBIDDEN" })).named("not-invited"),
    ),
  { ...options, input: { required: ["session", "gathering"] } },
);

export const composition = { List, SetForGathering, ResetForGathering };
