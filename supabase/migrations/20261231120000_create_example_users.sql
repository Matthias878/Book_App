-- Anna, Ben and Clara, who wrote the posts that are still examples in the app. Everyone can look at their profiles.
begin;

-- --------------------------------------------------
-- Tables
-- --------------------------------------------------

alter table public.profiles
  -- Nobody can log in as an example.
  add column is_example boolean not null default false,
  -- Whether they are in the reading mode. The app doesn't send it yet.
  add column reading_now boolean not null default false;

-- --------------------------------------------------
-- Functions
-- --------------------------------------------------

-- A library the way the app keeps it. Only used by the functions below, which check who may see it.
create function public.library_json(library public.libraries) returns json
language sql stable set search_path = '' as $$
  select json_strip_nulls(json_build_object(
    'id', library.id,
    'name', library.name,
    'ownerId', library.owner_id,
    'ownerName', (select p.name from public.profiles p where p.id = library.owner_id),
    'editorIds', (select coalesce(json_agg(e.user_id), '[]') from public.library_editors e where e.library_id = library.id),
    'shelves', (
      select coalesce(json_agg(json_build_object(
        'id', s.id,
        'name', s.name,
        'icon', s.icon,
        'books', (
          select coalesce(json_agg(json_build_object(
            'id', b.id,
            'work', public.work_json(w),
            'edition', case when e.id is not null then public.edition_json(e) end,
            'status', b.status
          ) order by b.position, b.id), '[]')
          from public.shelf_books b
          join public.works w on w.id = b.work_id
          left join public.editions e on e.id = b.edition_id
          where b.shelf_id = s.id
        )
      ) order by s.position, s.id), '[]')
      from public.shelves s where s.library_id = library.id
    )
  ));
$$;

-- Every library the user can edit, and those they added. Real users don't share what they have yet, so among the
-- libraries of others, only those of the examples can be seen. That is checked here (security definer).
-- One that its owner deleted is left out. A foreign key could remove it from added_libraries, too, but until the app
-- has noticed, it would make every sync fail that still sends it.
create or replace function public.get_libraries() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(public.library_json(l) order by coalesce(a.position, l.position), l.id), '[]')
  from public.libraries l
  join public.profiles p on p.id = l.owner_id
  left join public.added_libraries a on a.id = l.id and a.user_id = (select auth.uid())
  where public.can_edit_library(l.id) or (a.id is not null and p.is_example);
$$;

-- Everything a profile shows, or null if there is no example with this handle.
create function public.get_user(wanted text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'name', p.name,
    'handle', p.handle,
    'readingNow', p.reading_now,
    'libraries', (
      select coalesce(json_agg(public.library_json(l) order by l.position, l.id), '[]')
      from public.libraries l where l.owner_id = p.id
    ),
    'readingDays', (select coalesce(json_agg(d.day), '[]') from public.reading_days d where d.user_id = p.id),
    'recentBookIds', (
      select coalesce(json_agg(a.book_id order by a.created_at desc), '[]')
      from public.posts a where a.author_id = p.id and a.is_activity and a.book_id is not null
    )
  )
  from public.profiles p
  where lower(p.handle) = lower(wanted) and p.is_example;
$$;

revoke execute on function public.library_json(public.libraries), public.get_user(text) from public, anon, authenticated;
grant execute on function public.get_user(text) to anon, authenticated;

-- --------------------------------------------------
-- The examples
-- --------------------------------------------------

