alter table public.user_settings add column timezone text not null default 'UTC' check (char_length(timezone) <= 64);
grant update (timezone) on public.user_settings to authenticated;

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '' check (char_length(description) <= 4000),
  reflections text not null default '' check (char_length(reflections) <= 8000),
  category text not null default '' check (char_length(category) <= 40),
  horizon text not null default 'short' check (horizon in ('short', 'long', 'resolution')),
  target_date date,
  progress smallint not null default 0 check (progress between 0 and 100),
  completed_at timestamptz,
  hidden_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.goal_milestones (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null,
  user_id uuid not null default auth.uid(),
  title text not null check (char_length(title) between 1 and 200),
  done boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (goal_id, user_id) references public.goals (id, user_id) on delete cascade
);

-- A task may belong to one of the same user's goals. Deleting the goal only unlinks it.
alter table public.tasks add column goal_id uuid;
alter table public.tasks add foreign key (goal_id, user_id) references public.goals (id, user_id) on delete set null (goal_id);
grant insert (goal_id), update (goal_id) on public.tasks to authenticated;

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '' check (char_length(description) <= 2000),
  time_of_day text not null default 'anytime' check (time_of_day in ('anytime', 'morning', 'evening')),
  frequency text not null default 'days' check (frequency in ('days', 'weekly')),
  days smallint[] not null default '{0,1,2,3,4,5,6}' check (days <@ '{0,1,2,3,4,5,6}'::smallint[]),
  weekly_target smallint not null default 3 check (weekly_target between 1 and 7),
  hidden_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  check (frequency <> 'days' or cardinality(days) > 0)
);

create table public.habit_checkins (
  habit_id uuid not null,
  user_id uuid not null default auth.uid(),
  day date not null check (day <= current_date + 1),
  created_at timestamptz not null default now(),
  primary key (habit_id, day),
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);

create index goals_owner on public.goals (user_id, target_date);
create index milestones_goal on public.goal_milestones (goal_id, user_id);
create index tasks_goal on public.tasks (goal_id, user_id);
create index habits_owner on public.habits (user_id);
create index checkins_habit on public.habit_checkins (habit_id, user_id);

do $$
declare t text;
begin
  foreach t in array array['goals', 'goal_milestones', 'habits', 'habit_checkins'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "owner only" on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, delete on public.%I to authenticated', t);
  end loop;
end $$;

grant insert (title, description, reflections, category, horizon, target_date, progress),
      update (title, description, reflections, category, horizon, target_date, progress, completed_at, hidden_at, archived_at)
  on public.goals to authenticated;
grant insert (goal_id, title), update (title, done) on public.goal_milestones to authenticated;
grant insert (title, description, time_of_day, frequency, days, weekly_target),
      update (title, description, time_of_day, frequency, days, weekly_target, hidden_at, archived_at)
  on public.habits to authenticated;
grant insert (habit_id, day) on public.habit_checkins to authenticated;

create trigger goals_touch before update on public.goals for each row execute function public.touch_updated_at();
create trigger habits_touch before update on public.habits for each row execute function public.touch_updated_at();
