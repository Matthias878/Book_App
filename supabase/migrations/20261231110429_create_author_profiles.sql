-- Every author has a profile like a user, with one more library that has all of their works.
begin;

-- --------------------------------------------------
-- Tables
-- --------------------------------------------------

-- The name of an author, no matter how it is written. Nobody else has one.
alter table public.profiles
  add column author_key text unique,
  add constraint profiles_author_key_check check ((kind = 'author') = (author_key is not null));

-- --------------------------------------------------
-- Functions
-- --------------------------------------------------

-- A name without capital letters, accents and punctuation. "J.R.R. Tolkien" and "J. R. R. Tolkien" are the same.
create function public.name_key(name text) returns text
language sql immutable set search_path = '' as $$
  select trim(regexp_replace(
    lower(normalize(regexp_replace(normalize(name, NFKD), '[\u0300-\u036f]', '', 'g'), NFC)),
    '[[:punct:][:space:]]+', ' ', 'g'
  ));
$$;

-- Creates the profile of an author, with the libraries that every user starts with.
create function public.create_author(name text, key text) returns uuid
language plpgsql set search_path = '' as $$
declare
  new_id uuid := gen_random_uuid();
  -- Is empty for names without Latin letters.
  short_name text := coalesce(nullif(left(regexp_replace(replace(key, 'ß', 'ss'), '[^a-z0-9]', '', 'g'), 40), ''), 'author');
  new_handle text := short_name;
begin
  while exists (select from public.profiles p where lower(p.handle) = new_handle) loop
    new_handle := short_name || floor(random() * 1000000000)::integer;
  end loop;

  insert into public.profiles (id, name, handle, kind, author_key)
  values (new_id, left(create_author.name, 100), new_handle, 'author', key);

  with created as (
    insert into public.libraries (id, owner_id, name, position)
    select lower(l.name) || '-' || new_id, new_id, l.name, l.position
    from unnest(array['Written', 'Personal', 'Wishes', 'Borrowed', 'Sold']) with ordinality as l (name, position)
    returning libraries.id
  )
  insert into public.shelves (id, library_id, name, position)
  select created.id, created.id, 'Shelf 1', 0 from created;

  return new_id;
end;
$$;

-- Puts a work into the library "Written" of each of its authors. Those without a profile get one.
create function public.add_to_authors(work public.works) returns void
language plpgsql security definer set search_path = '' as $$
declare
  author record;
  author_id uuid;
begin
  -- One after the other, so that two works can't create the same author at the same time.
  perform pg_advisory_xact_lock(hashtext('authors'));

  for author in
    select distinct on (n.key) n.key, n.name
    from (
      select trim(part) as name, public.name_key(part) as key
      from regexp_split_to_table(work.author, ',') as part
    ) as n
    -- The app writes this if it doesn't know the author.
    where n.key not in ('', 'unknown author')
  loop
    select p.id into author_id from public.profiles p where p.author_key = author.key;

    insert into public.shelf_books (id, shelf_id, work_id, position)
    values (
      gen_random_uuid()::text,
      'written-' || coalesce(author_id, public.create_author(author.name, author.key)),
      work.id,
      -- The newest work comes first, one without a date last.
      -coalesce(rpad(replace(work.first_published, '-', ''), 8, '0')::integer, 0)
    );
  end loop;
end;
$$;

create function public.add_new_work_to_authors() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.add_to_authors(new);
  return null;
end;
$$;

create trigger add_new_work_to_authors after insert on public.works
  for each row execute function public.add_new_work_to_authors();

-- The profile of the author with this name, or null if there is no work of them.
create function public.get_author(wanted text) returns json
language sql stable security definer set search_path = '' as $$
  select public.get_user(p.handle) from public.profiles p where p.author_key = public.name_key(wanted);
$$;

revoke execute on function public.name_key(text), public.create_author(text, text), public.add_to_authors(public.works),
  public.add_new_work_to_authors(), public.get_author(text) from public, anon, authenticated;
grant execute on function public.get_author(text) to anon, authenticated;

-- --------------------------------------------------
-- The authors of the works that are already there
-- --------------------------------------------------

select public.add_to_authors(w) from public.works w;

commit;
