-- Pro entitlements are append-only history: a trial or paid plan is never deleted or
-- shortened by app code. The only way to end Pro early is pro_revoke(), which records
-- who did it and why. Rows still go away when the auth user is deleted (FK cascade).

begin;

alter table public.pro_entitlements add column if not exists revoked_by uuid;
alter table public.pro_entitlements add column if not exists revoke_reason text;

create or replace function public.pro_entitlements_guard()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    -- Allowed only as part of an account deletion (ON DELETE CASCADE runs nested).
    if pg_trigger_depth() > 1 then
      return old;
    end if;
    raise exception 'Pro entitlements cannot be deleted. Use pro_revoke() instead.' using errcode = '42501';
  end if;

  if new.user_id is distinct from old.user_id
     or new.plan is distinct from old.plan
     or new.source is distinct from old.source
     or new.payment_id is distinct from old.payment_id
     or new.starts_at is distinct from old.starts_at
     or new.ends_at is distinct from old.ends_at
     or new.created_at is distinct from old.created_at then
    raise exception 'Pro entitlement periods are immutable.' using errcode = '42501';
  end if;

  if old.revoked_at is not null and new.revoked_at is distinct from old.revoked_at then
    raise exception 'A revoked entitlement cannot be changed.' using errcode = '42501';
  end if;

  if old.revoked_at is null and new.revoked_at is not null
     and (coalesce(btrim(new.revoke_reason), '') = '' or new.revoked_by is null) then
    raise exception 'Revoking Pro needs an admin and a reason.' using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists pro_entitlements_guard on public.pro_entitlements;
create trigger pro_entitlements_guard
  before update or delete on public.pro_entitlements
  for each row execute function public.pro_entitlements_guard();

-- Ends every live or queued Pro period for a student. Returns how many were ended.
create or replace function public.pro_revoke(
  p_user uuid,
  p_admin uuid,
  p_reason text
) returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if p_admin is null or coalesce(btrim(p_reason), '') = '' then
    raise exception 'Revoking Pro needs an admin and a reason.' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext('pro:' || p_user::text));

  update public.pro_entitlements
  set revoked_at = now(), revoked_by = p_admin, revoke_reason = left(btrim(p_reason), 500)
  where user_id = p_user
    and revoked_at is null
    and (ends_at is null or ends_at > now());

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.pro_entitlements_guard() from public, anon, authenticated;
revoke all on function public.pro_revoke(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.pro_revoke(uuid, uuid, text) to service_role;

commit;
