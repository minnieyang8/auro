-- A repeating task is one row here. Future dates are calculated, not stored.
create table public.task_series (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '' check (char_length(description) <= 4000),
  priority public.task_priority not null default 'medium',
  category text not null default '' check (char_length(category) <= 40),
  tags text[] not null default '{}' check (cardinality(tags) <= 10),
  goal_id uuid,
  frequency text not null check (frequency in ('daily', 'weekly', 'monthly')),
  every smallint not null default 1 check (every between 1 and 365),
  weekdays smallint[] not null default '{}' check (weekdays <@ '{0,1,2,3,4,5,6}'::smallint[]),
  start_date date not null,
  end_date date,
  hidden_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  check (end_date is null or end_date >= start_date),
  check (frequency <> 'weekly' or cardinality(weekdays) > 0),
  foreign key (goal_id, user_id) references public.goals (id, user_id) on delete set null (goal_id)
);

-- A task row exists for an occurrence only once it has been completed, edited or organised.
alter table public.tasks
  add column series_id uuid,
  add column occurrence_date date,
  add column edited boolean not null default false,
  add check ((series_id is null) = (occurrence_date is null)),
  add unique (series_id, occurrence_date),
  add foreign key (series_id, user_id) references public.task_series (id, user_id) on delete cascade;
grant insert (series_id, occurrence_date), update (edited) on public.tasks to authenticated;

-- Dates removed from a series.
create table public.series_skips (
  series_id uuid not null,
  user_id uuid not null default auth.uid(),
  day date not null,
  primary key (series_id, day),
  foreign key (series_id, user_id) references public.task_series (id, user_id) on delete cascade
);

alter table public.goal_milestones add column due_date date;
grant insert (due_date), update (due_date) on public.goal_milestones to authenticated;

create index series_owner on public.task_series (user_id);
create index series_goal on public.task_series (goal_id, user_id);
create index tasks_series_owner on public.tasks (series_id, user_id);
create index skips_series on public.series_skips (series_id, user_id);
create index tasks_due on public.tasks (user_id, due_date);

do $$
declare t text;
begin
  foreach t in array array['task_series', 'series_skips'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "owner only" on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, delete on public.%I to authenticated', t);
  end loop;
end $$;

grant insert (title, description, priority, category, tags, goal_id, frequency, every, weekdays, start_date, end_date),
      update (title, description, priority, category, tags, goal_id, frequency, every, weekdays, start_date, end_date, hidden_at, archived_at)
  on public.task_series to authenticated;
grant insert (series_id, user_id, day) on public.series_skips to authenticated; -- RLS still forces user_id to the caller

create trigger series_touch before update on public.task_series for each row execute function public.touch_updated_at();

-- Deleting one occurrence, by any route, must not let it reappear.
create function public.skip_deleted_occurrence() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if old.series_id is not null and exists (select 1 from public.task_series where id = old.series_id) then
    insert into public.series_skips (series_id, user_id, day) values (old.series_id, old.user_id, old.occurrence_date)
    on conflict do nothing;
  end if;
  return old;
end $$;
create trigger tasks_skip after delete on public.tasks for each row execute function public.skip_deleted_occurrence();
