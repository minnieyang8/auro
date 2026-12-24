-- Two-account test for tasks. Rolls back, leaving no data.
begin;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@rls.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@rls.test');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
insert into public.tasks (title) values ('B private task');
select set_config('test.b_task', (select id::text from public.tasks), true);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
do $$
declare n int; mine uuid; theirs uuid := current_setting('test.b_task')::uuid;
begin
  select count(*) into n from public.tasks;  assert n = 0, 'A sees B tasks';
  update public.tasks set title = 'x' where id = theirs; get diagnostics n = row_count; assert n = 0, 'A updated B';
  delete from public.tasks where id = theirs;            get diagnostics n = row_count; assert n = 0, 'A deleted B';
  begin
    insert into public.subtasks (task_id, title) values (theirs, 'intrude');
    raise exception 'subtask on foreign task allowed';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.tasks (title, user_id) values ('forged', '00000000-0000-0000-0000-00000000000b');
    raise exception 'owner forgery allowed';
  exception when insufficient_privilege then null;
  end;
  insert into public.tasks (title) values ('A task') returning id into mine;
  insert into public.subtasks (task_id, title) values (mine, 'step');
  update public.tasks set archived_at = now() where id = mine;
  select count(*) into n from public.subtasks; assert n = 1, 'archive lost subtasks';
  delete from public.tasks where id = mine;
  select count(*) into n from public.subtasks; assert n = 0, 'delete left subtasks';
end $$;
reset role;
select 'task RLS tests passed' as result;
rollback;
