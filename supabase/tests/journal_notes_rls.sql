-- Privacy of journal entries, academic units and notes, across two temporary accounts. Rolls back.
begin;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@rls.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@rls.test');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
insert into public.journal_entries (entry_date, title, body) values ('2026-12-01', 'B private', 'secret');
insert into public.academic_units (kind, name) values ('semester', 'B semester');
insert into public.study_notes (title, unit_id) select 'B note', id from public.academic_units;
select set_config('test.unit', (select id::text from public.academic_units), true);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
do $$
declare n int; t text; theirs uuid := current_setting('test.unit')::uuid; sem uuid; course uuid; module uuid; note uuid;
begin
  foreach t in array array['journal_entries', 'academic_units', 'study_notes'] loop
    execute format('select count(*) from public.%I', t) into n;  assert n = 0, 'A reads ' || t;
    execute format('delete from public.%I where user_id = %L', t, '00000000-0000-0000-0000-00000000000b'); get diagnostics n = row_count; assert n = 0, 'A deletes ' || t;
  end loop;
  begin insert into public.study_notes (title, unit_id) values ('x', theirs); raise exception 'linked to foreign unit';
  exception when foreign_key_violation then null; end;
  begin insert into public.academic_units (kind, name, parent_id) values ('course', 'x', theirs); raise exception 'child of foreign unit';
  exception when foreign_key_violation then null; end;

  insert into public.academic_units (kind, name) values ('semester', 'S') returning id into sem;
  insert into public.academic_units (kind, name, parent_id) values ('course', 'C', sem) returning id into course;
  insert into public.academic_units (kind, name, parent_id) values ('module', 'M', course) returning id into module;
  begin insert into public.academic_units (kind, name, parent_id) values ('topic', 'x', sem); raise exception 'wrong level';
  exception when foreign_key_violation then null; end;
  begin insert into public.academic_units (kind, name) values ('module', 'x'); raise exception 'orphan module';
  exception when check_violation then null; end;
  insert into public.study_notes (title, unit_id) values ('A note', module) returning id into note;
  delete from public.academic_units where id = sem;
  select count(*) into n from public.academic_units; assert n = 0, 'children left behind';
  select count(*) into n from public.study_notes where id = note and unit_id is null; assert n = 1, 'note lost with its course';
end $$;
set local role anon;
do $$
declare t text;
begin
  foreach t in array array['journal_entries', 'academic_units', 'study_notes'] loop
    begin execute format('select 1 from public.%I', t); raise exception 'anonymous read of %', t;
    exception when insufficient_privilege then null; end;
  end loop;
end $$;
reset role;
select 'journal and notes RLS tests passed' as result;
rollback;
