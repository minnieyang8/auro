# Development checklist
Phase numbers follow the master specification of 24 Dec 2026.
Work after Phase 1 is on the `phase-2-tasks` branch. `main` has not been changed by it.

## Live database test status: stages 1 to 3 complete (26 Dec 2026)
- All four earlier-module isolation tests **passed** on the live database: `tasks_rls`, `goals_habits_rls`, `calendar_rls` (25 Dec), `series_history_rls` (26 Dec).
- Cleanup verified: 0 accounts, 0 rows in all 11 app tables, no open transactions.
- Live schema matched a clean local build of migrations 0001-0005 on columns, enums, constraints, indexes, RLS switches, policies, functions, triggers and table, column and function permissions.
- Stage 2: migration `0006_journal_notes.sql` **applied** after approval (SHA-256 `fcd0d382128e6be15f710e75c748579096d0c211e73fc5cf254be92c7126a383`). The text Supabase recorded matches the file byte for byte, and `journal_notes_rls` **passed**.
- After stage 2: 0 accounts, 0 rows in all 14 app tables, no open transactions, live structure and permissions matched a local build of migrations 0001-0006, security advisors reported no findings.
- A unit with others under it cannot be deleted on its own (foreign key, no cascade). One statement that deletes a parent together with all its children is still allowed for their owner; the app deletes hierarchies only through the confirmed preview.
- **Migration 0006 is live. Journal, Courses and Notes still require real-user application testing**: they have only been tested with scripts, and the app is not deployed.
- Stage 3: migration `0007_drop_duplicate_task_index.sql` (`drop index public.tasks_due;`) **applied** after approval. `tasks_owner_due` is intact and valid.
- After stage 3: all six SQL tests passed on the live and local databases, live structure and permissions matched migrations 0001-0007, 0 accounts, 0 rows in all 14 app tables, and both security and performance advisors reported no findings.
- Backup: the free plan has no automatic backups. The owner accepted rebuilding from the repository migrations while the database is empty.
- **Standing rule:** no migration, live structure change, object deletion or destructive operation without first showing what will happen and getting the project owner's explicit approval.
- Migration 0005 was applied to the live database before approval was asked for.

## Completed (built; passes automated tests; not yet tried by a real user)
- Accounts, profiles, settings and roles with Row Level Security (Phase 1)
- Tasks: create, edit, complete, priority, dates, category, tags, subtasks, goal link, search, filters, sorting, paging
- Goals: short-term, long-term and yearly resolutions; category; target date; milestones; manual or milestone progress; notes and reflections; mark achieved and reopen; linked tasks; search and filters
- Habits: chosen weekdays or N times a week; morning, evening or any time; check-in and undo for the last 7 days; current and best streak; 30-day count; search and routine filter
- Dashboard: today and the past week, next 7 days, open tasks, habits due today, goals in progress
- Calendar: day, week (Monday start) and month views; previous, next, today and go-to-date; task due and start dates, repeating tasks, goal targets, dated milestones, habits; complete or check in from the day and week views
- Repeating tasks: daily, weekly, selected weekdays, monthly, every N days/weeks/months, optional end date; edit, delete or complete one date; edit "this and future" or the whole series; hide or archive; delete keeping completed history, or with history if chosen
- Archive Centre: hidden and archived items of all types, search, type filter, select all, bulk unhide, archive, restore and permanent delete
- Shared hide, archive, restore and delete for tasks, goals, habits and repeating tasks (`src/lib/organise.ts`, `src/components/ItemActions.tsx`). A new module adds one registry entry plus `hidden_at` and `archived_at` columns
- Journal: daily, free-writing, gratitude and reflection entries; optional guided prompt and mood; edit; search; month and type filters. Entry text is not shown on the dashboard or calendar
- DMITRI courses: semesters, courses, modules and topics (add, rename, move, delete). Moving keeps linked notes. Deleting shows every unit underneath and the number of notes that will be unlinked, and needs a ticked confirmation; the database refuses a plain delete of a unit that has others under it
- DMITRI academic notes: source type (lecture, faculty, prescribed text, supplementary, personal); link to a semester, course, module or topic; filtering includes everything underneath; a "Not linked" filter for notes without a unit; search; edit. Stored separately from the journal
- Journal entries and notes use the same hide, archive, restore and delete system and appear in the Archive Centre
- "Today" follows each user's timezone, recorded from their device

