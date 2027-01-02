-- What a user read on which day, up to which page, and their notes about it.
begin;

create table public.journal_entries (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- The app makes it from the day and the work, so that there is one entry for both, no matter on how many devices.
  id text not null check (char_length(id) between 1 and 120),
  day date not null,
  work_id text not null references public.works (id),
  edition_id text,
  -- Where the user stopped. The last one is the page they are currently on.
  page integer not null check (page between 0 and page_count),
  -- Is up to the user, because the edition is often not known.
  page_count integer not null check (page_count between 1 and 99999),
  note text not null check (char_length(note) <= 10000),
  primary key (user_id, id),
  foreign key (work_id, edition_id) references public.editions (work_id, id)
);

create index journal_entries_edition_idx on public.journal_entries (work_id, edition_id);

-- The journal of the user, the way the app keeps it. One answer, so no limit cuts it off.
create function public.get_journal() returns json
language sql stable set search_path = '' as $$
  select coalesce(json_agg(json_strip_nulls(json_build_object(
    'day', j.day,
    'work', public.work_json(w),
    'edition', case when e.id is not null then public.edition_json(e) end,
    'page', j.page,
    'pageCount', j.page_count,
    'note', j.note
  )) order by j.day, j.id), '[]')
  from public.journal_entries j
  join public.works w on w.id = j.work_id
  left join public.editions e on e.id = j.edition_id;
$$;

alter table public.journal_entries enable row level security;

revoke all on public.journal_entries from anon, authenticated;

grant select, delete on public.journal_entries to authenticated;
-- The user is always set by the database.
grant insert (id, day, work_id, edition_id, page, page_count, note),
  update (id, day, work_id, edition_id, page, page_count, note) on public.journal_entries to authenticated;

revoke execute on function public.get_journal() from public, anon;
grant execute on function public.get_journal() to authenticated;

-- Nobody else sees the journal.
create policy "Users manage their own journal" on public.journal_entries
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

commit;
