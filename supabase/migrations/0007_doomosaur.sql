-- DOOMOSAUR: a temporary event. Ships switched off.
--
--   Go live:    update public.event_config set enabled = true  where id = 'doomosaur';
--   Stop now:   update public.event_config set enabled = false where id = 'doomosaur';
--   Clean up:   drop function public.doomosaur(), public.doomosaur_submit(uuid,date,int,int,jsonb),
--               public.doomosaur_view(uuid); drop table public.event_scores, public.event_config;
begin;

create table public.event_config (
  id text primary key,
  enabled boolean not null default false,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  check (ends_at > starts_at)
);
insert into public.event_config values
  ('doomosaur', false, '2026-12-23T00:00:00+08', '2027-01-11T00:00:00+08'); -- through Jan 10, Manila

create table public.event_scores (
  owner uuid not null references auth.users on delete cascade,
  day date not null,
  score int not null default 0 check (score between 0 and 100000),
  masks smallint not null default 0 check (masks between 0 and 3),
  shots jsonb not null default '[]',
  reached_at timestamptz not null default now(),
  tries int not null default 0,
  tried_at timestamptz not null default now(),
  primary key (owner, day)
);
alter table public.event_config enable row level security;
alter table public.event_scores enable row level security;
revoke all on public.event_config, public.event_scores from public, anon, authenticated;

-- What one student may see: the switch, server time, and today's throne among their own Circle.
create function public.doomosaur_view(who uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with cfg as (select * from public.event_config where id = 'doomosaur'),
  today as (select (now() at time zone 'Asia/Manila')::date as day),
  court as (
    select who as id
    union select l.peer from public.campus_links l where l.owner = who and not l.blocked
      and not exists (select from public.campus_links b where b.owner = l.peer and b.peer = who and b.blocked)
  )
  select jsonb_build_object(
    'now', now(), 'day', (select day from today),
    'enabled', coalesce((select enabled from cfg), false),
    'starts', (select starts_at from cfg), 'ends', (select ends_at from cfg),
    'throne', coalesce((
      select jsonb_agg(jsonb_build_object('id', s.owner, 'name', coalesce(p.nickname, 'Student'), 'score', s.score, 'masks', s.masks, 'me', s.owner = who)
        order by s.score desc, s.reached_at, s.owner)
      from public.event_scores s join court c on c.id = s.owner join today t on t.day = s.day
      left join public.campus_private p on p.owner = s.owner
      where s.score > 0), '[]'::jsonb))
$$;

create function public.doomosaur() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  return public.doomosaur_view(auth.uid());
end $$;

-- Only the API server may call this, after replaying the shots itself. Safe to retry: the best score wins.
create function public.doomosaur_submit(who uuid, siege date, points int, won int, played jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  cfg public.event_config;
  row public.event_scores;
  manila timestamp := now() at time zone 'Asia/Manila';
begin
  select * into cfg from public.event_config where id = 'doomosaur';
  if cfg.id is null or not cfg.enabled or now() < cfg.starts_at or now() >= cfg.ends_at then
    return jsonb_build_object('error', 'closed');
  end if;
  -- A round begun just before midnight may land just after it.
  if siege <> manila::date and siege <> (manila - interval '10 minutes')::date then
    return jsonb_build_object('error', 'day');
  end if;
  insert into public.event_scores (owner, day) values (who, siege) on conflict do nothing;
  select * into row from public.event_scores where owner = who and day = siege for update;
  if row.tried_at > now() - interval '10 minutes' and row.tries >= 40 then
    return jsonb_build_object('error', 'slow');
  end if;
  update public.event_scores s set
    tries = case when row.tried_at > now() - interval '10 minutes' then row.tries + 1 else 1 end,
    tried_at = case when row.tried_at > now() - interval '10 minutes' then row.tried_at else now() end,
    score = greatest(row.score, points),
    masks = greatest(row.masks, won),
    shots = case when points > row.score then played else row.shots end,
    reached_at = case when points > row.score then now() else row.reached_at end
  where s.owner = who and s.day = siege;
  return public.doomosaur_view(who);
end $$;

revoke all on function public.doomosaur_view(uuid) from public, anon, authenticated;
revoke all on function public.doomosaur_submit(uuid, date, int, int, jsonb) from public, anon, authenticated;
revoke all on function public.doomosaur() from public, anon;
grant execute on function public.doomosaur() to authenticated;
grant execute on function public.doomosaur_submit(uuid, date, int, int, jsonb) to service_role;
commit;
