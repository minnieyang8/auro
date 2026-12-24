# Development checklist
Phase numbers follow the master specification of 24 Dec 2026.
Work after Phase 1 is on the `phase-2-tasks` branch. `main` has not been changed by it.

## Completed (built; passes automated tests; not yet tried by a real user)
- Accounts, profiles, settings and roles with Row Level Security (Phase 1)
- Tasks: create, edit, complete, priority, dates, category, tags, subtasks, goal link, search, filters, sorting, paging
- Goals: short-term, long-term and yearly resolutions; category; target date; milestones; manual or milestone progress; notes and reflections; mark achieved and reopen; linked tasks; search and filters
- Habits: chosen weekdays or N times a week; morning, evening or any time; check-in and undo for the last 7 days; current and best streak; 30-day count; search and routine filter
- Dashboard: open tasks, habits due today, goals in progress
- Shared hide, archive, restore and delete for tasks, goals and habits (`src/lib/organise.ts`, `src/components/ItemActions.tsx`). A new module adds one registry entry plus `hidden_at` and `archived_at` columns
- "Today" follows each user's timezone, recorded from their device

## Test results (24 Dec 2026). All automated; no human user testing yet
| Check | Result |
|---|---|
| Unit tests (`npm test`) | 14 passed |
| Type check and production build | passed |
| `npm audit` | 0 vulnerabilities |
| Isolation SQL tests in `supabase/tests`, on the live Supabase project | 3 of 3 passed |
| Supabase security and performance advisors | no findings |
| Scripted browser run, two accounts, phone width | 21 checks passed |

The browser run used the real app and migrations on a local PostgreSQL 16 with PostgREST. Sign-in was a
test stand-in, not Supabase Auth, so sign-up, email links and real sessions are **not** covered.
The script is not part of this repository.

## Fixed during testing
- Saving an edit reset dropdowns to their old values, and saving again overwrote the change (goals, habits, tasks)
- A rejected form cleared what had been typed
- Milestones and subtasks were deleted without confirmation

## Requires testing by a real user
- Email sign-up, verification, sign-in, sign-out, password reset
- Profile editing, unique usernames, home environment preference
- Tasks, goals and habits on a real phone and computer

## Requires credentials or setup
- Vercel project (import the repository), then Supabase Site URL and redirect URL
- Google sign-in and account linking: Google Cloud OAuth client
- Reliable email: custom SMTP (for example Resend)
- AI features: OpenAI or Anthropic API key
- Each Google, Notion, Microsoft or Pinterest integration: its own OAuth app
- Reminders: a delivery method (web push keys or email) and a scheduled job

## Not started
- Phase 2 remainder: checklists, recurring tasks, reminders, calendar views, task history, finance, wishlist, career, journal
- Phase 3 health, 4 vision board, 5 DMITRI, 6 GOO, 7 messaging and rooms
- Phase 8 central Archive & Organisation Centre with bulk actions, notifications, integrations
- Phase 9 security review and end-to-end tests
- Profile images, account deletion, data export, admin area, offline support

## Known limitations
- Hidden and archived items are found on each module's own tabs; there is no combined view yet
- Habit history used for streaks covers 400 days; the habit list shows at most 100
- Editing a habit's schedule recalculates past streaks using the new schedule
- Routines are a morning or evening label, not named, ordered routines
- Reopening a goal clears the date it was achieved; there is no separate completion log
- Delete confirmation needs JavaScript
