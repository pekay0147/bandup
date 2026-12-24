-- Run once before deploying speak-fix. Only the Edge Function can call this RPC.
begin;
create schema if not exists bandup_private;
revoke all on schema bandup_private from public, anon, authenticated;

create table if not exists bandup_private.students (
  slug text primary key check (slug ~ '^bu-[a-f0-9]{32}$'),
  name text not null check (char_length(name) between 1 and 40),
  code_hash text not null unique check (code_hash ~ '^[0-9a-f]{64}$'),
  goal jsonb check (jsonb_typeof(goal) = 'object'),
  goal_at timestamptz,
  active boolean not null default true,
  issued_at timestamptz not null default now()
);
create table if not exists bandup_private.sessions (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  slug text not null references bandup_private.students on delete cascade,
  expires_at timestamptz not null default now() + interval '30 days'
);
create index if not exists bu_sessions_by_student on bandup_private.sessions (slug);
create index if not exists bu_session_expiry on bandup_private.sessions (expires_at);
create table if not exists bandup_private.attempts (
  name_hash text primary key,
  count_failed integer not null,
  until_at timestamptz not null
);
create index if not exists bu_attempt_expiry on bandup_private.attempts (until_at);
revoke all on all tables in schema bandup_private from public, anon, authenticated;
alter table bandup_private.students enable row level security;
alter table bandup_private.sessions enable row level security;
alter table bandup_private.attempts enable row level security;

-- The server generates both credentials. Only their digests cross the database boundary.
create or replace function public.bu_access(
  p_action text, p_slug text default '', p_name text default '',
  p_code_hash text default '', p_session_hash text default '',
  p_goal jsonb default null, p_first boolean default false
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  student bandup_private.students%rowtype;
  attempts integer;
  name_key text;
begin
  if p_action = 'list' then
    return jsonb_build_object('students', coalesce((
      select jsonb_agg(jsonb_build_object('slug', slug, 'name', name,
        'goal', goal, 'goalAt', goal_at, 'active', active) order by issued_at desc)
      from bandup_private.students
    ), '[]'::jsonb));
  elsif p_action = 'issue' then
    insert into bandup_private.students (slug, name, code_hash)
      values (p_slug, p_name, p_code_hash) on conflict (slug) do nothing;
    if not found then return '{"error":"already_exists"}'; end if;
    return '{"ok":true}';
  elsif p_action in ('rotate', 'disable') then
    update bandup_private.students set active = (p_action = 'rotate'),
      code_hash = case when p_action = 'rotate' then p_code_hash else code_hash end,
      issued_at = now()
      where slug = p_slug;
    if not found then return '{"error":"not_found"}'; end if;
    delete from bandup_private.sessions where slug = p_slug;
    return '{"ok":true}';
  elsif p_action = 'logout' then
    delete from bandup_private.sessions where token_hash = p_session_hash;
    return '{"ok":true}';
  elsif p_action = 'login' then
    -- Lock per name, including unknown names. Failure is returned, not raised,
    -- so the rate counter commits even for rejected credentials.
    name_key := encode(sha256(convert_to(p_name, 'UTF8')), 'hex');
    delete from bandup_private.attempts where until_at <= now();
    insert into bandup_private.attempts as a (name_hash, count_failed, until_at)
      values (name_key, 1, now() + interval '10 minutes')
      on conflict (name_hash) do update set count_failed = a.count_failed + 1
      returning count_failed into attempts;
    if attempts > 8 then return '{"error":"rate_limit"}'; end if;
    select * into student from bandup_private.students
      where name = p_name and code_hash = p_code_hash and active
        and (p_slug = '' or slug = p_slug) for update;
    if not found then return '{"error":"invalid"}'; end if;
    delete from bandup_private.attempts where name_hash = name_key;
    delete from bandup_private.sessions where expires_at <= now();
    insert into bandup_private.sessions (token_hash, slug) values (p_session_hash, student.slug);
  elsif p_action in ('session', 'goal') then
    select s.* into student from bandup_private.students s
      join bandup_private.sessions t on t.slug = s.slug
      where t.token_hash = p_session_hash and t.expires_at > now() and s.active
        and (p_slug = '' or s.slug = p_slug) for update of s;
    if not found then return '{"error":"expired"}'; end if;
    if p_action = 'goal' then
      if p_goal is null or jsonb_typeof(p_goal) <> 'object' or p_goal ? 'skip'
        or coalesce(p_goal->>'w', '') not in ('유학','이민·비자','취업','교환학생','그냥 공부','기타')
        or coalesce(p_goal->>'k', '') not in ('o','e','b','s') then
        return '{"error":"bad_goal"}';
      end if;
      if exists (
        select 1 from unnest(case p_goal->>'k'
          when 'o' then array['o'] when 'e' then array['e']
          when 'b' then array['o','e'] else array['L','R','W','S'] end) as field(k)
        where jsonb_typeof(p_goal->k) is distinct from 'string'
           or (p_goal->>k) !~ '^([4-8][.][05]|9[.]0)$'
      ) then return '{"error":"bad_goal"}'; end if;
    end if;
    if p_action = 'goal' and (not p_first or student.goal is null) then
      update bandup_private.students set goal = p_goal, goal_at = now()
        where slug = student.slug returning * into student;
    end if;
  else
    return '{"error":"bad_request"}';
  end if;
  return jsonb_build_object('slug', student.slug, 'name', student.name, 'goal', student.goal);
end;
$$;
revoke all on function public.bu_access(text,text,text,text,text,jsonb,boolean) from public, anon, authenticated;
grant execute on function public.bu_access(text,text,text,text,text,jsonb,boolean) to service_role;
commit;
