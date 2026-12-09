begin;
create table if not exists public.resti_members (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null check (role in ('admin','editor'))
);
create table if not exists public.resti_snapshot (
 id integer primary key check(id=1),
 revision integer not null check(revision>0),
 exported_at timestamptz not null,
 payload jsonb not null,
 updated_at timestamptz not null default now(),
 updated_by uuid references auth.users(id)
);
alter table public.resti_members enable row level security;
alter table public.resti_snapshot enable row level security;
revoke all on public.resti_members, public.resti_snapshot from public,anon,authenticated;
grant select on public.resti_members,public.resti_snapshot to authenticated;
drop policy if exists resti_self on public.resti_members;
create policy resti_self on public.resti_members for select to authenticated using (user_id=(select auth.uid()));
drop policy if exists resti_read on public.resti_snapshot;
create policy resti_read on public.resti_snapshot for select to authenticated using (exists(select 1 from public.resti_members m where m.user_id=(select auth.uid())));
create or replace function public.resti_publish_snapshot(p_payload jsonb,p_expected_revision integer)
returns integer language plpgsql security definer set search_path='' as $$
declare stamp timestamptz; old_revision integer; new_revision integer; old_stamp timestamptz;
begin
 if not exists(select 1 from public.resti_members where user_id=auth.uid() and role='admin') then raise exception 'Forbidden' using errcode='42501'; end if;
 if p_payload is null or jsonb_typeof(p_payload) is distinct from 'object' or pg_column_size(p_payload)>20000000
 or p_payload->>'schema' is distinct from '1' or p_payload->>'mode' is distinct from 'production'
 or jsonb_typeof(p_payload->'roster') is distinct from 'array' or jsonb_typeof(p_payload->'assignments') is distinct from 'array'
 then raise exception 'Invalid snapshot'; end if;
 if jsonb_array_length(p_payload->'roster') not between 1 and 5000 or jsonb_array_length(p_payload->'assignments') not between 1 and 200000 then raise exception 'Invalid size'; end if;
 if exists(select 1 from jsonb_object_keys(p_payload) k where k not in ('schema','mode','exportedAt','roster','assignments')) then raise exception 'Unexpected root field'; end if;
 if exists(select 1 from jsonb_array_elements(p_payload->'roster') r where jsonb_typeof(r) is distinct from 'object' or not (r ?& array['name','affiliation','expertise','usernames','verified'])) or exists(select 1 from jsonb_array_elements(p_payload->'roster') r cross join lateral jsonb_object_keys(r) k where k not in ('name','affiliation','country','expertise','usernames','verified','mappingStatus')) then raise exception 'Invalid roster fields'; end if;
 if exists(select 1 from jsonb_array_elements(p_payload->'assignments') a where jsonb_typeof(a) is distinct from 'object' or not (a ?& array['submission','round','stage','username','assigned','status'])) or exists(select 1 from jsonb_array_elements(p_payload->'assignments') a cross join lateral jsonb_object_keys(a) k where k not in ('submission','round','stage','username','assigned','notified','confirmed','completed','responseDue','reviewDue','declined','cancelled','key','status')) then raise exception 'Invalid assignment fields'; end if;
 stamp=(p_payload->>'exportedAt')::timestamptz;
 if stamp is null or stamp>now()+interval '5 minutes' or stamp<now()-interval '7 days' then raise exception 'Invalid export timestamp'; end if;
 perform pg_advisory_xact_lock(87652026);
 -- Re-check administrator after acquiring the writer lock.
 if not exists(select 1 from public.resti_members where user_id=auth.uid() and role='admin') then raise exception 'Forbidden' using errcode='42501'; end if;
 select revision,exported_at into old_revision,old_stamp from public.resti_snapshot where id=1;
 if coalesce(old_revision,0) is distinct from p_expected_revision then raise exception 'Revision conflict'; end if;
 if old_stamp is not null and stamp<old_stamp then raise exception 'Older snapshot'; end if;
 new_revision=coalesce(old_revision,0)+1;
 insert into public.resti_snapshot(id,revision,exported_at,payload,updated_by) values(1,new_revision,stamp,p_payload,auth.uid())
 on conflict(id) do update set revision=excluded.revision,exported_at=excluded.exported_at,payload=excluded.payload,updated_by=excluded.updated_by,updated_at=now();
 return new_revision;
end $$;
revoke all on function public.resti_publish_snapshot(jsonb,integer) from public,anon,authenticated;
grant execute on function public.resti_publish_snapshot(jsonb,integer) to authenticated;
commit;
