-- Short-lived bearer codes expose only a shared finish time.
create table public.study_invites (
 code uuid primary key default gen_random_uuid(),
 creator uuid not null references auth.users(id) on delete cascade,
 ends timestamptz not null default now() + interval '25 minutes'
);
alter table public.study_invites enable row level security;
revoke all on public.study_invites from anon, authenticated;
create index study_invite_owner on public.study_invites(creator,ends);
create function public.study_invite(token uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare item public.study_invites;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 if token is null then
   perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
   delete from public.study_invites where creator=auth.uid() and ends<=now();
   select * into item from public.study_invites where creator=auth.uid() and ends>now();
   if not found then
     insert into public.study_invites(creator) values(auth.uid()) returning * into item;
   end if;
 else
   select * into item from public.study_invites where code=token and ends>now();
   if not found then return null; end if;
 end if;
 return jsonb_build_object('code',item.code,'ends',item.ends);
end; $$;
revoke all on function public.study_invite(uuid) from public,anon;
grant execute on function public.study_invite(uuid) to authenticated;
