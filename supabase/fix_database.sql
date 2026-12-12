-- Additive Z MEDIA repair migration.
-- Apply after the project's existing supabase.sql in the Supabase SQL Editor.
-- It preserves existing rows and uses the existing wm_* schema; it does not
-- create parallel posts, profiles, comments, likes, or saved-post tables.

do $$
declare
  missing_tables text;
begin
  select string_agg(required.table_name, ', ' order by required.table_name)
    into missing_tables
  from (values
    ('wm_profiles'),
    ('wm_admins'),
    ('wm_categories'),
    ('wm_site_settings'),
    ('wm_news_articles'),
    ('wm_news_comments'),
    ('wm_news_likes'),
    ('wm_news_saved_posts'),
    ('wm_ai_agents'),
    ('wm_ai_comment_replies')
  ) as required(table_name)
  where to_regclass(format('public.%I', required.table_name)) is null;

  if missing_tables is not null then
    raise exception 'Missing Z MEDIA base tables: %. Apply supabase.sql before this migration.', missing_tables;
  end if;
  if to_regprocedure('public.wm_is_admin(uuid)') is null
     or to_regprocedure('public.wm_is_active(uuid)') is null
     or to_regprocedure('public.wm_has_current_legal_consent()') is null then
    raise exception 'Z MEDIA authorization functions are missing. Apply supabase.sql before this migration.';
  end if;
end;
$$;

alter table public.wm_news_comments
  add column if not exists is_featured boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists wm_news_comments_roots_page_idx
  on public.wm_news_comments (article_id, created_at desc, id desc)
  where parent_id is null;
create index if not exists wm_news_comments_replies_page_idx
  on public.wm_news_comments (parent_id, created_at, id)
  where parent_id is not null;
create index if not exists wm_news_likes_user_article_idx
  on public.wm_news_likes (user_id, article_id);

create table if not exists public.wm_news_views (
  article_id uuid not null references public.wm_news_articles(id) on delete cascade,
  viewer_id uuid not null,
  is_authenticated boolean not null,
  created_at timestamptz not null default now(),
  primary key (article_id, viewer_id, is_authenticated)
);
create index if not exists wm_news_views_article_created_idx
  on public.wm_news_views (article_id, created_at desc);
alter table public.wm_news_views enable row level security;
revoke all on public.wm_news_views from anon, authenticated, public;

create or replace function public.wm_guard_comment_parent_depth()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  parent_article uuid;
  parent_parent uuid;
begin
  if new.parent_id is null then
    return new;
  end if;

  select c.article_id, c.parent_id into parent_article, parent_parent
  from public.wm_news_comments c
  where c.id = new.parent_id;

  if not found
     or parent_article is distinct from new.article_id
     or parent_parent is not null then
    raise exception 'Replies must target a root comment on the same article'
      using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.wm_guard_comment_parent_depth() from public, anon, authenticated;
drop trigger if exists wm_comment_parent_root_only on public.wm_news_comments;
create trigger wm_comment_parent_root_only
  before insert or update on public.wm_news_comments
  for each row execute function public.wm_guard_comment_parent_depth();

alter table public.wm_profiles enable row level security;
alter table public.wm_news_articles enable row level security;
alter table public.wm_news_comments enable row level security;
alter table public.wm_news_likes enable row level security;
alter table public.wm_news_saved_posts enable row level security;

drop policy if exists "Public profile cards" on public.wm_profiles;
create policy "Public profile cards" on public.wm_profiles
  for select to anon, authenticated using (true);
drop policy if exists "Users create own profile" on public.wm_profiles;
create policy "Users create own profile" on public.wm_profiles
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Users update own profile" on public.wm_profiles;
create policy "Users update own profile" on public.wm_profiles
  for update to authenticated using (user_id = auth.uid() and public.wm_is_active())
  with check (user_id = auth.uid() and public.wm_is_active());

drop policy if exists "Published news is public" on public.wm_news_articles;
create policy "Published news is public" on public.wm_news_articles
  for select to anon, authenticated
  using (status = 'published' or public.wm_is_admin());
drop policy if exists "Admins manage news" on public.wm_news_articles;
create policy "Admins manage news" on public.wm_news_articles
  for all to authenticated
  using (public.wm_is_admin())
  with check (public.wm_is_admin());

