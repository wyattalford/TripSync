# OpenTime: Turning “We Should Hang Out” into a Plan

**Wyatt Alford, Varun Ravilla, Anthony Zheng, and Desire**

[Try OpenTime](https://opentime.mit-sdg.dev/)

Imagine four friends talking on Thursday about watching *Star Wars* on Friday. Everyone sounds interested. On Friday afternoon, someone texts, “Are we doing this?” Two friends are still in class, replies come in at different times, and nobody picks a start time. By evening, everyone assumes the others got busy. The next day they discover all four could have met between 7 and 10.

We started with group trip planning. Once we tried to name the specific moment we wanted to improve, we narrowed the project to a missed hangout among friends who already knew each other. The movie example gave us a concrete problem to design for. Before someone can propose a plan, they need to know when an invitation would be welcome. Once they send it, they need to know who is actually coming.

## From shared free time to a confirmed plan

OpenTime starts with an *opening*, a block of time someone chooses to share with one or more friend groups because they would welcome an invitation. Our first design required a purpose for each opening, such as studying or watching a movie. We removed that requirement to reduce repeated entry: a friend can mark Friday from 7 to 10 without picking an activity first, then use that free time with several groups. The group can then look for a common window, either across the whole group or among selected friends. The app shows calculated overlaps and keeps each person’s list of openings private. In a two-person search, a friend can still infer some availability where their own opening overlaps with the other person’s. We kept that trade-off because finding time with one friend is part of the problem we set out to solve.

Once the friends find a common window, one of them can propose a movie at 7 in the dorm lounge. Invitees can accept or decline, and the organizer can confirm the plan for the people who accepted while unanswered invitations stay pending. That lets three friends make a plan even if the fourth is still in class. The fourth can join later by accepting the current invitation.

We also designed for the moment when a plan changes. If the lounge is booked until 7:30, moving the gathering to 7:30 releases the earlier commitments and asks invitees to respond again. Someone who agreed to 7 may have to leave by 9:30, so carrying their response forward would give the organizer the wrong headcount. Once the revised plan is confirmed, attendees get reminders in the app and can opt into email reminders.

## How we built it

We built the web interface in Vue and stored accounts, groups, openings, and gatherings in MongoDB. The course’s Sync Engine connects independent modules for accounts, membership, availability, plans, notices, reminders, and email through rules that coordinate their actions. Availability and gatherings have separate responsibilities in the application. Availability answers when a group could meet. The gathering records the proposed details, responses, and confirmed attendees. The two work together when a gathering is confirmed. Committed time stops appearing in future overlap searches, including searches in a person’s other groups, while the activity and location stay visible only to the organizer and invitees. If someone edits their openings and a future confirmed gathering falls outside their updated availability, OpenTime shows them a private warning. They stay on the attendee list unless they choose to withdraw.

Two organizers can find the same free window and try to confirm overlapping plans that include the same friend. If both confirmations check for conflicts before either saves, both can see that friend as free. Our hosted database did not support transactions, so we designed OpenTime to run as a single server process and handle gathering changes one at a time. That way, the second confirmation sees the first commitment when it checks for conflicts. Running multiple server processes would require a way to coordinate those checks across them.

Confirming a gathering and adding a notice to each attendee’s inbox are separate database writes. If the confirmation succeeds but the inbox update fails, the organizer can see a confirmed plan while an attendee is still waiting to hear about it. We store a pending notice in the same database record as the gathering change. OpenTime then uses that record to update the inbox. If the inbox update fails, the pending notice gives the app enough information to retry without asking the organizer to confirm the plan again.

We made email optional because we wanted a friend opening a group invite for the first time to get started with as few steps as possible. They can create an OpenTime account without entering an email address or waiting for a verification code. Invitations and plan updates appear in the app, so everyone can use the core planning features right away. People who want reminders outside the app can add and verify an email address later.

We tested the four-person movie journey through confirmation, a time change, fresh responses, and late acceptance. We also tested privacy and conflicting commitments at the application boundary, where a request can affect both the gathering and future overlap searches. [Core user journey](design/core-user-journey.md) · [Development and testing notes](design/development-plan.md)

## What two users changed about the app

We ran two moderated sessions using the same nine tasks. Both participants entered recurring free time one day at a time. One counted how many times they would have to repeat the process and simplified the schedule they entered to save clicks. The other entered the same 3:00–8:30 p.m. block on four separate days and asked for a way to copy it. That mattered beyond the form itself. OpenTime depends on friends keeping their openings current, and we had made a regular schedule more tedious to share than a one-off evening.

Our final release lets people enter a time once, choose the days it repeats each week, and set an end date. The app saves each occurrence as a dated opening, so a person can withdraw one Monday without changing the other Mondays. A student can share their usual afternoon availability through the end of term and let it expire when their schedule changes. We also added a week calendar directly to the proposal form after a participant wanted to pick a time visually. It highlights times shared by the organizer and selected invitees, and dragging on it fills in the start and end times. Both changes are live. [User study findings](user-study/summary-of-lessons.md) · [Implementation changes](https://github.com/wyattalford/TripSync/pull/48)

These changes address observed problems, but we have not yet repeated the studies on the final interface. Two moderated sessions cannot establish whether friend groups will keep their availability current over time. Clearer attendance labels, easier group renaming, and feedback nearer the action remain opportunities for another iteration.

We really enjoyed building OpenTime together. We hope it helps you spend less time figuring out when everyone’s free and more time with the people you wanted to see in the first place.
