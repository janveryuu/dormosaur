-- Gift cards: an admin creates a link, one account claims it, Pro turns on for that account.
-- Only the server (service_role) can read or write this table. Claiming goes through
-- gift_claim(), which locks the row, so two people tapping together can never both get it.
begin;

alter table public.pro_entitlements drop constraint if exists pro_entitlements_source_check;
alter table public.pro_entitlements add constraint pro_entitlements_source_check
  check (source in ('trial', 'payment', 'manual', 'gift'));

create table public.gift_cards (
  id uuid primary key default gen_random_uuid(),
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{22}$'),
  request_key text not null unique,            -- one row per create tap, so a retry cannot duplicate gifts
  occasion text not null check (occasion in ('christmas', 'newyear', 'valentines', 'birthday', 'graduation', 'justbecause')),
  plan text not null check (plan in ('monthly', 'semester', 'lifetime')),
  recipient_name text not null check (char_length(btrim(recipient_name)) between 1 and 40),
  sender_name text not null check (char_length(btrim(sender_name)) between 1 and 40),
  message text not null default '' check (char_length(message) <= 400),
  recipient_email text check (recipient_email = lower(btrim(recipient_email)) and char_length(recipient_email) <= 254),
  email_locked boolean not null default false,  -- only recipient_email may claim
  expires_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  opened_at timestamptz,
  claimed_at timestamptz,
  claimed_by uuid references auth.users(id) on delete set null,  -- claimed_at stays, so a deleted account never frees the gift
  entitlement_id uuid references public.pro_entitlements(id) on delete set null,
  cancelled_at timestamptz,
  emailed_at timestamptz,
  reminded_at timestamptz,
  check (not email_locked or recipient_email is not null),
  check (claimed_at is null or cancelled_at is null)
);
create index gift_cards_created_idx on public.gift_cards (created_at desc);
create index gift_cards_claimed_by_idx on public.gift_cards (claimed_by) where claimed_by is not null;
create index gift_cards_created_by_idx on public.gift_cards (created_by);
create index gift_cards_entitlement_idx on public.gift_cards (entitlement_id) where entitlement_id is not null;
create index gift_cards_reminder_idx on public.gift_cards (expires_at)
  where claimed_at is null and cancelled_at is null and emailed_at is not null and reminded_at is null;

alter table public.gift_cards enable row level security;
revoke all on public.gift_cards from public, anon, authenticated;
grant select, insert, update on public.gift_cards to service_role;

-- result: claimed | yours (this account already claimed it) | taken | expired | cancelled
--         | wrong_email | has_lifetime | not_found
create function public.gift_claim(p_token text, p_user uuid, p_email text)
returns table(result text, plan text, starts_at timestamptz, ends_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare
  g public.gift_cards;
  e public.pro_entitlements;
  v_result text;
  v_id uuid;
begin
  select * into g from public.gift_cards c where c.token = p_token for update;
  if g.id is null then
    v_result := 'not_found';
  elsif g.claimed_at is not null then
    v_result := case when g.claimed_by = p_user then 'yours' else 'taken' end;
    if v_result = 'yours' then
      select * into e from public.pro_entitlements p where p.id = g.entitlement_id;
    end if;
  elsif g.cancelled_at is not null then
    v_result := 'cancelled';
  elsif g.expires_at is not null and g.expires_at <= now() then
    v_result := 'expired';
  elsif g.email_locked and g.recipient_email is distinct from lower(btrim(p_email)) then
    v_result := 'wrong_email';
  else
    -- Same lock pro_grant_plan takes, so the lifetime check and the grant see one consistent state.
    perform pg_advisory_xact_lock(hashtext('pro:' || p_user::text));
    if exists (select from public.pro_entitlements p where p.user_id = p_user and p.revoked_at is null and p.ends_at is null) then
      v_result := 'has_lifetime';
    else
      v_id := public.pro_grant_plan(p_user, g.plan, 'gift', null, g.created_by);
      select * into e from public.pro_entitlements p where p.id = v_id;
      update public.gift_cards c set claimed_at = now(), claimed_by = p_user, entitlement_id = e.id,
        opened_at = coalesce(c.opened_at, now()) where c.id = g.id;
      v_result := 'claimed';
    end if;
  end if;
  return query select v_result, g.plan, e.starts_at, e.ends_at;
end;
$$;

revoke all on function public.gift_claim(text, uuid, text) from public, anon, authenticated;
grant execute on function public.gift_claim(text, uuid, text) to service_role;

commit;
