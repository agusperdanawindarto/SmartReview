-- RESTI only. Run on a new Supabase project after reviewing access policy.
-- No production data or secrets in this migration. Not yet executed.
begin;
create table public.editor_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('manager','editor','viewer')),
  created_at timestamptz not null default now()
);
alter table public.editor_members enable row level security;
revoke all on public.editor_members from anon, authenticated;
grant select on public.editor_members to authenticated;
create policy own_membership on public.editor_members for select to authenticated using (user_id=auth.uid());
create function public.resti_member(roles text[]) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.editor_members where user_id=auth.uid() and role=any(roles));
$$;
revoke all on function public.resti_member(text[]) from public;
grant execute on function public.resti_member(text[]) to authenticated;
create table public.reviewers (
  id bigint generated always as identity primary key,
  name text not null, affiliation text not null default '', country text not null default '',
  expertise text not null default '',
  mapping_status text not null default 'unverified',
  capacity integer not null default 3 check(capacity between 1 and 20),
  available boolean not null default true
);
create table public.reviewer_accounts (
  username text primary key, reviewer_id bigint references public.reviewers(id),
  verified boolean not null default false,
  check(not verified or reviewer_id is not null)
);
create table public.sync_runs (
  id bigint generated always as identity primary key,
  exported_at timestamptz not null unique,
  imported_at timestamptz not null default now(),
  imported_by uuid references auth.users(id),
  row_count integer not null check(row_count>0),
  source_hash text not null unique
);
create table public.review_assignments (
  submission_id text not null, review_round text not null, stage text not null,
  username text not null references public.reviewer_accounts(username),
  assigned date not null, notified date, confirmed date, completed date,
  response_due date, review_due date, declined boolean not null, cancelled boolean not null,
  sync_id bigint not null references public.sync_runs(id),
  primary key(submission_id,review_round,stage,username)
);
create table public.local_assignments (
  submission_id text not null, review_round text not null, stage text not null default 'Review',
  username text not null references public.reviewer_accounts(username),
  recorded_by uuid not null references auth.users(id),
  recorded_at timestamptz not null default now(), reconciled_at timestamptz,
  primary key(submission_id,review_round,stage,username)
);
create table public.editor_audit (
  id bigint generated always as identity primary key,
  actor uuid references auth.users(id),
  event text not null, created_at timestamptz not null default now()
);
-- Restrict all client writes until reviewed transactional RPCs are installed.
-- Manager membership is bootstrapped through trusted SQL administration, never public signup.
do $$
declare t text;
begin
 foreach t in array array['reviewers','reviewer_accounts','sync_runs','review_assignments','local_assignments','editor_audit'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon, authenticated',t);
  execute format('grant select on public.%I to authenticated',t);
  execute format('create policy editorial_read on public.%I for select to authenticated using (public.resti_member(array[''manager'',''editor'',''viewer'']))',t);
 end loop;
end $$;
-- Audit records are management-only.
drop policy editorial_read on public.editor_audit;
create policy manager_audit on public.editor_audit for select to authenticated using(public.resti_member(array['manager']));
create index review_assignments_username_idx on public.review_assignments(username);
commit;
