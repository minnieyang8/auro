-- Two-account privacy test. Runs inside a transaction and leaves no data behind.
begin;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@rls.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@rls.test');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
do $$
declare n int;
begin
  select count(*) into n from public.profiles;       assert n = 1, 'A sees other profiles';
  select count(*) into n from public.user_settings;  assert n = 1, 'A sees other settings';
  select count(*) into n from public.user_roles;     assert n = 1, 'A sees other roles';
  update public.profiles set bio = 'hacked' where id = '00000000-0000-0000-0000-00000000000b';
  get diagnostics n = row_count;                     assert n = 0, 'A updated B';
  update public.profiles set username = 'user_a' where id = '00000000-0000-0000-0000-00000000000a';
  get diagnostics n = row_count;                     assert n = 1, 'A cannot update self';
  begin
    update public.user_roles set role = 'super_admin' where user_id = '00000000-0000-0000-0000-00000000000a';
    raise exception 'role escalation allowed';
  exception when insufficient_privilege then null;
  end;
end $$;
set local role anon;
do $$
begin
  perform 1 from public.profiles;
  raise exception 'anonymous read allowed';
exception when insufficient_privilege then null;
end $$;
reset role;
select 'RLS tests passed' as result;
rollback;
