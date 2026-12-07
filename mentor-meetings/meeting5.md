# OpenTime: Fifth TA Mentor Meeting

**Course:** 6.1040 Software Design, Fall 2026

**Team:** Varun Ravilla, Anthony Zheng, Desire, Wyatt Alford

**Meeting date:** December 7, 2026

**TA mentor:** Eagon

**Scribe:** Varun

## Agenda

**Goal:** Submit F6 tonight. Agree on which user-study changes we finish before Wednesday, and plan how we will present OpenTime at the Project Fair (F7, Wednesday, December 9).

| Topic | Intended outcome |
| --- | --- |
| F6 status check | Confirm the user study write-ups are final and F6 can be submitted tonight (11:59 PM). |
| User study findings | Review the 12 lessons in the [summary of lessons](../user-study/summary-of-lessons.md) and ask Eagon which open ones are most worth fixing. |
| Changes from user feedback | Choose the open lessons we will fix by Wednesday, assign owners, and set a code freeze. |
| Project Fair and F7 | Plan the demo script, demo data, and who presents. Confirm what F7 requires beyond the report and the improvement. |
| Individual plans | Confirm what each of us does between now and Wednesday. |

## Discussion

### F6 status check (due tonight, December 7)

Most of the user study is finished. Both studies have been run and recorded, and the task list, both study reports, and the summary of lessons are written and linked from the README. A few small edits to those write-ups remain before we submit tonight.

Desire has already made changes based on Study 1: the selected-member view in Find a time, keeping a dragged selection visible on the calendar, showing reminder status on gathering cards, and opening date pickers on click. We still need to go through the Study 2 findings and decide which of those to act on (see [Changes from user feedback](#changes-from-user-feedback)).

**To do before the meeting ends:** confirm the remaining edits to be done.

### User study findings

Three of the twelve lessons are still open. Four are fixed (lessons 1, 3, 5, and 9).

| # | Lesson | Level | Severity | Status |
| --- | --- | --- | --- | --- |
| 4 | Entering repeated availability is tedious (**both participants**) | Conceptual | Major | Open |
| 2 | "Who will come" was read from availability, not commitments | Conceptual | Major | Open |
| 12 | Renaming a group is hard to discover | Linguistic | Major | Open |
| 7 | Started a proposal before finding a time | Conceptual | Minor | Open |
| 11 | Feedback appears far from the action | Physical | Minor | Open |
| 10 | Joining by link should preview the group | Conceptual | Minor | Open |
| 8 | "Purpose" and "Activity" seemed redundant | Linguistic | Minor | Open |
| 6 | Custom reminders cannot mix units or go past 4 weeks | Physical | Minor | Partly fixed |

**Questions for Eagon:**

- Is there an F7 page or rubric yet? The schedule lists only "F7: Final demo and Report".
- What is the format of the Project Fair: a table with a laptop, a poster, or a timed pitch? How long should the demo be, and do all members need to be there the whole time?

### Changes from user feedback

**Proposal:** Desire has already made changes, however can also talk about making the "repeat on" fix to make entering times less labroies because both participants hit it. Add the small fixes only if they are done before the code freeze.

| Priority | Change | Lesson | Owner (proposed) | Effort |
| --- | --- | --- | --- | --- |
| 1 | "Repeat on" day checkboxes when creating an opening, which create ordinary dated openings | 4 | Anthony (AvailabilitySharing) | Medium |
| 2 | "Coming" and "Waiting on" lists on each gathering card | 2 | Wyatt (Gathering) | Small to medium |
| 3 | Edit button beside the group name to rename it in place | 12 | Varun (Grouping) | Small |
| 4 | "Find a time that works" link in the proposal form | 7 | Wyatt (Gathering) | Small |
| 5 | Group preview (name, owner, members) before "Join" | 10 | Varun (Grouping) | Small |
| Stretch | Show confirmations inline, merge "Purpose" and "Activity" | 11, 8 | Anyone free | Small |

**Rules for this stretch:**

- Each change gets a PR reviewed by one other member, and the concept tests must still pass.
- **Code freeze: Tuesday, December 8, 8 PM.** After the freeze we deploy that exact commit and change only the demo data.
- Every change that lands updates its lesson's **Status** in the summary of lessons, so the report and the summary agree.

### Project Fair and F7 (due Wednesday, December 9)

The Project Fair is our final demo, so the app has to work live for people who have never seen it. Plan for a short pitch (about 1 minute) followed by a hands-on walkthrough.

**Demo script (proposed, about 3 to 4 minutes):**

1. **Problem (30 s):** friends say "we should hang out" and never set a time; When2Meet finds free times, but no one commits to them.
2. **Free time:** enter an opening with the new Repeat option.
3. **Find a time:** group heatmap, then narrow to selected members, while showing that individual availability stays private.
4. **Propose:** turn a free slot into a gathering in one click.
5. **Commitment:** a friend accepts, the gathering is confirmed, and the card shows who is coming and the reminder status.
6. **What we learned (30 s):** one or two quotes from the user studies and what we changed because of them.

**Fair logistics to settle:**

- Demo accounts and seeded data on the deployed app (a group with 4 to 5 members, openings for this week, one pending and one confirmed gathering), plus a second logged-in browser or phone to accept the invite live.
- A backup: a recorded walkthrough on a laptop in case the deployment or Wi-Fi fails.
- Who stands at the table and when. Everyone should be able to give the pitch.
- Update the pitch deck if the fair uses slides.

**F7 report:** Wyatt drafts it (1 to 2 pages) by Tuesday night. The others review it.

### Individual plans

#### Varun

Confirm Study 2 looks good. Continue to test app.

#### Anthony

Confirm Study 1 looks good.

#### Wyatt

Draft the F7 project report.

#### Desire

Conisder the "repeat on" change and confirm other changes are working.

#### Deadlines

| Task | Owner | Deadline |
| --- | --- | --- |
| Finish user study write-ups | Varun, Anthony | Monday, Dec 7, 8 PM |
| Submit F6 on Commons | Varun | Monday, Dec 7, 9 PM |
| User-feedback changes merged | Everyone | Tuesday, Dec 8, 8 PM (code freeze) |
| Deploy the frozen commit and seed demo data | Desire | Tuesday, Dec 8, 10 PM |
| F7 report draft | Wyatt | Tuesday, Dec 8, 11 PM |
| Demo rehearsal (everyone runs the script once) | Everyone | Wednesday, Dec 9, before the fair |
| Submit F7 | Wyatt | Wednesday, Dec 9 |

## Meeting notes

- Recurring calendar things when entering times is a good change
- Also some ui fixes in proposing a gathering, should also have a drag on calendar view for proposing a gathering
- Make report like a 2 page blog post that seems independent from the class
- Clean up README
