-- No direct table access. Availability is a short-lived opt-in snapshot.
create table public.campus_private (
 owner uuid primary key references auth.users on delete cascade,
 revision int not null default 0, state jsonb not null default '{}',
 token text unique check(token ~ '^[A-HJ-NP-Z2-9]{6}$'), expires timestamptz, tries int not null default 0, tried timestamptz, slots bigint[] not null default '{}',
 fresh timestamptz, decor int[], nickname text not null default 'Student'
);
create table public.campus_links (
 owner uuid references auth.users on delete cascade, peer uuid references auth.users on delete cascade,
 blocked boolean not null default false, primary key(owner,peer), check(owner<>peer)
);
create table public.campus_plans (
 sender uuid references auth.users on delete cascade, recipient uuid references auth.users on delete cascade,
 slot bigint not null, activity text not null check(activity in ('Lunch','Study','Hang out')),
 accepted boolean default null, primary key(sender,recipient,slot)
);
alter table public.campus_private enable row level security;
alter table public.campus_links enable row level security;
alter table public.campus_plans enable row level security;
revoke all on public.campus_private,public.campus_links,public.campus_plans from public,anon,authenticated;

create function public.campus(op text, args jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid(); other_id uuid:=(args->>'peer')::uuid; item public.campus_private; fresh_code text; entered text:=upper(trim(coalesce(args->>'code','')));
 epoch_ms bigint:=floor(extract(epoch from now())*1000);
 moment bigint:=(args->>'slot')::bigint;
begin
 if me is null then raise exception 'Sign in required'; end if;
 insert into public.campus_private(owner) values(me) on conflict do nothing;
 select * into item from public.campus_private where owner=me;
 if op='load' then return jsonb_build_object('revision',item.revision,'state',item.state);
 elsif op='save' then
   if jsonb_typeof(args->'state') is distinct from 'object' or pg_column_size(args)>500000 then raise exception 'Invalid data'; end if;
   update public.campus_private set state=args->'state',revision=revision+1,
    slots=case when state->'changes' is distinct from args->'state'->'changes' then '{}'::bigint[] else slots end
    where owner=me and revision=(args->>'revision')::int returning * into item;
   if not found then raise exception 'Version conflict'; end if;
   return to_jsonb(item.revision);
 elsif op='code' then
   loop
     select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789',1+(get_byte(b,i)%31),1),'') into fresh_code
      from (select extensions.gen_random_bytes(6) b) r, generate_series(0,5) i;
     exit when not exists(select from public.campus_private where token=fresh_code);
   end loop;
   update public.campus_private set token=fresh_code,expires=now()+interval '15 minutes',
    nickname=left(coalesce(nullif(trim(args->>'name'),''),'Student'),32) where owner=me returning * into item;
   return to_jsonb(item.token);
 elsif op='revoke' then update public.campus_private set token=null where owner=me;
 elsif op='connect' then
   if item.tried>now()-interval '15 minutes' and item.tries>=8 then return jsonb_build_object('error','Too many attempts. Try again in 15 minutes.'); end if;
   update public.campus_private set token=null where token=entered and expires>now() and owner<>me returning owner into other_id;
   if not found or exists(select from public.campus_links where owner in(me,other_id) and peer in(me,other_id) and blocked) then
     update public.campus_private set tries=case when tried>now()-interval '15 minutes' then tries+1 else 1 end,tried=now() where owner=me;
     return jsonb_build_object('error','That code didn''t work. Codes expire after 15 minutes.');
   end if;
   update public.campus_private set tries=0 where owner=me;
   update public.campus_private set nickname=left(coalesce(nullif(trim(args->>'name'),''),'Student'),32) where owner=me;
   insert into public.campus_links values(me,other_id,false),(other_id,me,false) on conflict do nothing;
 elsif op in ('remove','block') then
   delete from public.campus_links where ((owner=me and peer=other_id) or (owner=other_id and peer=me)) and not blocked;
   delete from public.campus_plans where (sender=me and recipient=other_id) or (sender=other_id and recipient=me);
   if op='block' then insert into public.campus_links values(me,other_id,true) on conflict do nothing; end if;
 elsif op='publish' then
   update public.campus_private set fresh=now(),slots=array(select distinct x::bigint from jsonb_array_elements_text(args->'slots') x where x::bigint between epoch_ms and epoch_ms+86400000 and x::bigint%1800000=0 limit 48) where owner=me;
 elsif op='decor' then
   update public.campus_private set decor=case when args->>'show'='yes' then array(select x::int from jsonb_array_elements_text(state->'room') x where x in ('0','1','2') limit 3) end where owner=me;
 elsif op in ('invite','accept','decline') then
   if not exists(select from public.campus_links where owner=me and peer=other_id and not blocked) then raise exception 'Unavailable'; end if;
   if op<>'decline' then
     perform 1 from public.campus_private where owner in(me,other_id) order by owner for update;
     if moment<epoch_ms or (select count(*) from public.campus_private where owner in(me,other_id) and moment=any(slots) and fresh>now()-interval '2 hours')<>2
      or exists(select from public.campus_plans where slot=moment and accepted and (sender in(me,other_id) or recipient in(me,other_id))) then raise exception 'Slot unavailable'; end if;
   end if;
   if op='invite' then insert into public.campus_plans values(me,other_id,moment,args->>'activity',null) on conflict do nothing;
   else update public.campus_plans set accepted=(op='accept') where sender=other_id and recipient=me and slot=moment and accepted is null; end if;
 end if;
 return jsonb_build_object('shared',item.fresh>now()-interval '2 hours' and cardinality(item.slots)>0,
 'friends',coalesce((select jsonb_agg(jsonb_build_object('id',p.owner,'name',p.nickname,'room',p.decor,'slots',case when p.fresh>now()-interval '2 hours' then p.slots end))
 from public.campus_links l join public.campus_private p on p.owner=l.peer where l.owner=me and not l.blocked),'[]'),
 'plans',coalesce((select jsonb_agg(to_jsonb(t)) from public.campus_plans t where me in(t.sender,t.recipient) and t.slot+1800000>epoch_ms),'[]'));
end; $$;
revoke all on function public.campus(text,jsonb) from public,anon;
grant execute on function public.campus(text,jsonb) to authenticated;
