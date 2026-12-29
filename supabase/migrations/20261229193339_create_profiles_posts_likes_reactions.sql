-- Is already applied to the Supabase project. Every later change gets its own migration.
begin;

-- --------------------------------------------------
-- Tables
-- --------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  handle text not null check (char_length(handle) between 1 and 50)
);

-- @Anna and @anna are the same handle.
create unique index profiles_handle_key on public.profiles (lower(handle));

create table public.posts (
  id text primary key check (char_length(id) between 1 and 100), -- created by the app
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  text text not null check (char_length(text) between 1 and 10000),
  created_at timestamptz not null default now(),
  answer_to text references public.posts (id) on delete cascade,
  book_id text,
  is_activity boolean not null default false
);

create index posts_created_at_idx on public.posts (created_at desc);
create index posts_author_id_idx on public.posts (author_id);
create index posts_answer_to_idx on public.posts (answer_to);

create table public.likes (
  post_id text not null references public.posts (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  primary key (post_id, user_id)
);

create index likes_user_id_idx on public.likes (user_id);

create table public.reactions (
  post_id text not null references public.posts (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id, emoji)
);

create index reactions_user_id_idx on public.reactions (user_id);

-- --------------------------------------------------
-- Who may do what
-- --------------------------------------------------

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.likes enable row level security;
alter table public.reactions enable row level security;

revoke all on public.profiles, public.posts, public.likes, public.reactions from anon, authenticated;

grant select on public.profiles, public.posts to anon, authenticated;
grant update (name, handle) on public.profiles to authenticated;
-- The author and the time are always set by the database.
grant insert (id, text, answer_to, book_id, is_activity) on public.posts to authenticated;
grant select, delete on public.likes, public.reactions to authenticated;
grant insert (post_id) on public.likes to authenticated;
grant insert (post_id, emoji) on public.reactions to authenticated;

create policy "Everyone sees profiles" on public.profiles
  for select to anon, authenticated using (true);
create policy "Users change their own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Everyone sees posts" on public.posts
  for select to anon, authenticated using (true);
create policy "Users write their own posts" on public.posts
  for insert to authenticated with check (author_id = (select auth.uid()));

-- Others only see how many likes and reactions there are, not from whom.
create policy "Users manage their own likes" on public.likes
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users manage their own reactions" on public.reactions
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- --------------------------------------------------
-- Functions
-- --------------------------------------------------

-- Creates the profile together with the account.
create function public.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name, handle)
  values (new.id, new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'handle');
  return new;
end;
$$;

revoke execute on function public.create_profile() from public, anon, authenticated;

create trigger create_profile after insert on auth.users
  for each row execute function public.create_profile();

-- Whether nobody else has the handle.
create function public.is_handle_free(wanted text) returns boolean
language sql stable set search_path = '' as $$
  select not exists (
    select 1 from public.profiles p
    where lower(p.handle) = lower(wanted) and p.id is distinct from (select auth.uid())
  );
$$;

-- All posts, newest first, with their likes and reactions counted.
-- It may count all likes (security definer), but never returns who they are from.
create function public.get_posts(only_own_activities boolean default false)
returns table (
  id text, author_name text, is_activity boolean, text text, created_at timestamptz,
  answer_to text, book_id text, like_count integer, liked boolean,
  reactions json, own_reactions text[]
)
language sql stable security definer set search_path = '' as $$
  select
    p.id, a.name, p.is_activity, p.text, p.created_at, p.answer_to, p.book_id,
    (select count(*)::integer from public.likes l where l.post_id = p.id),
    exists (select 1 from public.likes l where l.post_id = p.id and l.user_id = (select auth.uid())),
    coalesce(
      (select json_object_agg(r.emoji, r.total order by r.first_at)
       from (select x.emoji, count(*) as total, min(x.created_at) as first_at
             from public.reactions x where x.post_id = p.id group by x.emoji) r),
      '{}'::json),
    array(select x.emoji from public.reactions x
          where x.post_id = p.id and x.user_id = (select auth.uid()) order by x.created_at)
  from public.posts p
  join public.profiles a on a.id = p.author_id
  where not only_own_activities or (p.is_activity and p.author_id = (select auth.uid()))
  order by p.created_at desc;
$$;

revoke execute on function public.is_handle_free(text), public.get_posts(boolean) from public;
grant execute on function public.is_handle_free(text), public.get_posts(boolean) to anon, authenticated;

commit;
