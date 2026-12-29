-- One catalogue of books for everyone: works, each with a list of editions. The books on a shelf only point to them.
begin;

-- Nobody had saved a book yet when this was written. If that has changed, nothing may be dropped.
do $$
begin
  if exists (select from public.books) then
    raise exception 'The books that are already saved have to be moved into the new tables first';
  end if;
end;
$$;

drop table public.books;

-- --------------------------------------------------
-- Tables
-- --------------------------------------------------

-- All words of the texts, for the search.
create function public.to_words(texts text[]) returns tsvector
language sql immutable set search_path = '' as $$
  select to_tsvector('pg_catalog.simple', regexp_replace(array_to_string(texts, ' '), '[^[:alnum:]]+', ' ', 'g'));
$$;

-- A book, no matter which edition of it. The id is created by the app.
create table public.works (
  id text primary key check (char_length(id) between 1 and 100),
  original_title text not null check (char_length(original_title) between 1 and 5000),
  author text not null check (char_length(author) <= 5000),
  -- By the code of the language, e.g. {"de": "Der Wüstenplanet"}.
  translated_titles jsonb not null default '{}' check (jsonb_typeof(translated_titles) = 'object'),
  description text check (char_length(description) <= 10000),
  tags text[] not null default '{}',
  -- As exact as it is known: "1937-09-21", "1965-08" or "1980".
  first_published text check (first_published ~ '^\d{4}(-\d{2}){0,2}$'),
  words tsvector not null generated always as (
    setweight(public.to_words(array[original_title, translated_titles::text]), 'A')
    || setweight(public.to_words(array[author]), 'B')
    || setweight(public.to_words(tags), 'C')
    || setweight(public.to_words(array[first_published, description]), 'D')
  ) stored
);

create index works_words_idx on public.works using gin (words);

-- One of the versions in which a work was published. Everything but the work can be unknown.
create table public.editions (
  id text primary key check (char_length(id) between 1 and 100),
  work_id text not null references public.works (id) on delete cascade,
  -- Not unique, because publishers use the same ISBN again for a new print.
  isbn_10 text check (isbn_10 ~ '^\d{9}[\dX]$'),
  isbn_13 text check (isbn_13 ~ '^\d{13}$'),
  format text check (format in ('hardcover', 'paperback', 'ebook', 'audiobook')),
  -- What the publisher calls it, e.g. "75th Anniversary Edition" or "2. Auflage".
  name text check (char_length(name) <= 1000),
  -- The code of the language, e.g. "de".
  language text check (char_length(language) <= 20),
  translator text check (char_length(translator) <= 1000),
  editor text check (char_length(editor) <= 1000),
  publisher text check (char_length(publisher) <= 1000),
  -- As exact as it is known, like for the work.
  published text check (published ~ '^\d{4}(-\d{2}){0,2}$'),
  page_count integer check (page_count > 0),
  word_count integer check (word_count > 0),
  -- Lets a shelf make sure that an edition belongs to the work.
  unique (work_id, id)
);

create index editions_isbn_10_idx on public.editions (isbn_10);
create index editions_isbn_13_idx on public.editions (isbn_13);

-- The books on the shelves. A work or an edition that stands on one can't be deleted.
create table public.shelf_books (
  id text primary key check (char_length(id) between 1 and 100),
  shelf_id text not null references public.shelves (id) on delete cascade,
  work_id text not null references public.works (id),
  edition_id text,
  status text check (status in ('to-read', 'reading', 'sharable')),
  position integer not null,
  foreign key (work_id, edition_id) references public.editions (work_id, id)
);

create index shelf_books_shelf_id_idx on public.shelf_books (shelf_id);
create index shelf_books_edition_idx on public.shelf_books (work_id, edition_id);

-- --------------------------------------------------
-- Functions
-- --------------------------------------------------

-- Both return it the way the app keeps it.
create function public.work_json(work public.works) returns json
language sql stable set search_path = '' as $$
  select json_strip_nulls(json_build_object(
    'id', work.id,
    'originalTitle', work.original_title,
    'author', work.author,
    'translatedTitles', work.translated_titles,
    'description', work.description,
    'tags', work.tags,
    'firstPublished', work.first_published
  ));
$$;

create function public.edition_json(edition public.editions) returns json
language sql stable set search_path = '' as $$
  select json_strip_nulls(json_build_object(
    'id', edition.id,
    'isbn10', edition.isbn_10,
    'isbn13', edition.isbn_13,
    'format', edition.format,
    'name', edition.name,
    'language', edition.language,
    'translator', edition.translator,
    'editor', edition.editor,
    'publisher', edition.publisher,
    'published', edition.published,
    'pageCount', edition.page_count,
    'wordCount', edition.word_count
  ));
$$;

-- The works that have all words of the search, or start with them, the best one first. Without any word, all works.
create function public.search_works(search text) returns json
language sql stable set search_path = '' as $$
  with query as (
    select to_tsquery('pg_catalog.simple', string_agg(word || ':*', ' & ')) as words
    from regexp_split_to_table(search, '[^[:alnum:]]+') as word
    where word <> ''
  ),
  found as (
    select w as work, row_number() over (order by ts_rank(w.words, q.words) desc, w.original_title, w.id) as place
    from public.works w cross join query q
    where q.words is null or w.words @@ q.words
    order by place
    limit 50
  )
  select coalesce(json_agg(public.work_json(work) order by place), '[]') from found;
$$;

