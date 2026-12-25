-- "This and future" edits, and deleting a series without losing completed history.

-- Keeps a monthly series on, say, the 31st even when it is split on 28 February.
alter table public.task_series add column month_day smallint check (month_day between 1 and 31);
grant insert (month_day), update (month_day) on public.task_series to authenticated;
grant update (series_id, occurrence_date) on public.tasks to authenticated;

-- However a series is deleted, completed occurrences become ordinary tasks first.
create function public.keep_completed_occurrences() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  update public.tasks set series_id = null, occurrence_date = null, due_date = coalesce(due_date, occurrence_date)
  where series_id = old.id and completed_at is not null;
  return old;
end $$;
create trigger series_keep_history before delete on public.task_series for each row execute function public.keep_completed_occurrences();

create function public.delete_series(p_ids uuid[], p_history boolean) returns void language plpgsql security invoker set search_path = '' as $$
begin
  if p_history then
    delete from public.tasks where series_id = any(p_ids);
  end if;
  delete from public.task_series where id = any(p_ids);
end $$;

-- Applies new details from p_from onwards. The old series ends the day before, so the past is untouched.
create function public.change_series_from(p_series uuid, p_from date, p_new jsonb, p_in_place boolean)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  old public.task_series;
  new_row public.task_series;
  target uuid;
begin
  select * into old from public.task_series where id = p_series and hidden_at is null and archived_at is null for update;
  if not found then raise exception 'series not available'; end if;
  new_row := jsonb_populate_record(old, p_new);
  if new_row.start_date < p_from then raise exception 'new schedule starts before the chosen date'; end if;
  if p_from < old.start_date then raise exception 'date is before the series'; end if;

  if p_in_place then
    update public.task_series set title = new_row.title, description = new_row.description, priority = new_row.priority,
      category = new_row.category, tags = new_row.tags, goal_id = new_row.goal_id, frequency = new_row.frequency, every = new_row.every,
      weekdays = new_row.weekdays, month_day = new_row.month_day, start_date = new_row.start_date, end_date = new_row.end_date
    where id = old.id;
    target := old.id;
  else
    insert into public.task_series (title, description, priority, category, tags, goal_id, frequency, every, weekdays, month_day, start_date, end_date)
    values (new_row.title, new_row.description, new_row.priority, new_row.category, new_row.tags, new_row.goal_id, new_row.frequency,
      new_row.every, new_row.weekdays, new_row.month_day, new_row.start_date, new_row.end_date)
    returning id into target;
  end if;

  -- Completed occurrences keep their own details. The chosen one takes the change even if edited before.
  update public.tasks set title = new_row.title, description = new_row.description, priority = new_row.priority,
    category = new_row.category, tags = new_row.tags, goal_id = new_row.goal_id, edited = false
  where series_id = old.id and occurrence_date >= p_from and completed_at is null and (not edited or occurrence_date = p_from);

  if target <> old.id then
    update public.tasks set series_id = target where series_id = old.id and occurrence_date >= p_from;
    insert into public.series_skips (series_id, user_id, day)
      select target, user_id, day from public.series_skips where series_id = old.id and day >= p_from;
    delete from public.series_skips where series_id = old.id and day >= p_from;
    update public.task_series set end_date = p_from - 1 where id = old.id;
  end if;
  return target;
end $$;

revoke execute on function public.delete_series(uuid[], boolean), public.change_series_from(uuid, date, jsonb, boolean) from public, anon;
grant execute on function public.delete_series(uuid[], boolean), public.change_series_from(uuid, date, jsonb, boolean) to authenticated;
