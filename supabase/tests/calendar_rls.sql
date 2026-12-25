-- Two-account test for repeating tasks, skipped dates and dated milestones. Rolls back.
begin;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@rls.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@rls.test');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
insert into public.task_series (title, frequency, start_date) values ('B series', 'daily', '2026-12-01');
insert into public.series_skips (series_id, day) select id, '2026-12-02' from public.task_series;
select set_config('test.series', (select id::text from public.task_series), true);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
do $$
declare n int; s uuid := current_setting('test.series')::uuid; mine uuid; t text;
begin
  foreach t in array array['task_series', 'series_skips'] loop
    execute format('select count(*) from public.%I', t) into n;  assert n = 0, 'A reads ' || t;
    execute format('delete from public.%I where user_id = %L', t, '00000000-0000-0000-0000-00000000000b'); get diagnostics n = row_count; assert n = 0, 'A deletes ' || t;
  end loop;
  update public.task_series set title = 'x' where id = s; get diagnostics n = row_count; assert n = 0, 'A updates series';
  begin insert into public.series_skips (series_id, day) values (s, '2026-12-03'); raise exception 'skip intrusion';
  exception when foreign_key_violation then null; end;
  begin insert into public.tasks (title, series_id, occurrence_date) values ('x', s, '2026-12-03'); raise exception 'occurrence intrusion';
  exception when foreign_key_violation then null; end;

  insert into public.task_series (title, frequency, start_date) values ('A series', 'daily', '2026-12-01') returning id into mine;
  insert into public.tasks (title, series_id, occurrence_date) values ('A one', mine, '2026-12-05');
  begin insert into public.tasks (title, series_id, occurrence_date) values ('dup', mine, '2026-12-05'); raise exception 'duplicate occurrence';
  exception when unique_violation then null; end;
  delete from public.tasks where series_id = mine;
  select count(*) into n from public.series_skips where series_id = mine and day = '2026-12-05'; assert n = 1, 'deleted occurrence can return';
  insert into public.tasks (title, series_id, occurrence_date) values ('A two', mine, '2026-12-06');
  delete from public.task_series where id = mine;
  select count(*) into n from public.tasks; assert n = 0, 'series delete left occurrences';
  select count(*) into n from public.series_skips; assert n = 0, 'series delete left skips';
end $$;
reset role;
select 'calendar RLS tests passed' as result;
rollback;