## How repeating tasks are stored
A series is one row. Its dates are calculated when shown. A task row is created for a date only when you
complete, edit or organise that one, so looking at the calendar writes nothing. Removed dates are recorded
in `series_skips`. Archiving or hiding a series removes its unfinished dates from everyday screens;
completed ones stay as history. Deleting a series keeps completed occurrences as ordinary tasks unless you
choose to delete the history; unfinished ones are removed. "This and future" ends the old series the day
before and starts a new one, so earlier dates are not recalculated.

## Test results (25 Dec 2026). All automated; no human user testing yet
| Check | Result |
|---|---|
| Unit tests (`npm test`) | 29 passed |
| Type check and production build | passed |
| Isolation SQL tests, local PostgreSQL | 6 of 6 passed |
| Scripted browser runs, two accounts, phone width, two time zones | 52 checks passed (all rerun 26 Dec) |
| Dependency audit (`npm audit`) | 0 vulnerabilities |
| Supabase security and performance advisors, live (after migration 0007) | no findings |
| Live SQL test `rls.sql` (profiles, settings, roles) | passed (rerun 26 Dec after 0007) |
| Live SQL tests `tasks_rls`, `goals_habits_rls`, `calendar_rls`, `series_history_rls`, `journal_notes_rls` | passed (rerun 26 Dec after 0007) |

After the live attempts, every app table and `auth.users` listed 0 rows.
The browser runs used the real app and migrations on a local PostgreSQL 16 with PostgREST. Sign-in was a
test stand-in, not Supabase Auth, so sign-up, email links and real sessions are **not** covered.
The browser scripts are not part of this repository.

## Fixed during testing
- Saving an edit reset dropdowns to their old values, and saving again overwrote the change
- A rejected form cleared what had been typed
- Milestones and subtasks were deleted without confirmation
- A missing database permission would have blocked deleting a single saved occurrence

## To do on the live database
Nothing pending.

## Requires testing by a real user
- Journal: write, edit, search, filter, hide, archive, restore and delete entries
- DMITRI Courses: add, rename, move, and delete through the preview screen
- DMITRI Notes: write, link, relink, search, filter (including "Not linked"), hide, archive and delete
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
- Phase 2 remainder: checklists, reminders, task history, finance, wishlist, career
- Phase 3 health, 4 vision board, the rest of 5 DMITRI (syllabus tracking, lecture uploads, timetable, attendance, marks, planner), 6 GOO, 7 messaging and rooms
- Phase 8 notifications and integrations; dashboard widget organisation
- Phase 9 security review and end-to-end tests
- Profile images, account deletion, data export, admin area, offline support

## Known limitations
- Journal and notes are text only. Private attachments need Supabase Storage with its own access rules, not yet set up
- The journal is browsed by month filter, not on a calendar
- Courses have a name only: no course code, faculty, credits, description or topic progress
- Semesters, courses, modules and topics cannot be hidden or archived, or changed from one level to another; they are listed by name, with no manual ordering
- Deleting a unit deletes what is under it. Notes are kept but unlinked, with no record of where they were, and are relinked one at a time
- Journal entry titles (not the text) are listed in the Archive Centre when hidden or archived
- Journal and notes are private between app accounts, but not end-to-end encrypted: whoever administers the Supabase project can read them
- Calendar dates have no time of day; there is no drag to reschedule and no external calendar sync
- An existing one-off task cannot be turned into a repeating one
- Editing the *whole* series still recalculates unsaved past dates; use "this and future" to avoid that
- After a "this and future" edit, the earlier part is listed separately as an ended series. Deleting the newer part leaves the earlier one and its history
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
