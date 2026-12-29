-- The search looks at titles and authors only, and books that are found elsewhere can be compared with the catalogue.
begin;

-- The works whose titles and author have all words of the search, or start with them. Without any word, all works.
-- The shorter the title that has all the words, the better it fits, so an exact one always comes first.
create or replace function public.search_works(search text) returns json
language sql stable set search_path = '' as $$
  with query as (
    -- A and B are the weights of the titles and the author.
    select to_tsquery('pg_catalog.simple', string_agg(word || ':*AB', ' & ')) as words
    from regexp_split_to_table(search, '[^[:alnum:]]+') as word
    where word <> ''
  ),
  found as (
    select w as work, row_number() over (order by (
      select min(char_length(title))
      from unnest(array[w.original_title] || array(select value from jsonb_each_text(w.translated_titles))) as title
      where setweight(public.to_words(array[title]), 'A') @@ q.words
    ), char_length(w.original_title), w.original_title, w.id) as place
    from public.works w cross join query q
    where q.words is null or w.words @@ q.words
    order by place
    limit 50
  )
  select coalesce(json_agg(public.work_json(work) order by place), '[]') from found;
$$;

-- The works that have all words of one of the texts, or an edition with one of the ISBN-13s, each with its editions.
create function public.find_works(texts text[], isbns text[]) returns json
language sql stable set search_path = '' as $$
  with found as (
    select w.id
    from unnest(texts) as text
    join public.works w
      on w.words @@ plainto_tsquery('pg_catalog.simple', regexp_replace(text, '[^[:alnum:]]+', ' ', 'g'))
    union
    select e.work_id from public.editions e where e.isbn_13 = any (isbns)
  )
  select coalesce(json_agg(json_build_object(
    'work', public.work_json(w),
    'editions', (
      select coalesce(json_agg(public.edition_json(e) order by e.id), '[]') from public.editions e where e.work_id = w.id
    )
  ) order by w.id), '[]')
  from public.works w
  where w.id in (select id from found);
$$;

revoke execute on function public.find_works(text[], text[]) from public;
grant execute on function public.find_works(text[], text[]) to anon, authenticated;

commit;
