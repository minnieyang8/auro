-- Two-account test for goals, milestones, habits, check-ins and task links. Rolls back.
begin;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@rls.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@rls.test');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
insert into public.goals (title) values ('B goal');
insert into public.goal_milestones (goal_id, title) select id, 'B step' from public.goals;
insert into public.habits (title) values ('B habit');
insert into public.habit_checkins (habit_id, day) select id, current_date from public.habits;
select set_config('test.goal', (select id::text from public.goals), true), set_config('test.habit', (select id::text from public.habits), true);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
do $$
declare n int; g uuid := current_setting('test.goal')::uuid; h uuid := current_setting('test.habit')::uuid; mine uuid; t text;
begin
  foreach t in array array['goals', 'goal_milestones', 'habits', 'habit_checkins'] loop
    execute format('select count(*) from public.%I', t) into n;  assert n = 0, 'A reads ' || t;
    execute format('delete from public.%I where user_id = %L', t, '00000000-0000-0000-0000-00000000000b'); get diagnostics n = row_count; assert n = 0, 'A deletes ' || t;
  end loop;
  update public.goals set title = 'x' where id = g;  get diagnostics n = row_count; assert n = 0, 'A updates goal';
  update public.habits set title = 'x' where id = h; get diagnostics n = row_count; assert n = 0, 'A updates habit';
  begin insert into public.goal_milestones (goal_id, title) values (g, 'x'); raise exception 'milestone intrusion';
  exception when foreign_key_violation then null; end;
  begin insert into public.habit_checkins (habit_id, day) values (h, current_date - 1); raise exception 'check-in intrusion';
  exception when foreign_key_violation then null; end;
  begin insert into public.tasks (title, goal_id) values ('x', g); raise exception 'linked to foreign goal';
  exception when foreign_key_violation then null; end;
  insert into public.goals (title) values ('A goal') returning id into mine;
  insert into public.tasks (title, goal_id) values ('A task', mine);
  delete from public.goals where id = mine;
  select count(*) into n from public.tasks where title = 'A task' and goal_id is null; assert n = 1, 'delete did not just unlink task';
end $$;
reset role;
select 'goals and habits RLS tests passed' as result;
rollback;
