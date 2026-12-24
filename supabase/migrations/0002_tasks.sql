-- Tasks and subtasks. hidden_at / archived_at are the shared organisation pattern for later tables.
create type public.task_priority as enum ('low', 'medium', 'high');

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '' check (char_length(description) <= 4000),
  priority public.task_priority not null default 'medium',
  start_date date,
  due_date date,
  category text not null default '' check (char_length(category) <= 40),
  tags text[] not null default '{}' check (cardinality(tags) <= 10),
  completed_at timestamptz,
  hidden_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  check (start_date is null or due_date is null or start_date <= due_date)
);

-- The composite foreign key makes it impossible to attach a subtask to someone else's task.
create table public.subtasks (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null,
  user_id uuid not null default auth.uid(),
  title text not null check (char_length(title) between 1 and 200),
  done boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (task_id, user_id) references public.tasks (id, user_id) on delete cascade
);

create index tasks_owner_due on public.tasks (user_id, due_date);
create index subtasks_task on public.subtasks (task_id, user_id);

alter table public.tasks enable row level security;
alter table public.subtasks enable row level security;
create policy "own tasks" on public.tasks for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own subtasks" on public.subtasks for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.tasks, public.subtasks from anon, authenticated;
grant select, delete on public.tasks, public.subtasks to authenticated;
grant insert (title, description, priority, start_date, due_date, category, tags) on public.tasks to authenticated;
grant update (title, description, priority, start_date, due_date, category, tags, completed_at, hidden_at, archived_at) on public.tasks to authenticated;
grant insert (task_id, title) on public.subtasks to authenticated;
grant update (title, done) on public.subtasks to authenticated;

create trigger tasks_touch before update on public.tasks for each row execute function public.touch_updated_at();