-- Without an email and a password, nobody can log in. Supabase can't read accounts whose tokens are null.
insert into auth.users (
  instance_id, id, aud, role, raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', id::uuid, 'authenticated', 'authenticated', '{}',
  jsonb_build_object('name', name, 'handle', handle), now(), now(), '', '', '', ''
from (values
  ('00000000-0000-4000-8000-000000000001', 'Anna', 'anna_reads'),
  ('00000000-0000-4000-8000-000000000002', 'Ben', 'ben_and_coffee'),
  ('00000000-0000-4000-8000-000000000003', 'Clara', 'clara_b')
) as example (id, name, handle);

-- Their profiles were created together with the accounts.
update public.profiles
set is_example = true, reading_now = handle = 'anna_reads'
where handle in ('anna_reads', 'ben_and_coffee', 'clara_b');

insert into public.works (id, original_title, author, translated_titles, first_published) values
  ('work-7', 'The Left Hand of Darkness', 'Ursula K. Le Guin', '{"de": "Die linke Hand der Dunkelheit"}', '1969'),
  ('work-8', 'Hyperion', 'Dan Simmons', '{}', '1989'),
  ('work-9', 'Middlemarch', 'George Eliot', '{}', '1871'),
  ('work-10', 'Station Eleven', 'Emily St. John Mandel', '{"de": "Das Licht der letzten Tage"}', '2014'),
  ('work-11', 'Kindred', 'Octavia E. Butler', '{}', '1979'),
  ('work-12', 'The Martian', 'Andy Weir', '{"de": "Der Marsianer"}', '2011'),
  ('work-13', 'Ready Player One', 'Ernest Cline', '{}', '2011'),
  ('work-14', 'コーヒーが冷めないうちに', 'Toshikazu Kawaguchi', '{"en": "Before the Coffee Gets Cold", "de": "Bevor der Kaffee kalt wird"}', '2015'),
  ('work-15', 'The World Atlas of Coffee', 'James Hoffmann', '{}', '2014'),
  ('work-16', 'コンビニ人間', 'Sayaka Murata', '{"en": "Convenience Store Woman", "de": "Die Ladenhüterin"}', '2016'),
  ('work-17', 'O Alquimista', 'Paulo Coelho', '{"en": "The Alchemist", "de": "Der Alchimist"}', '1988'),
  ('work-18', 'Life of Pi', 'Yann Martel', '{"de": "Schiffbruch mit Tiger"}', '2001'),
  ('work-19', 'A Wizard of Earthsea', 'Ursula K. Le Guin', '{"de": "Der Magier der Erdsee"}', '1968'),
  ('work-20', 'Piranesi', 'Susanna Clarke', '{}', '2020'),
  ('work-21', 'The Thursday Murder Club', 'Richard Osman', '{"de": "Der Donnerstagsmordclub"}', '2020'),
  ('work-22', 'Gone Girl', 'Gillian Flynn', '{}', '2012'),
  ('work-23', 'The Da Vinci Code', 'Dan Brown', '{"de": "Sakrileg"}', '2003');

create temporary table example_books on commit drop as
select p.id as owner_id, p.name as owner_name, b.handle || '-' || b.library as library_id, b.*
from (values
  ('anna_reads', 0, 'Personal', 0, 'work-1', 'reading'),
  ('anna_reads', 0, 'Personal', 1, 'work-7', 'sharable'),
  ('anna_reads', 0, 'Personal', 2, 'work-3', null),
  ('anna_reads', 1, 'Wishes', 0, 'work-8', 'to-read'),
  ('anna_reads', 1, 'Wishes', 1, 'work-9', 'to-read'),
  ('anna_reads', 2, 'Borrowed', 0, 'work-10', 'reading'),
  ('anna_reads', 2, 'Borrowed', 1, 'work-11', 'to-read'),
  ('anna_reads', 3, 'Sold', 0, 'work-12', null),
  ('anna_reads', 3, 'Sold', 1, 'work-13', null),
  ('ben_and_coffee', 0, 'Personal', 0, 'work-14', 'reading'),
  ('ben_and_coffee', 0, 'Personal', 1, 'work-2', 'sharable'),
  ('ben_and_coffee', 1, 'Wishes', 0, 'work-5', 'to-read'),
  ('ben_and_coffee', 1, 'Wishes', 1, 'work-15', 'to-read'),
  ('ben_and_coffee', 2, 'Borrowed', 0, 'work-16', 'reading'),
  ('ben_and_coffee', 3, 'Sold', 0, 'work-17', null),
  ('ben_and_coffee', 3, 'Sold', 1, 'work-18', null),
  ('clara_b', 0, 'Personal', 0, 'work-6', 'reading'),
  ('clara_b', 0, 'Personal', 1, 'work-19', 'reading'),
  ('clara_b', 0, 'Personal', 2, 'work-20', 'sharable'),
  ('clara_b', 1, 'Wishes', 0, 'work-1', 'to-read'),
  ('clara_b', 1, 'Wishes', 1, 'work-21', 'to-read'),
  ('clara_b', 2, 'Borrowed', 0, 'work-4', 'to-read'),
  ('clara_b', 3, 'Sold', 0, 'work-22', null),
  ('clara_b', 3, 'Sold', 1, 'work-23', null)
) as b (handle, library_position, library, position, work_id, status)
join public.profiles p on p.handle = b.handle;

insert into public.libraries (id, owner_id, name, position)
select distinct library_id, owner_id, library, library_position from example_books;

insert into public.shelves (id, library_id, name, position)
select distinct library_id, library_id, 'Shelf 1', 0 from example_books;

insert into public.shelf_books (id, shelf_id, work_id, status, position)
select library_id || '-' || position, library_id, work_id, status, position from example_books;

-- The first book of each library was added last, those of the first library most recently.
insert into public.posts (id, author_id, text, created_at, book_id, is_activity)
select
  library_id || '-activity', owner_id,
  format('%s has added %s by %s to %s library', owner_name, coalesce(w.translated_titles ->> 'en', w.original_title), w.author, library),
  now() - (library_position + 1) * interval '1 day', library_id || '-' || position, true
from example_books
join public.works w on w.id = work_id
where position = 0;

insert into public.reading_days (user_id, day)
select p.id, current_date - days_ago
from (values
  ('anna_reads', array[0, 1, 2, 4, 5, 8, 9, 10, 13, 15, 16, 20, 22, 23, 31, 33, 34, 38]),
  ('ben_and_coffee', array[3, 6, 7, 14, 21, 28, 35]),
  ('clara_b', array[1, 2, 3, 5, 9, 11, 12, 17, 18, 24, 26, 30, 32, 40])
) as example (handle, days)
join public.profiles p on p.handle = example.handle
cross join unnest(example.days) as days_ago;

commit;
