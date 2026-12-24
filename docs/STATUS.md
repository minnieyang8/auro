# Development checklist
Phase numbers follow the master specification of 24 Dec 2026.

## Completed (database rules tested on the live project)
- Accounts, profiles, settings and roles schema with Row Level Security
- Tasks and subtasks schema with Row Level Security

## Requires testing (built, renders, not yet tried by a real signed-in user)
- Email sign-up, verification, sign-in, sign-out, password reset
- Profile editing, unique usernames, home environment preference
- Tasks: create, edit, complete, delete; description, priority, start and due dates, category, tags, subtasks
- Tasks: title search, status and priority filters, sorting, pagination, hide, archive, restore

## Requires credentials or setup
- Vercel project (import the repository), then Supabase Site URL and redirect URL
- Google sign-in and account linking: Google Cloud OAuth client
- Reliable email: custom SMTP (for example Resend)
- AI features: OpenAI or Anthropic API key
- Each Google, Notion, Microsoft or Pinterest integration: its own OAuth app

## Not started
- Phase 2 remainder: dashboard widgets, checklists, recurring tasks, reminders, calendar views, task history, goals, habits, finance, wishlist, career, journal
- Phase 3 health, 4 vision board, 5 DMITRI, 6 GOO, 7 messaging and rooms
- Phase 8 archive centre (bulk actions), notifications, integrations. Phase 9 security review and end-to-end tests
- Profile images, account deletion, data export, admin area, offline support

## Known gaps
- No automated browser tests of signed-in flows against a real database
- Delete confirmation needs JavaScript
