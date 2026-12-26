-- AURO's personal journal and DMITRI's academic notes are deliberately separate tables.
create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  entry_date date not null,
  kind text not null default 'daily' check (kind in ('daily', 'free', 'gratitude', 'reflection')),
  title text not null check (char_length(title) between 1 and 200),
  prompt text not null default '' check (char_length(prompt) <= 300),
  body text not null check (char_length(body) between 1 and 20000),
  mood smallint check (mood between 1 and 5),
  search text generated always as (title || ' ' || body) stored,
  hidden_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Semester > course > module > topic. A course may stand without a semester.
create table public.academic_units (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('semester', 'course', 'module', 'topic')),
  name text not null check (char_length(name) between 1 and 200),
  parent_id uuid,
  parent_kind text generated always as (case kind when 'course' then 'semester' when 'module' then 'course' when 'topic' then 'module' end) stored,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  unique (id, user_id, kind),
  check (kind <> 'semester' or parent_id is null),
  check (kind not in ('module', 'topic') or parent_id is not null),
  foreign key (parent_id, user_id, parent_kind) references public.academic_units (id, user_id, kind)  -- no cascade: see delete_unit_tree
);

create table public.study_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  body text not null default '' check (char_length(body) <= 50000),
  source text not null default 'personal' check (source in ('lecture', 'faculty', 'prescribed', 'supplementary', 'personal')),
  unit_id uuid,
  search text generated always as (title || ' ' || body) stored,
  hidden_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (unit_id, user_id) references public.academic_units (id, user_id) on delete set null (unit_id)
);

create index journal_owner_date on public.journal_entries (user_id, entry_date desc);
create index units_owner on public.academic_units (user_id);
create index units_parent on public.academic_units (parent_id, user_id, parent_kind);
create index notes_owner on public.study_notes (user_id, updated_at desc);
create index notes_unit on public.study_notes (unit_id, user_id);

do $$
declare t text;
begin
  foreach t in array array['journal_entries', 'academic_units', 'study_notes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "owner only" on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, delete on public.%I to authenticated', t);
  end loop;
end $$;

grant insert (entry_date, kind, title, prompt, body, mood),
      update (entry_date, kind, title, prompt, body, mood, hidden_at, archived_at) on public.journal_entries to authenticated;
grant insert (kind, name, parent_id), update (name, parent_id) on public.academic_units to authenticated;
grant insert (title, body, source, unit_id), update (title, body, source, unit_id, hidden_at, archived_at) on public.study_notes to authenticated;

create trigger journal_touch before update on public.journal_entries for each row execute function public.touch_updated_at();
create trigger notes_touch before update on public.study_notes for each row execute function public.touch_updated_at();

-- The only way to delete a unit together with what is under it. The caller passes the units and
-- linked notes the user was shown; if either has changed since, nothing is deleted.
create function public.delete_unit_tree(p_id uuid, p_units uuid[], p_notes uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
declare units uuid[]; notes uuid[];
begin
  perform 1 from public.academic_units where id = any(p_units) for update;
  with recursive tree as (
    select id from public.academic_units where id = p_id
    union all
    select c.id from public.academic_units c join tree t on c.parent_id = t.id
  )
  select coalesce(array_agg(id order by id), '{}') into units from tree;
  if units = '{}' then raise exception 'unit not available'; end if;
  select coalesce(array_agg(id order by id), '{}') into notes from public.study_notes where unit_id = any(units);
  if units <> array(select x from unnest(p_units) x order by x) or notes <> array(select x from unnest(p_notes) x order by x) then
    raise exception 'contents changed';
  end if;
  delete from public.academic_units where id = any(units);  -- one statement; notes are unlinked, not deleted
end $$;
revoke execute on function public.delete_unit_tree(uuid, uuid[], uuid[]) from public, anon;
grant execute on function public.delete_unit_tree(uuid, uuid[], uuid[]) to authenticated;
