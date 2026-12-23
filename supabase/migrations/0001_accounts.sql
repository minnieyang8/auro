-- Phase 1: accounts, profiles, settings and roles. Everything is private by default.
create type public.app_role as enum ('user', 'admin', 'super_admin');
create type public.environment as enum ('auro', 'dmitri', 'goo');

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name text not null default '' check (char_length(display_name) <= 60),
  bio text not null default '' check (char_length(bio) <= 280),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_settings (
  user_id uuid primary key references auth.users on delete cascade,
  home_environment public.environment not null default 'auro',
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid primary key references auth.users on delete cascade,
  role public.app_role not null default 'user'
);

alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.user_roles enable row level security;

create policy "own profile: read" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "own profile: update" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "own settings: read" on public.user_settings for select to authenticated using ((select auth.uid()) = user_id);
create policy "own settings: update" on public.user_settings for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own role: read" on public.user_roles for select to authenticated using ((select auth.uid()) = user_id);

-- Column-level grants: clients can never change ids, timestamps or roles.
revoke all on public.profiles, public.user_settings, public.user_roles from anon, authenticated;
grant select on public.profiles, public.user_settings, public.user_roles to authenticated;
grant update (username, display_name, bio) on public.profiles to authenticated;
grant update (home_environment) on public.user_settings to authenticated;

create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger settings_touch before update on public.user_settings for each row execute function public.touch_updated_at();

create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
    values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 60));
  insert into public.user_settings (user_id) values (new.id);
  insert into public.user_roles (user_id) values (new.id);
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