-- The edition with this ISBN, together with its work. Is null if there is none.
create function public.find_book_by_isbn(isbn text) returns json
language sql stable set search_path = '' as $$
  select json_build_object('work', public.work_json(w), 'edition', public.edition_json(e))
  from public.editions e
  join public.works w on w.id = e.work_id
  where e.isbn_10 = isbn or e.isbn_13 = isbn
  order by e.id
  limit 1;
$$;

-- Every library the user can edit, the way the app keeps them. One answer, so no limit cuts off the books.
create or replace function public.get_libraries() returns json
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
      from public.shelves s where s.library_id = l.id
    )
  ) order by l.position, l.id), '[]'))
  from public.libraries l;
$$;

-- --------------------------------------------------
-- Who may do what
-- --------------------------------------------------

alter table public.works enable row level security;
alter table public.editions enable row level security;
alter table public.shelf_books enable row level security;

revoke all on public.works, public.editions, public.shelf_books from anon, authenticated;

grant select on public.works, public.editions to anon, authenticated;
-- The catalogue belongs to everyone, so nobody can change or delete what is in it.
grant insert on public.works, public.editions to authenticated;
grant select, insert, update, delete on public.shelf_books to authenticated;

revoke execute on function public.to_words(text[]), public.work_json(public.works), public.edition_json(public.editions),
  public.search_works(text), public.find_book_by_isbn(text) from public;
grant execute on function public.to_words(text[]), public.work_json(public.works), public.edition_json(public.editions),
  public.search_works(text), public.find_book_by_isbn(text) to anon, authenticated;

create policy "Everyone sees works" on public.works
  for select to anon, authenticated using (true);
create policy "Users add works" on public.works
  for insert to authenticated with check (true);
create policy "Everyone sees editions" on public.editions
  for select to anon, authenticated using (true);
create policy "Users add editions" on public.editions
  for insert to authenticated with check (true);

create policy "Owners and editors manage the books on a shelf" on public.shelf_books
  for all to authenticated
  using (public.can_edit_shelf(shelf_id)) with check (public.can_edit_shelf(shelf_id));

-- --------------------------------------------------
-- The first works, which were examples in the app before
-- --------------------------------------------------

insert into public.works (id, original_title, author, translated_titles, description, tags, first_published) values
  ('work-1', 'Dune', 'Frank Herbert', '{"de": "Der Wüstenplanet"}',
    'A young nobleman has to survive on a desert planet, the only source of the most valuable substance in the universe.',
    '{Science Fiction,Politics,Desert}', '1965-08'),
  ('work-2', 'The Hobbit', 'J. R. R. Tolkien', '{"de": "Der Hobbit", "fr": "Le Hobbit"}',
    'A hobbit who likes his quiet life joins thirteen dwarves to win back their treasure from a dragon.',
    '{Fantasy,Adventure,Classic}', '1937-09-21'),
  ('work-3', 'Frankenstein', 'Mary Shelley', '{"fr": "Frankenstein ou le Prométhée moderne"}',
    'A scientist brings a creature to life and abandons it, which both of them pay for.',
    '{Horror,Science Fiction,Classic}', '1818-01-01'),
  ('work-4', 'Il nome della rosa', 'Umberto Eco', '{"en": "The Name of the Rose", "de": "Der Name der Rose"}',
    'In the year 1327, a monk investigates a series of deaths in an Italian abbey with a secret library.',
    '{Historical,Mystery,Middle Ages}', '1980'),
  ('work-5', 'ノルウェイの森', 'Haruki Murakami', '{"en": "Norwegian Wood", "de": "Naokos Lächeln"}',
    'A song takes a man back to his student days in Tokyo and to the two women he loved.',
    '{Romance,Coming of Age,Japan}', '1987'),
  ('work-6', 'And Then There Were None', 'Agatha Christie', '{"de": "Und dann gabs keines mehr"}',
    'Ten strangers are invited to an island, where one after the other is murdered.',
    '{Mystery,Thriller,Classic}', '1939');

insert into public.editions
  (id, work_id, isbn_10, isbn_13, format, name, language, translator, editor, publisher, published, page_count, word_count)
values
  ('edition-1', 'work-1', '0441172717', '9780441172719', 'paperback', null, 'en', null, null, 'Ace', '1990-09-01', 896, 188000),
  ('edition-2', 'work-1', '3453317173', '9783453317178', 'paperback', 'Neuausgabe', 'de', 'Jakob Schmidt', null, 'Heyne', '2016-01-11', 800, null),
  ('edition-3', 'work-2', '054792822X', '9780547928227', 'paperback', '75th Anniversary Edition', 'en', null, null, 'Mariner Books', '2012-09-18', 306, 95000),
  ('edition-4', 'work-2', '3608938184', '9783608938180', 'hardcover', null, 'de', 'Wolfgang Krege', null, 'Klett-Cotta', '2010', 384, null),
  ('edition-5', 'work-3', '0141439475', '9780141439471', 'paperback', null, 'en', null, 'Maurice Hindle', 'Penguin Classics', '2003-05-06', 352, 75000),
  ('edition-6', 'work-4', '3423086602', '9783423086608', 'paperback', null, 'de', 'Burkhart Kroeber', null, 'dtv', '2019-04-18', null, null),
  ('edition-7', 'work-5', '3442730503', '9783442730506', 'paperback', null, 'de', 'Ursula Gräfe', null, 'btb', '2003-02-01', 416, null),
  ('edition-8', 'work-6', '3455650716', '9783455650716', 'paperback', null, 'de', 'Sabine Deitmer', null, 'Atlantik', '2015-09-04', null, null);

commit;