drop policy if exists "Read comments on published news" on public.wm_news_comments;
create policy "Read comments on published news" on public.wm_news_comments
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.wm_news_articles n
      where n.id = public.wm_news_comments.article_id
        and (n.status = 'published' or public.wm_is_admin())
    )
  );
drop policy if exists "Authenticated users add comments" on public.wm_news_comments;
drop policy if exists "Signed-in users comment as themselves" on public.wm_news_comments;
create policy "Authenticated users add comments" on public.wm_news_comments
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and public.wm_is_active()
    and public.wm_has_current_legal_consent()
    and (
      public.wm_is_admin()
      or exists (
        select 1 from public.wm_news_articles n
        where n.id = public.wm_news_comments.article_id
          and n.status = 'published'
      )
    )
    and (
      parent_id is null
      or exists (
        select 1 from public.wm_news_comments parent
        where parent.id = public.wm_news_comments.parent_id
          and parent.article_id = public.wm_news_comments.article_id
          and parent.parent_id is null
      )
    )
  );
drop policy if exists "Owners edit comments" on public.wm_news_comments;
create policy "Owners edit comments" on public.wm_news_comments
  for update to authenticated
  using (
    (author_id = auth.uid() and public.wm_is_active() and public.wm_has_current_legal_consent())
    or public.wm_is_admin()
  )
  with check (
    (author_id = auth.uid() and public.wm_is_active() and public.wm_has_current_legal_consent())
    or public.wm_is_admin()
  );
drop policy if exists "Owners or admins delete comments" on public.wm_news_comments;
create policy "Owners or admins delete comments" on public.wm_news_comments
  for delete to authenticated
  using (
    (author_id = auth.uid() and public.wm_is_active() and public.wm_has_current_legal_consent())
    or public.wm_is_admin()
  );

drop policy if exists "Read likes" on public.wm_news_likes;
create policy "Read likes" on public.wm_news_likes
  for select to authenticated
  using (user_id = auth.uid() and public.wm_is_active());
drop policy if exists "Users like as themselves" on public.wm_news_likes;
create policy "Users like as themselves" on public.wm_news_likes
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.wm_is_active()
    and public.wm_has_current_legal_consent()
    and exists (
      select 1 from public.wm_news_articles n
      where n.id = public.wm_news_likes.article_id and n.status = 'published'
    )
  );
drop policy if exists "Users remove own likes" on public.wm_news_likes;
create policy "Users remove own likes" on public.wm_news_likes
  for delete to authenticated
  using (user_id = auth.uid() and public.wm_is_active() and public.wm_has_current_legal_consent());

drop policy if exists "Users read own saved posts" on public.wm_news_saved_posts;
create policy "Users read own saved posts" on public.wm_news_saved_posts
  for select to authenticated
  using (user_id = auth.uid() and public.wm_is_active());
drop policy if exists "Users save published news" on public.wm_news_saved_posts;
create policy "Users save published news" on public.wm_news_saved_posts
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.wm_is_active()
    and public.wm_has_current_legal_consent()
    and exists (
      select 1 from public.wm_news_articles n
      where n.id = public.wm_news_saved_posts.article_id and n.status = 'published'
    )
  );
drop policy if exists "Users remove own saved posts" on public.wm_news_saved_posts;
create policy "Users remove own saved posts" on public.wm_news_saved_posts
  for delete to authenticated
  using (user_id = auth.uid() and public.wm_is_active() and public.wm_has_current_legal_consent());

grant usage on schema public to anon, authenticated;
grant select on public.wm_profiles, public.wm_news_articles, public.wm_news_comments to anon, authenticated;
grant select on public.wm_news_likes, public.wm_news_saved_posts to authenticated;
grant update (display_name, avatar_path) on public.wm_profiles to authenticated;
grant insert, update, delete on public.wm_news_comments to authenticated;
grant insert, delete on public.wm_news_likes, public.wm_news_saved_posts to authenticated;

