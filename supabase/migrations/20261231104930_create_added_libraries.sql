begin;

-- The libraries of others that a user added to their own. The id is the one of the library. It has no foreign key yet,
-- because the libraries of the example users can be added, too, and those are only in the app.
create table public.added_libraries (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 100),
  -- Counted together with the user's own libraries.
  position integer not null,
  primary key (user_id, id)
);

alter table public.added_libraries enable row level security;

revoke all on public.added_libraries from anon, authenticated;

grant select, delete on public.added_libraries to authenticated;
-- The user is always set by the database.
grant insert (id, position), update (id, position) on public.added_libraries to authenticated;

create policy "Users manage the libraries they added" on public.added_libraries
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

commit;
