-- Phase 2: authenticated transactional sync. Apply 001 first, on a test project.
begin;
alter table public.reviewers add column if not exists profile_key text;
alter table public.reviewers add column if not exists active boolean not null default true;
alter table public.reviewers add column if not exists candidate_usernames text[] not null default '{}';
create unique index if not exists reviewers_profile_key_uq on public.reviewers(profile_key);
alter table public.sync_runs drop constraint if exists sync_runs_source_hash_key;
alter table public.local_assignments add column if not exists removed_at timestamptz;

create function public.sr_import_roster(p_rows jsonb) returns integer
language plpgsql security definer set search_path='' as $$
declare n integer; v jsonb; k text;
begin
 if not public.resti_member(array['manager']) then raise exception 'Forbidden'; end if;
 perform pg_catalog.pg_advisory_xact_lock(17670601);
 if jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'Invalid roster'; end if;
 n:=jsonb_array_length(p_rows);
 if n<1 or n>5000 then raise exception 'Invalid roster size'; end if;
 if exists(select 1 from jsonb_array_elements(p_rows) as e(item) where coalesce(trim(item->>'name'),'')='' or jsonb_typeof(item->'usernames') is distinct from 'array' or length(item->>'name')>300 or length(coalesce(item->>'expertise',''))>4000) then raise exception 'Invalid profile'; end if;
 if exists(select lower(trim(item->>'name')) from jsonb_array_elements(p_rows) as e(item) group by 1 having count(*)>1) then raise exception 'Duplicate profile'; end if;
 if exists(select trim(item->'usernames'->>0) from jsonb_array_elements(p_rows) as e(item) where item->>'mappingStatus'='Exact' and jsonb_array_length(item->'usernames')=1 group by 1 having count(*)>1) then raise exception 'Duplicate account'; end if;
 update public.reviewers set active=false;
 update public.reviewer_accounts set verified=false,reviewer_id=null;
 for v in select value from jsonb_array_elements(p_rows) loop
  k:=lower(trim(v->>'name'));
  insert into public.reviewers(profile_key,name,affiliation,country,expertise,mapping_status,candidate_usernames,active)
  values(k,trim(v->>'name'),left(coalesce(v->>'affiliation',''),500),left(coalesce(v->>'country',''),100),coalesce(v->>'expertise',''),left(coalesce(v->>'mappingStatus','unverified'),100),array(select jsonb_array_elements_text(v->'usernames')),true)
  on conflict(profile_key) do update set name=excluded.name,affiliation=excluded.affiliation,country=excluded.country,expertise=excluded.expertise,mapping_status=excluded.mapping_status,candidate_usernames=excluded.candidate_usernames,active=true;
  if v->>'mappingStatus'='Exact' and jsonb_array_length(v->'usernames')=1 and coalesce(trim(v->'usernames'->>0),'')<>'' then
   insert into public.reviewer_accounts(username,reviewer_id,verified)
   select trim(v->'usernames'->>0),id,true from public.reviewers where profile_key=k
   on conflict(username) do update set reviewer_id=excluded.reviewer_id,verified=true;
  end if;
 end loop;
 insert into public.editor_audit(actor,event) values(auth.uid(),'roster_import');
 return n;
end $$;