create or replace function public.wm_comment_thread_page(
  p_article_id uuid,
  p_root_limit integer default 20,
  p_offset integer default 0
)
returns table (
  id uuid,
  article_id uuid,
  author_id uuid,
  content text,
  created_at timestamptz,
  display_name text,
  avatar_path text,
  is_admin boolean,
  reply_count bigint,
  first_replies jsonb,
  total_count bigint
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with roots as (
    select c.id, c.article_id, c.author_id, c.content, c.created_at,
           p.display_name, p.avatar_path,
           public.wm_is_admin(c.author_id) as is_admin,
           count(*) over ()::bigint as total_count
    from public.wm_news_comments c
    join public.wm_news_articles a on a.id = c.article_id
    left join public.wm_profiles p on p.user_id = c.author_id
    where c.article_id = p_article_id
      and c.parent_id is null
      and (a.status = 'published' or public.wm_is_admin())
    order by c.created_at desc, c.id desc
    limit greatest(1, least(coalesce(p_root_limit, 20), 50))
    offset greatest(0, coalesce(p_offset, 0))
  ),
  raw_replies as (
    select c.id, c.parent_id, c.author_id, null::uuid as agent_id,
           c.content, c.created_at, p.display_name, p.avatar_path,
           public.wm_is_admin(c.author_id) as is_verified,
           'user'::text as reply_kind
    from public.wm_news_comments c
    join roots r on r.id = c.parent_id
    left join public.wm_profiles p on p.user_id = c.author_id
    union all
    select ar.id, ar.comment_id, null::uuid, ar.agent_id,
           ar.content, ar.created_at, ag.display_name, ag.avatar_path,
           ag.is_verified, 'ai'::text
    from public.wm_ai_comment_replies ar
    join roots r on r.id = ar.comment_id
    join public.wm_ai_agents ag on ag.id = ar.agent_id and ag.is_active
  ),
  reply_rows as (
    select raw.*,
           row_number() over (partition by raw.parent_id order by raw.created_at, raw.id) as position,
           count(*) over (partition by raw.parent_id) as total,
           (select count(*) from public.wm_news_comments nested where nested.parent_id = raw.id)
           + (select count(*) from public.wm_ai_comment_replies nested where nested.comment_id = raw.id) as child_count
    from raw_replies raw
  ),
  initial_replies as (
    select parent_id, max(total)::bigint as total,
           jsonb_agg(jsonb_build_object(
             'id', id, 'reply_kind', reply_kind, 'author_id', author_id,
             'agent_id', agent_id, 'content', content, 'created_at', created_at,
             'display_name', display_name, 'avatar_path', avatar_path,
             'is_verified', is_verified, 'reply_count', child_count
           ) order by created_at) as items
    from reply_rows
    where position <= 3
    group by parent_id
  )
  select r.id, r.article_id, r.author_id, r.content, r.created_at,
         r.display_name, r.avatar_path, r.is_admin,
         coalesce((select max(rr.total) from reply_rows rr where rr.parent_id = r.id), 0)::bigint,
         coalesce(ir.items, '[]'::jsonb), r.total_count
  from roots r
  left join initial_replies ir on ir.parent_id = r.id
  order by r.created_at desc, r.id desc;
$$;
revoke all on function public.wm_comment_thread_page(uuid, integer, integer) from public;
grant execute on function public.wm_comment_thread_page(uuid, integer, integer) to anon, authenticated;

create or replace function public.wm_increment_view(article uuid, visitor_id uuid default null)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  effective_viewer uuid;
  authenticated_viewer boolean := auth.uid() is not null;
begin
  if article is null then
    raise exception 'Article is required' using errcode = '22023';
  end if;
  effective_viewer := case when authenticated_viewer then auth.uid() else visitor_id end;
  if effective_viewer is null then
    raise exception 'Anonymous viewer ID is required' using errcode = '22023';
  end if;

  insert into public.wm_news_views (article_id, viewer_id, is_authenticated)
  select n.id, effective_viewer, authenticated_viewer
  from public.wm_news_articles n
  where n.id = article and n.status = 'published'
  on conflict (article_id, viewer_id, is_authenticated) do nothing;
  if found then
    update public.wm_news_articles
    set view_count = view_count + 1
    where id = article and status = 'published';
  end if;
end;
$$;
revoke all on function public.wm_increment_view(uuid, uuid) from public;
grant execute on function public.wm_increment_view(uuid, uuid) to anon, authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.wm_news_comments;
    exception when duplicate_object then
      null;
    end;
  end if;
end;
$$;

-- This project stores article images in wm_news_articles.image_path and
-- extra_images (text[]), not a separate post_images table. Notifications are
-- not used by the current application. No unused tables are created here.
