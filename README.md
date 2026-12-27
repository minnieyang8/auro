# AURO

One account, three environments: AURO (personal), DMITRI (academic), GOO (social).
Next.js (App Router), TypeScript, Tailwind, Supabase (Auth, Postgres, Row Level Security).

## Run locally
1. `cp .env.example .env.local` and fill in your Supabase URL and publishable key.
2. Run the SQL in `supabase/migrations/` in order.
3. `npm install && npm run dev`

## Checks
`npm test`, `npm run typecheck`, `npm run build`.
`supabase/tests/rls.sql` verifies that one account cannot read or change another's rows.

## Deploy on Vercel
1. Import the GitHub repository (preset: Next.js).
2. Add the variables from `.env.example`; set `NEXT_PUBLIC_SITE_URL` to the deployed address.
3. Supabase > Authentication > URL Configuration: set Site URL to that address and add `<address>/auth/callback` to Redirect URLs.

## Google sign-in
Create a Google Cloud OAuth client, add it under Supabase > Authentication > Providers > Google,
enable manual identity linking, then set `NEXT_PUBLIC_GOOGLE_AUTH=true`.

See `docs/STATUS.md` for the development checklist.Testing version.
