-- Users can ask to edit a library, and everyone who can edit it answers. Also keeps what a library is for.
begin;

-- --------------------------------------------------
-- Tables
-- --------------------------------------------------

-- Who would like to edit a library. Whoever can already do it is in library_editors instead.
create table public.library_requests (
  library_id text not null references public.libraries (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (library_id, user_id)
);

create index library_requests_user_id_idx on public.library_requests (user_id);

-- Only the functions below use it.
alter table public.library_requests enable row level security;
revoke all on public.library_requests from anon, authenticated;

-- What a library is for. Like its position, this is up to each user, also for the libraries of others.
alter table public.libraries add column purpose text check (purpose in ('personal', 'wishlist'));
alter table public.added_libraries add column purpose text check (purpose in ('personal', 'wishlist'));

grant insert (purpose), update (purpose) on public.libraries, public.added_libraries to authenticated;

-- --------------------------------------------------
-- Functions
-- --------------------------------------------------

-- Users don't share what they have yet, so others only see the libraries of other kinds of profiles.
create function public.can_see_library(library text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.can_edit_library(library) or exists (
    select 1 from public.libraries l join public.profiles p on p.id = l.owner_id
    where l.id = library and p.kind <> 'user'
  );
$$;

-- Who can edit a library besides its owner, and who asked for it, the first one first.
create function public.library_rights(library text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'editors', (
      select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'handle', p.handle) order by p.handle), '[]')
      from public.library_editors e join public.profiles p on p.id = e.user_id
      where e.library_id = library
    ),
    'requests', (
      select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'handle', p.handle) order by r.created_at, p.handle), '[]')
      from public.library_requests r join public.profiles p on p.id = r.user_id
      where r.library_id = library
    )
  );
$$;

-- A library the way the app keeps it. Only used by the functions that check who may see it.
create or replace function public.library_json(library public.libraries) returns json
language sql stable set search_path = '' as $$
  select (jsonb_strip_nulls(jsonb_build_object(
    'id', library.id,
    'name', library.name,
    'ownerId', library.owner_id,
    'ownerName', (select p.name from public.profiles p where p.id = library.owner_id),
    'ownerHandle', (select p.handle from public.profiles p where p.id = library.owner_id),
    -- Only for versions of the app from before this migration.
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
  )) || public.library_rights(library.id))::json;
$$;

-- The libraries of the user and those they added. An editor can take a library out of theirs, like everyone else.
-- One that its owner deleted is left out. A foreign key could remove it from added_libraries, too, but until the app
-- has noticed, it would make every sync fail that still sends it.
create or replace function public.get_libraries() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(
    public.library_json(l)::jsonb || jsonb_strip_nulls(jsonb_build_object('purpose', mine.purpose))
    order by mine.position, l.id
  ), '[]')
  from (
    select o.id, o.position, o.purpose from public.libraries o where o.owner_id = (select auth.uid())
    union all
    select a.id, a.position, a.purpose from public.added_libraries a
    where a.user_id = (select auth.uid()) and public.can_see_library(a.id)
  ) as mine
  join public.libraries l on l.id = mine.id;
$$;

-- Asks for the right to edit a library. Asking again changes nothing. Like the next two, it returns the new rights.
create function public.request_editing(library text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_see_library(library) then
    raise exception 'This library no longer exists';
  end if;

  insert into public.library_requests (library_id, user_id)
  select library, auth.uid() where not public.can_edit_library(library)
  on conflict do nothing;

  return public.library_rights(library);
end;
$$;

-- Lets someone edit a library, no matter if they asked for it. They find it at the end of their libraries.
create function public.add_editor(library text, wanted text) returns jsonb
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

    insert into public.added_libraries (user_id, id, position)
    values (editor_id, library, (
      (select count(*) from public.libraries l where l.owner_id = editor_id)
      + (select count(*) from public.added_libraries a where a.user_id = editor_id)
    ))
    on conflict do nothing;
  end if;

  delete from public.library_requests r where r.library_id = library and r.user_id = editor_id;

  return public.library_rights(library);
end;
$$;

-- Deletes a request without giving the right to edit.
create function public.decline_request(library text, asker uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_edit_library(library) then
    raise exception 'You can''t edit this library';
  end if;

  delete from public.library_requests r where r.library_id = library and r.user_id = asker;

  return public.library_rights(library);
end;
$$;

revoke execute on function public.can_see_library(text), public.library_rights(text), public.request_editing(text),
  public.add_editor(text, text), public.decline_request(text, uuid) from public, anon, authenticated;
grant execute on function public.request_editing(text), public.add_editor(text, text),
  public.decline_request(text, uuid) to authenticated;

commit;