create function public.sr_import_report(p_rows jsonb,p_exported_at timestamptz,p_hash text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare n integer; sid bigint; reconciled integer; old_time timestamptz;
begin
 if not public.resti_member(array['manager','editor']) then raise exception 'Forbidden'; end if;
 perform pg_catalog.pg_advisory_xact_lock(17670601);
 if p_exported_at is null or p_exported_at>now()+interval '5 minutes' or p_hash is null or p_hash !~ '^[a-f0-9]{64}$' then raise exception 'Invalid snapshot metadata'; end if;
 if jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'Invalid snapshot'; end if;
 n:=jsonb_array_length(p_rows);
 if n<1 or n>200000 then raise exception 'Invalid snapshot size'; end if;
 select max(exported_at) into old_time from public.sync_runs;
 if old_time is not null and p_exported_at<=old_time then
  if exists(select 1 from public.sync_runs where exported_at=p_exported_at and source_hash=p_hash) then return jsonb_build_object('rows',n,'reconciled',0,'duplicate',true); end if;
  raise exception 'Snapshot older than or equal to current';
 end if;
 -- Temporary stage: only approved fields, no manuscript title, email or comments.
 create temporary table pg_temp.sr_stage(
 submission_id text not null check(submission_id~'^[0-9]+$'),
 review_round text not null check(review_round~'^[1-9][0-9]*$'),
 stage text not null check(length(stage) between 1 and 100),
 username text not null check(length(username) between 1 and 255),
 assigned date not null,notified date,confirmed date,completed date,response_due date,review_due date,
 declined boolean not null,cancelled boolean not null,
 primary key(submission_id,review_round,stage,username)
 ) on commit drop;
 insert into pg_temp.sr_stage
 select trim(v->>'submission'),trim(v->>'round'),trim(v->>'stage'),trim(v->>'username'),
 (v->>'assigned')::date,nullif(v->>'notified','')::date,nullif(v->>'confirmed','')::date,nullif(v->>'completed','')::date,
 nullif(v->>'responseDue','')::date,nullif(v->>'reviewDue','')::date,(v->>'declined')::boolean,(v->>'cancelled')::boolean
 from jsonb_array_elements(p_rows) v;
 if exists(select 1 from pg_temp.sr_stage where greatest(assigned,notified,confirmed,completed)>(p_exported_at at time zone 'Asia/Jakarta')::date) then raise exception 'Future activity'; end if;
 if exists(select 1 from public.review_assignments a where not exists(select 1 from pg_temp.sr_stage s where (s.submission_id,s.review_round,s.stage,s.username)=(a.submission_id,a.review_round,a.stage,a.username))) then raise exception 'Incomplete snapshot: existing assignment missing'; end if;
 insert into public.reviewer_accounts(username) select distinct username from pg_temp.sr_stage on conflict(username) do nothing;
 insert into public.sync_runs(exported_at,imported_by,row_count,source_hash) values(p_exported_at,auth.uid(),n,p_hash) returning id into sid;
 insert into public.review_assignments(submission_id,review_round,stage,username,assigned,notified,confirmed,completed,response_due,review_due,declined,cancelled,sync_id)
 select submission_id,review_round,stage,username,assigned,notified,confirmed,completed,response_due,review_due,declined,cancelled,sid from pg_temp.sr_stage
 on conflict(submission_id,review_round,stage,username) do update set assigned=excluded.assigned,notified=excluded.notified,confirmed=excluded.confirmed,completed=excluded.completed,response_due=excluded.response_due,review_due=excluded.review_due,declined=excluded.declined,cancelled=excluded.cancelled,sync_id=excluded.sync_id;
 update public.local_assignments l set reconciled_at=now() where l.reconciled_at is null and l.removed_at is null and exists(select 1 from pg_temp.sr_stage s where (s.submission_id,s.review_round,s.stage,s.username)=(l.submission_id,l.review_round,l.stage,l.username));
 get diagnostics reconciled=row_count;
 insert into public.editor_audit(actor,event) values(auth.uid(),'report_import');
 return jsonb_build_object('rows',n,'reconciled',reconciled,'duplicate',false);
end $$;

create function public.sr_record_assignment(p_submission text,p_round text,p_username text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.resti_member(array['manager','editor']) then raise exception 'Forbidden'; end if;
 perform pg_catalog.pg_advisory_xact_lock(17670601);
 if p_submission is null or p_round is null or p_username is null or p_submission!~'^[0-9]+$' or p_round!~'^[1-9][0-9]*$' then raise exception 'Invalid assignment'; end if;
 if not exists(select 1 from public.reviewer_accounts a join public.reviewers r on r.id=a.reviewer_id where a.username=p_username and a.verified and r.active) then raise exception 'Unverified reviewer'; end if;
 if exists(select 1 from public.review_assignments where submission_id=p_submission and review_round=p_round and stage='Review' and username=p_username) then raise exception 'Already in OJS snapshot'; end if;
 insert into public.local_assignments(submission_id,review_round,stage,username,recorded_by) values(p_submission,p_round,'Review',p_username,auth.uid())
 on conflict(submission_id,review_round,stage,username) do update set recorded_by=excluded.recorded_by,recorded_at=now(),removed_at=null,reconciled_at=null where local_assignments.removed_at is not null;
 if not found then raise exception 'Already recorded'; end if;
 insert into public.editor_audit(actor,event) values(auth.uid(),'confirmed_ojs_assignment');
end $$;

create function public.sr_remove_assignment(p_submission text,p_round text,p_username text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.resti_member(array['manager','editor']) then raise exception 'Forbidden'; end if;
 perform pg_catalog.pg_advisory_xact_lock(17670601);
 update public.local_assignments set removed_at=now() where submission_id=p_submission and review_round=p_round and stage='Review' and username=p_username and removed_at is null and reconciled_at is null and (recorded_by=auth.uid() or public.resti_member(array['manager']));
 if not found then raise exception 'No removable assignment'; end if;
 insert into public.editor_audit(actor,event) values(auth.uid(),'local_record_removed');
end $$;

-- A consistent snapshot avoids separate paginated queries racing with imports.
create function public.sr_workspace() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare v_role text;
begin
 select role into v_role from public.editor_members where user_id=auth.uid();
 if v_role is null then raise exception 'Forbidden'; end if;
 return jsonb_build_object(
 'role',v_role,
 'exportedAt',(select max(exported_at) from public.sync_runs),
 'roster',coalesce((select jsonb_agg(jsonb_build_object('name',r.name,'affiliation',r.affiliation,'country',r.country,'expertise',r.expertise,'usernames',to_jsonb(r.candidate_usernames),'mappingStatus',r.mapping_status,'verified',exists(select 1 from public.reviewer_accounts a where a.reviewer_id=r.id and a.verified),'capacity',r.capacity,'available',r.available) order by r.name) from public.reviewers r where r.active),'[]'::jsonb),
 'assignments',coalesce((select jsonb_agg(jsonb_build_object('submission',submission_id,'round',review_round,'stage',stage,'username',username,'assigned',assigned,'notified',coalesce(notified::text,''),'confirmed',coalesce(confirmed::text,''),'completed',coalesce(completed::text,''),'responseDue',coalesce(response_due::text,''),'reviewDue',coalesce(review_due::text,''),'declined',declined,'cancelled',cancelled)) from public.review_assignments),'[]'::jsonb),
 'local',coalesce((select jsonb_agg(jsonb_build_object('submission',submission_id,'round',review_round,'stage',stage,'username',username)) from public.local_assignments where reconciled_at is null and removed_at is null),'[]'::jsonb));
end $$;
revoke all on function public.sr_import_roster(jsonb),public.sr_import_report(jsonb,timestamptz,text),public.sr_record_assignment(text,text,text),public.sr_remove_assignment(text,text,text),public.sr_workspace() from public,anon,authenticated;
grant execute on function public.sr_import_roster(jsonb),public.sr_import_report(jsonb,timestamptz,text),public.sr_record_assignment(text,text,text),public.sr_remove_assignment(text,text,text),public.sr_workspace() to authenticated;
commit;
