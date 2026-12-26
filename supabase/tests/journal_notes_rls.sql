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
  begin delete from public.academic_units where id = sem; raise exception 'plain delete took the hierarchy';
  exception when foreign_key_violation then null; end;
  begin perform public.delete_unit_tree(theirs, array[theirs], '{}'); raise exception 'deleted a foreign unit';
  exception when raise_exception then assert sqlerrm = 'unit not available', sqlerrm; end;
  perform public.delete_unit_tree(sem, array[sem, course, module], array[note]);
  select count(*) into n from public.academic_units; assert n = 0, 'children left behind';
  select count(*) into n from public.study_notes where id = note and unit_id is null; assert n = 1, 'note lost with its course';
end $$;
-- Every operation the screens perform, as a signed-in owner.
do $$
declare n int; e uuid; note uuid; s1 uuid; s2 uuid; c uuid; c2 uuid; m uuid; m2 uuid; tp uuid; t text; row_id uuid;
  theirs uuid := current_setting('test.unit')::uuid;
begin
  insert into public.journal_entries (entry_date, kind, title, prompt, body, mood) values ('2026-12-02', 'free', 'A', 'p', 'text', 3) returning id into e;
  update public.journal_entries set entry_date = '2026-12-03', kind = 'daily', title = 'A2', prompt = '', body = 'more', mood = null where id = e;
  get diagnostics n = row_count; assert n = 1, 'edit entry';
  insert into public.study_notes (title, body, source, unit_id) values ('N', 'b', 'lecture', null) returning id into note;
  update public.study_notes set title = 'N2', body = 'c', source = 'faculty' where id = note;
  get diagnostics n = row_count; assert n = 1, 'edit note';
  foreach t in array array['journal_entries', 'study_notes'] loop
    row_id := case t when 'journal_entries' then e else note end;
    execute format('update public.%I set hidden_at = now() where id = %L', t, row_id);
    execute format('update public.%I set hidden_at = null where id = %L', t, row_id);
    execute format('update public.%I set archived_at = now() where id = %L', t, row_id);
    execute format('update public.%I set archived_at = null, hidden_at = null where id = %L', t, row_id);
    get diagnostics n = row_count; assert n = 1, 'organise ' || t;
  end loop;

  insert into public.academic_units (kind, name) values ('semester', 'S1') returning id into s1;
  insert into public.academic_units (kind, name) values ('semester', 'S2') returning id into s2;
  insert into public.academic_units (kind, name, parent_id) values ('course', 'C', s1) returning id into c;
  insert into public.academic_units (kind, name, parent_id) values ('course', 'C2', s1) returning id into c2;
  insert into public.academic_units (kind, name, parent_id) values ('module', 'M', c) returning id into m;
  insert into public.academic_units (kind, name, parent_id) values ('module', 'M2', c2) returning id into m2;
  insert into public.academic_units (kind, name, parent_id) values ('topic', 'T', m) returning id into tp;
  update public.study_notes set unit_id = tp where id = note;
  update public.academic_units set name = 'C renamed' where id = c;
  update public.academic_units set parent_id = s2 where id = c;
  update public.academic_units set parent_id = null where id = c;
  update public.academic_units set parent_id = c2 where id = m;
  update public.academic_units set parent_id = m2 where id = tp;
  get diagnostics n = row_count; assert n = 1, 'move topic';
  select count(*) into n from public.study_notes where id = note and unit_id = tp; assert n = 1, 'move lost the link';
  begin update public.academic_units set parent_id = s1 where id = tp; raise exception 'moved to wrong level';
  exception when foreign_key_violation then null; end;
  begin update public.academic_units set parent_id = theirs where id = c; raise exception 'moved under foreign unit';
  exception when foreign_key_violation then null; end;
  begin update public.academic_units set parent_id = null where id = m; raise exception 'module left without a course';
  exception when check_violation then null; end;
  begin update public.academic_units set parent_id = s2 where id = s1; raise exception 'semester given a parent';
  exception when check_violation then null; end;
  begin update public.academic_units set kind = 'course' where id = s1; raise exception 'kind changed';
  exception when insufficient_privilege then null; end;
  begin update public.study_notes set user_id = '00000000-0000-0000-0000-00000000000b' where id = note; raise exception 'note given away';
  exception when insufficient_privilege then null; end;

  update public.study_notes set archived_at = now() where id = note;
  begin delete from public.academic_units where id = m2; raise exception 'plain delete with children';
  exception when foreign_key_violation then null; end;
  begin perform public.delete_unit_tree(m2, array[m2], array[note]); raise exception 'children not shown';
  exception when raise_exception then assert sqlerrm = 'contents changed', sqlerrm; end;
  begin perform public.delete_unit_tree(m2, array[m2, tp], '{}'); raise exception 'notes not shown';
  exception when raise_exception then assert sqlerrm = 'contents changed', sqlerrm; end;
  perform public.delete_unit_tree(m2, array[tp, m2], array[note]);
  select count(*) into n from public.study_notes where id = note and unit_id is null and archived_at is not null and title = 'N2' and body = 'c' and source = 'faculty'; assert n = 1, 'archived note changed by unit deletion';
  delete from public.study_notes where id = note;    get diagnostics n = row_count; assert n = 1, 'delete note';
  delete from public.journal_entries where id = e;   get diagnostics n = row_count; assert n = 1, 'delete entry';
end $$;
set local role anon;
do $$
begin
  begin perform public.delete_unit_tree(gen_random_uuid(), '{}', '{}'); raise exception 'anonymous delete';
  exception when insufficient_privilege then null; end;
end $$;
do $$
declare t text;
begin
  foreach t in array array['journal_entries', 'academic_units', 'study_notes'] loop
    begin execute format('select 1 from public.%I', t); raise exception 'anonymous read of %', t;
    exception when insufficient_privilege then null; end;
  end loop;
end $$;
reset role;
do $$
declare n int; u uuid;
begin
  select count(*) into n from public.academic_units where user_id = '00000000-0000-0000-0000-00000000000b'; assert n = 1, 'B unit changed';
  select count(*) into n from public.study_notes where user_id = '00000000-0000-0000-0000-00000000000b' and unit_id is not null; assert n = 1, 'B note changed';
  -- Removing a temporary account must still remove its whole hierarchy.
  select id into u from public.academic_units where user_id = '00000000-0000-0000-0000-00000000000b';
  insert into public.academic_units (user_id, kind, name, parent_id) values ('00000000-0000-0000-0000-00000000000b', 'course', 'child', u);
  delete from auth.users where id = '00000000-0000-0000-0000-00000000000b';
  select count(*) into n from public.academic_units where user_id = '00000000-0000-0000-0000-00000000000b'; assert n = 0, 'account removal left units';
end $$;
select 'journal and notes RLS tests passed' as result;
rollback;
