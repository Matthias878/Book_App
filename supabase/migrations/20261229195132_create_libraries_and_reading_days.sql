begin;

-- --------------------------------------------------
-- Tables
-- --------------------------------------------------

-- The ids are created by the app, so a library can be filled before it is sent.
create table public.libraries (
  id text primary key check (char_length(id) between 1 and 100),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 1000),
  position integer not null
);

create index libraries_owner_id_idx on public.libraries (owner_id);

-- Who can change a library besides its owner.
create table public.library_editors (
  library_id text not null references public.libraries (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (library_id, user_id)
);

create index library_editors_user_id_idx on public.library_editors (user_id);

create table public.shelves (
  id text primary key check (char_length(id) between 1 and 100),
  library_id text not null references public.libraries (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 1000),
  icon text check (char_length(icon) <= 100),
  position integer not null
);

create index shelves_library_id_idx on public.shelves (library_id);

create table public.books (
  id text primary key check (char_length(id) between 1 and 100),
  shelf_id text not null references public.shelves (id) on delete cascade,
  work_id text check (char_length(work_id) <= 100),
  title text not null check (char_length(title) <= 5000),
  author text not null check (char_length(author) <= 5000),
  status text check (status in ('to-read', 'reading', 'sharable')),
  isbn text check (char_length(isbn) <= 20),
  position integer not null
);

create index books_shelf_id_idx on public.books (shelf_id);

create table public.reading_days (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);

-- --------------------------------------------------
-- Functions
-- --------------------------------------------------

-- Both only tell the user about their own rights. They are security definer, because the
-- policies below use them and would otherwise check each other forever.
create function public.can_edit_library(library text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.libraries l where l.id = library and l.owner_id = (select auth.uid()))
    or exists (select 1 from public.library_editors e where e.library_id = library and e.user_id = (select auth.uid()));
$$;

create function public.can_edit_shelf(shelf text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.shelves s where s.id = shelf and public.can_edit_library(s.library_id));
$$;

-- Every library the user can edit, the way the app keeps them. One answer, so no limit cuts off the books.
create function public.get_libraries() returns json
language sql stable set search_path = '' as $$
  select json_strip_nulls(coalesce(json_agg(json_build_object(
    'id', l.id,
    'name', l.name,
    'ownerId', l.owner_id,
    'editorIds', (select coalesce(json_agg(e.user_id), '[]') from public.library_editors e where e.library_id = l.id),
    'shelves', (
      select coalesce(json_agg(json_build_object(
        'id', s.id,
        'name', s.name,
        'icon', s.icon,
        'books', (
          select coalesce(json_agg(json_build_object(
            'id', b.id,
            'workId', b.work_id,
            'title', b.title,
            'author', b.author,
            'status', b.status,
            'isbn', b.isbn
          ) order by b.position, b.id), '[]')
          from public.books b where b.shelf_id = s.id
        )
      ) order by s.position, s.id), '[]')
      from public.shelves s where s.library_id = l.id
    )
  ) order by l.position, l.id), '[]'))
  from public.libraries l;
$$;

-- --------------------------------------------------
-- Who may do what
-- --------------------------------------------------

alter table public.libraries enable row level security;
alter table public.library_editors enable row level security;
alter table public.shelves enable row level security;
alter table public.books enable row level security;
alter table public.reading_days enable row level security;

revoke all on public.libraries, public.library_editors, public.shelves, public.books, public.reading_days
  from anon, authenticated;

grant select, delete on public.libraries, public.library_editors, public.shelves, public.books to authenticated;
-- The owner is always set by the database.
grant insert (id, name, position), update (id, name, position) on public.libraries to authenticated;
grant insert on public.library_editors to authenticated;
grant insert, update on public.shelves, public.books to authenticated;
grant select on public.reading_days to authenticated;
grant insert (day) on public.reading_days to authenticated;

revoke execute on function public.can_edit_library(text), public.can_edit_shelf(text), public.get_libraries()
  from public, anon;
grant execute on function public.can_edit_library(text), public.can_edit_shelf(text), public.get_libraries()
  to authenticated;

-- The owner is compared directly, because the function doesn't see a library that is just being created.
create policy "Owners and editors see a library" on public.libraries
  for select to authenticated using (owner_id = (select auth.uid()) or public.can_edit_library(id));
create policy "Users create their own libraries" on public.libraries
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "Owners change their libraries" on public.libraries
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "Owners delete their libraries" on public.libraries
  for delete to authenticated using (owner_id = (select auth.uid()));

create policy "Owners and editors see who can edit" on public.library_editors
  for select to authenticated using (public.can_edit_library(library_id));
create policy "Owners choose the editors" on public.library_editors
  for insert to authenticated
  with check (exists (select 1 from public.libraries l where l.id = library_id and l.owner_id = (select auth.uid())));
create policy "Owners remove editors" on public.library_editors
  for delete to authenticated
  using (exists (select 1 from public.libraries l where l.id = library_id and l.owner_id = (select auth.uid())));

create policy "Owners and editors manage shelves" on public.shelves
  for all to authenticated
  using (public.can_edit_library(library_id)) with check (public.can_edit_library(library_id));
create policy "Owners and editors manage books" on public.books
  for all to authenticated
  using (public.can_edit_shelf(shelf_id)) with check (public.can_edit_shelf(shelf_id));

create policy "Users see their own reading days" on public.reading_days
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users add their own reading days" on public.reading_days
  for insert to authenticated with check (user_id = (select auth.uid()));

commit;
