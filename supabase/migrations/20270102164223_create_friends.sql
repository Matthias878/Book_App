-- Users can add others as friends. The libraries that a friend marked as personal and wishlist join their own,
-- also when the friend marks another one later.
begin;

-- --------------------------------------------------
-- Tables
-- --------------------------------------------------

-- Who added whom. The other one doesn't have to add them back.
create table public.friends (
  user_id uuid not null references public.profiles (id) on delete cascade,
  friend_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

create index friends_friend_id_idx on public.friends (friend_id);

-- Only the functions below use it.
alter table public.friends enable row level security;
revoke all on public.friends from anon, authenticated;

-- --------------------------------------------------
-- What others can see
-- --------------------------------------------------

-- Of a user, others see the libraries that its owner marked as personal or wishlist. For this, they need an account.
create or replace function public.can_see_library(library text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.can_edit_library(library) or exists (
    select 1 from public.libraries l join public.profiles p on p.id = l.owner_id
    where l.id = library and (p.kind <> 'user' or (l.purpose is not null and (select auth.uid()) is not null))
  );
$$;

-- Everything a profile shows, or null if nobody has this handle. What users read, and when, stays hidden.
create or replace function public.get_user(wanted text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'name', p.name,
    'handle', p.handle,
    'friend', exists (select 1 from public.friends f where f.user_id = (select auth.uid()) and f.friend_id = p.id),
    'readingNow', p.reading_now and p.kind <> 'user',
    'libraries', (
      select coalesce(json_agg(public.library_json(l) order by l.position, l.id), '[]')
      from public.libraries l where l.owner_id = p.id and public.can_see_library(l.id)
    ),
    'readingDays', (
      select coalesce(json_agg(d.day), '[]') from public.reading_days d where d.user_id = p.id and p.kind <> 'user'
    ),
    'recentBookIds', (
      select coalesce(json_agg(a.book_id order by a.created_at desc), '[]')
      from public.posts a where a.author_id = p.id and a.is_activity and a.book_id is not null
    )
  )
  from public.profiles p
  where lower(p.handle) = lower(wanted);
$$;

-- --------------------------------------------------
-- The libraries of a user
-- --------------------------------------------------

-- Puts a library of someone else at the end of those of a user. Does nothing if it is already there.
create function public.add_library(person uuid, library text) returns void
language sql set search_path = '' as $$
  insert into public.added_libraries (user_id, id, position)
  values (person, library, (
    (select count(*) from public.libraries l where l.owner_id = person)
    + (select count(*) from public.added_libraries a where a.user_id = person)
  ))
  on conflict do nothing;
$$;

-- Takes it out of theirs again, unless they can edit it.
create function public.take_library(person uuid, library text) returns void
language sql set search_path = '' as $$
  delete from public.added_libraries a
  where a.user_id = person and a.id = library
    and not exists (select 1 from public.library_editors e where e.library_id = library and e.user_id = person);
$$;

-- The same as before, but with add_library.
create or replace function public.add_editor(library text, wanted text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  editor_id uuid;
begin
  if not public.can_edit_library(library) then
    raise exception 'You can''t edit this library';
  end if;

  select p.id into editor_id from public.profiles p where lower(p.handle) = lower(wanted);
  if editor_id is null then
    raise exception 'There is no @%', wanted;
  end if;

  if not exists (select 1 from public.libraries l where l.id = library and l.owner_id = editor_id) then
    insert into public.library_editors (library_id, user_id) values (library, editor_id)
    on conflict do nothing;

    perform public.add_library(editor_id, library);
  end if;

  delete from public.library_requests r where r.library_id = library and r.user_id = editor_id;

  return public.library_rights(library);
end;
$$;

-- --------------------------------------------------
-- One library for each purpose
-- --------------------------------------------------

-- A user has at most one library for each purpose, no matter on which device they marked it. The newest mark counts.
create function public.keep_newest_purpose() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  person uuid;
begin
  if tg_table_name = 'libraries' then
    person := new.owner_id;
  else
    person := new.user_id;
  end if;

  update public.libraries l set purpose = null
  where l.owner_id = person and l.purpose = new.purpose and l.id <> new.id;
  update public.added_libraries a set purpose = null
  where a.user_id = person and a.purpose = new.purpose and a.id <> new.id;

  return null;
end;
$$;

create trigger keep_newest_purpose after insert or update of purpose on public.libraries
  for each row when (new.purpose is not null) execute function public.keep_newest_purpose();
create trigger keep_newest_purpose after insert or update of purpose on public.added_libraries
  for each row when (new.purpose is not null) execute function public.keep_newest_purpose();

-- --------------------------------------------------
-- Friends
-- --------------------------------------------------

-- Everyone who added the owner as a friend gets a library once it is marked, and loses it once it no longer is.
-- The app saves all of a library at once, so the mark is often the same. Then, one they took out stays out.
create function public.share_with_friends() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.purpose is not null and (tg_op = 'INSERT' or old.purpose is null) then
    perform public.add_library(f.user_id, new.id) from public.friends f where f.friend_id = new.owner_id;
  elsif new.purpose is null and tg_op = 'UPDATE' and old.purpose is not null then
    perform public.take_library(f.user_id, new.id) from public.friends f where f.friend_id = new.owner_id;
  end if;

  return null;
end;
$$;

create trigger share_with_friends after insert or update of purpose on public.libraries
  for each row execute function public.share_with_friends();

-- Adds someone as a friend, together with the libraries they marked. Adding them again changes nothing.
create function public.add_friend(wanted text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  added_id uuid;
begin
  select p.id into added_id from public.profiles p where lower(p.handle) = lower(wanted);
  if added_id is null then
    raise exception 'There is no @%', wanted;
  elsif added_id = auth.uid() then
    raise exception 'This is your own handle';
  end if;

  insert into public.friends (user_id, friend_id) values (auth.uid(), added_id)
  on conflict do nothing;

  if found then
    perform public.add_library(auth.uid(), l.id)
    from (select id from public.libraries where owner_id = added_id and purpose is not null order by position, id) as l;
  end if;
end;
$$;

-- Removes someone from the friends of the user, together with the libraries they marked.
create function public.remove_friend(wanted text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  removed_id uuid;
begin
  delete from public.friends f using public.profiles p
  where f.user_id = auth.uid() and f.friend_id = p.id and lower(p.handle) = lower(wanted)
  returning p.id into removed_id;

  perform public.take_library(auth.uid(), l.id)
  from public.libraries l where l.owner_id = removed_id and l.purpose is not null;
end;
$$;

revoke execute on function public.add_library(uuid, text), public.take_library(uuid, text), public.keep_newest_purpose(),
  public.share_with_friends(), public.add_friend(text), public.remove_friend(text) from public, anon, authenticated;
grant execute on function public.add_friend(text), public.remove_friend(text) to authenticated;

-- --------------------------------------------------
-- The examples
-- --------------------------------------------------

-- Like the first libraries of every user.
update public.libraries l
set purpose = case l.name when 'Personal' then 'personal' else 'wishlist' end
from public.profiles p
where p.id = l.owner_id and p.kind = 'example' and l.name in ('Personal', 'Wishes');

commit;
