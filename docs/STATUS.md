# Development checklist
Phase numbers follow the master specification of 24 Dec 2026.
Work after Phase 1 is on the `phase-2-tasks` branch. `main` has not been changed by it.

## Completed (built; passes automated tests; not yet tried by a real user)
- Accounts, profiles, settings and roles with Row Level Security (Phase 1)
- Tasks: create, edit, complete, priority, dates, category, tags, subtasks, goal link, search, filters, sorting, paging
- Goals: short-term, long-term and yearly resolutions; category; target date; milestones; manual or milestone progress; notes and reflections; mark achieved and reopen; linked tasks; search and filters
- Habits: chosen weekdays or N times a week; morning, evening or any time; check-in and undo for the last 7 days; current and best streak; 30-day count; search and routine filter
- Dashboard: today and the past week, next 7 days, open tasks, habits due today, goals in progress
- Calendar: day, week (Monday start) and month views; previous, next, today and go-to-date; task due and start dates, repeating tasks, goal targets, dated milestones, habits; complete or check in from the day and week views
- Repeating tasks: daily, weekly, selected weekdays, monthly, every N days/weeks/months, optional end date; edit, delete or complete one date; edit, hide, archive or delete the series
- Archive Centre: hidden and archived items of all types, search, type filter, select all, bulk unhide, archive, restore and permanent delete
- Shared hide, archive, restore and delete for tasks, goals, habits and repeating tasks (`src/lib/organise.ts`, `src/components/ItemActions.tsx`). A new module adds one registry entry plus `hidden_at` and `archived_at` columns
- "Today" follows each user's timezone, recorded from their device

## How repeating tasks are stored
A series is one row. Its dates are calculated when shown. A task row is created for a date only when you
complete, edit or organise that one, so looking at the calendar writes nothing. Removed dates are recorded
in `series_skips`. Archiving or hiding a series removes its unfinished dates from everyday screens;
completed ones stay as history. Deleting a series removes its completed ones too (the app warns first).

## Test results (24 Dec 2026). All automated; no human user testing yet
| Check | Result |
|---|---|
| Unit tests (`npm test`): recurrence, month ends, leap year, timezones, calendar entries, bulk input | 23 passed |
| Type check and production build | passed |
| `npm audit` | 0 vulnerabilities |
| Isolation SQL tests in `supabase/tests`, local PostgreSQL | 4 of 4 passed |
| Isolation SQL tests on the live Supabase project, after migration 0004 | **not run**: Supabase asked for confirmation and timed out |
| Supabase security advisors, live | no findings |
| Supabase performance advisors, live | 1 warning (duplicate index, below), 5 notes about new unused indexes |
| Scripted browser runs, two accounts, phone width | 36 checks passed |

The browser runs used the real app and migrations on a local PostgreSQL 16 with PostgREST. Sign-in was a
test stand-in, not Supabase Auth, so sign-up, email links and real sessions are **not** covered.
The scripts are not part of this repository.

## Fixed during testing
- Saving an edit reset dropdowns to their old values, and saving again overwrote the change
- A rejected form cleared what had been typed
- Milestones and subtasks were deleted without confirmation
- A missing database permission would have blocked deleting a single saved occurrence

## To do on the live database
- [ ] Run `supabase/tests/*.sql` (each rolls back, leaving no data)
- [ ] Drop `public.tasks_due`, which duplicates `tasks_owner_due`

## Requires testing by a real user
- Email sign-up, verification, sign-in, sign-out, password reset
- Profile editing, unique usernames, home environment preference
- Tasks, goals, habits, calendar, repeating tasks and the Archive Centre on a real phone and computer

## Requires credentials or setup
- Vercel project (import the repository), then Supabase Site URL and redirect URL
- Google sign-in and account linking: Google Cloud OAuth client
- Reliable email: custom SMTP (for example Resend)
- AI features: OpenAI or Anthropic API key
- Each Google, Notion, Microsoft or Pinterest integration: its own OAuth app
- Reminders: a delivery method (web push keys or email) and a scheduled job

## Not started
- Phase 2 remainder: checklists, reminders, task history, finance, wishlist, career, journal
- Phase 3 health, 4 vision board, 5 DMITRI, 6 GOO, 7 messaging and rooms
- Phase 8 notifications and integrations; dashboard widget organisation
- Phase 9 security review and end-to-end tests
- Profile images, account deletion, data export, admin area, offline support

## Known limitations
- Calendar dates have no time of day; there is no drag to reschedule and no external calendar sync
- An existing one-off task cannot be turned into a repeating one
- There is no "this and all future" edit; changing a schedule recalculates unsaved past dates too
- A repeating task's unfinished dates more than 7 days old show in the calendar, not on the dashboard
- Weekly-target habits appear in the calendar only on days you checked in
- The Archive Centre shows 100 items of each type; search to reach others. Subtasks and milestones are organised with their parent
- Deleted items are permanent; there is no recycle bin
- Habit history used for streaks covers 400 days; the habit list shows at most 100
- Editing a habit's schedule recalculates past streaks using the new schedule
- Routines are a morning or evening label, not named, ordered routines
- Reopening a goal clears the date it was achieved; there is no separate completion log
- Delete confirmation needs JavaScript

## UI backlog
Missing Google Stitch screens are tracked separately in [UI_BACKLOG.md](UI_BACKLOG.md).
