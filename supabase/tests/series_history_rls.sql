-- Splitting and deleting a series, across two temporary accounts. Rolls back.
begin;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@rls.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@rls.test');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
insert into public.task_series (title, frequency, start_date) values ('B series', 'daily', '2026-12-01');
insert into public.tasks (title, series_id, occurrence_date) select 'B done', id, '2026-12-02' from public.task_series;
update public.tasks set completed_at = now() where title = 'B done';
select set_config('test.series', (select id::text from public.task_series), true);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
do $$
declare s uuid := current_setting('test.series')::uuid; mine uuid; later uuid; n int;
begin
  begin perform public.change_series_from(s, '2026-12-05', '{"title":"x"}', false); raise exception 'A split B';
  exception when others then assert sqlerrm = 'series not available', sqlerrm; end;
  perform public.delete_series(array[s], true);

  insert into public.task_series (title, frequency, start_date) values ('A', 'daily', '2026-12-01') returning id into mine;
  insert into public.tasks (title, series_id, occurrence_date) values ('past done', mine, '2026-12-02'), ('future open', mine, '2026-12-08'), ('future done', mine, '2026-12-09');
  update public.tasks set completed_at = now() where title in ('past done', 'future done');
  insert into public.series_skips (series_id, day) values (mine, '2026-12-03'), (mine, '2026-12-10');
  later := public.change_series_from(mine, '2026-12-05', '{"title":"A new","start_date":"2026-12-05"}', false);
  select count(*) into n from public.task_series where id = mine and title = 'A' and end_date = '2026-12-04'; assert n = 1, 'old series rewritten';
  select count(*) into n from public.tasks where series_id = mine and title = 'past done'; assert n = 1, 'past moved';
  select count(*) into n from public.tasks where series_id = later and title in ('A new', 'future done'); assert n = 2, 'future not moved';
  select count(*) into n from public.series_skips where (series_id = mine and day = '2026-12-03') or (series_id = later and day = '2026-12-10'); assert n = 2, 'skips wrong';

  perform public.delete_series(array[later], false);
  select count(*) into n from public.tasks where title = 'future done' and series_id is null and due_date is null is not true; assert n = 1, 'completed history lost';
  select count(*) into n from public.tasks where title = 'A new'; assert n = 0, 'unfinished kept';
  delete from public.task_series where id = mine;  -- a direct delete must preserve history too
  select count(*) into n from public.tasks where title = 'past done' and series_id is null; assert n = 1, 'direct delete lost history';

  insert into public.task_series (title, frequency, start_date) values ('H', 'daily', '2026-12-01') returning id into mine;
  insert into public.tasks (title, series_id, occurrence_date) values ('h done', mine, '2026-12-02');
  update public.tasks set completed_at = now() where title = 'h done';
  perform public.delete_series(array[mine], true);
  select count(*) into n from public.tasks where title = 'h done'; assert n = 0, 'chosen history deletion failed';
end $$;
reset role;
do $$
declare n int;
begin
  select count(*) into n from public.tasks where title = 'B done' and series_id is not null; assert n = 1, 'B was changed';
  -- Removing a temporary account must still work with the new trigger.
  delete from auth.users where id = '00000000-0000-0000-0000-00000000000b';
  select count(*) into n from public.tasks where user_id = '00000000-0000-0000-0000-00000000000b'; assert n = 0, 'account removal left tasks';
end $$;
select 'series history tests passed' as result;
rollback;
