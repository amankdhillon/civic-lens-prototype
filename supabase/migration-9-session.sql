-- Civic Lens migration 9: the Round 2 role-play session (session.html).
-- Run once in the Supabase SQL Editor after migration-8. Safe to re-run.
-- Adds a fictional city (Bayview) with one scenario: the Maple Avenue protected bike lane.
-- Change the facilitator code on the last line before your session.

-- 1. Fictional places, bodies, meeting, and items. Ids start with bv- so they never mix with the San Diego sample.
insert into places (id, kind, name) values
  ('bv-d1', 'council_district', 'Bayview District 1 (Harborside)'),
  ('bv-d2', 'council_district', 'Bayview District 2 (Hillside)'),
  ('bv-d3', 'council_district', 'Bayview District 3 (Eastgate)'),
  ('bv-hillside', 'neighborhood', 'Hillside planning area')
on conflict (id) do nothing;

insert into bodies (id, name, level, about, kind, parent_id) values
  ('bv-council', 'Bayview City Council', 'city', 'Three elected council members, one per district. Makes the final decision.', 'governing', null),
  ('bv-planners', 'Hillside Community Planning Group', 'city', 'Elected neighborhood volunteers. Gives the City Council a recommendation; it cannot decide.', 'board', null)
on conflict (id) do nothing;

insert into body_places (body_id, place_id) values
  ('bv-council', 'bv-d1'), ('bv-council', 'bv-d2'), ('bv-council', 'bv-d3'),
  ('bv-planners', 'bv-hillside')
on conflict do nothing;

insert into meetings (id, body_id, starts_at, title) values
  ('bv-m-planners', 'bv-planners', '2026-12-08T18:00:00-08:00', 'Hillside Planning Group monthly meeting'),
  ('bv-m-council', 'bv-council', '2026-12-14T14:00:00-08:00', 'City Council regular meeting')
on conflict (id) do nothing;

insert into items (id, meeting_id, title, stage) values
  ('bv-it-planners', 'bv-m-planners', 'Recommendation on the Maple Avenue bike lane design', 'vote'),
  ('bv-it-council', 'bv-m-council', 'Maple Avenue redesign: protected bike lane', 'vote')
on conflict (id) do nothing;

-- 2. Role in the session, shown next to each post.
alter table profiles add column if not exists session_role text not null default '';
grant update (session_role) on profiles to authenticated;

-- 3. Facilitators. A person becomes one by entering the code in the app.
create table if not exists session_secrets (id int primary key default 1 check (id = 1), facilitator_code text not null);
create table if not exists session_facilitators (user_id uuid primary key references auth.users(id) on delete cascade);
alter table session_secrets enable row level security;
alter table session_facilitators enable row level security;
revoke all on session_secrets, session_facilitators from anon, authenticated;
drop policy if exists facil_read on session_facilitators;
create policy facil_read on session_facilitators for select to authenticated using (true);
grant select on session_facilitators to authenticated;

create or replace function session_is_facilitator() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from session_facilitators where user_id = auth.uid())
$$;

create or replace function session_claim_facilitator(p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  if exists (select 1 from session_secrets where facilitator_code = p_code) then
    insert into session_facilitators (user_id) values (auth.uid()) on conflict do nothing;
    return true;
  end if;
  return false;
end $$;

-- 4. Shared session state: which phase everyone is in, and the vote result.
create table if not exists session_state (
  id int primary key default 1 check (id = 1),
  phase text not null default 'discuss' check (phase in ('discuss', 'summary', 'decided')),
  outcome text not null default '',
  outcome_note text not null default '',
  updated_at timestamptz not null default now()
);
insert into session_state (id) values (1) on conflict do nothing;
alter table session_state enable row level security;
drop policy if exists state_read on session_state;
create policy state_read on session_state for select to authenticated using (true);
drop policy if exists state_write on session_state;
create policy state_write on session_state for update to authenticated using (session_is_facilitator()) with check (session_is_facilitator());
revoke all on session_state from anon, authenticated;
grant select, update on session_state to authenticated;

-- 5. One AI summary per item. The hidden teammate writes the draft; a facilitator checks it.
create table if not exists item_summaries (
  item_id text primary key,
  body text not null default '',
  checked boolean not null default false,
  checked_by text not null default '',
  updated_at timestamptz not null default now()
);
alter table item_summaries enable row level security;
drop policy if exists sum_read on item_summaries;
create policy sum_read on item_summaries for select to authenticated using (true);
drop policy if exists sum_insert on item_summaries;
create policy sum_insert on item_summaries for insert to authenticated with check (session_is_facilitator());
drop policy if exists sum_update on item_summaries;
create policy sum_update on item_summaries for update to authenticated using (session_is_facilitator()) with check (session_is_facilitator());
revoke all on item_summaries from anon, authenticated;
grant select, insert, update on item_summaries to authenticated;

-- 6. Error reports on a summary go to facilitators, not into the public discussion.
create table if not exists summary_reports (
  id uuid primary key default gen_random_uuid(),
  item_id text not null,
  author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 500),
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
alter table summary_reports enable row level security;
drop policy if exists rep_insert on summary_reports;
create policy rep_insert on summary_reports for insert to authenticated with check (author_id = auth.uid());
drop policy if exists rep_read on summary_reports;
create policy rep_read on summary_reports for select to authenticated using (session_is_facilitator() or author_id = auth.uid());
drop policy if exists rep_update on summary_reports;
create policy rep_update on summary_reports for update to authenticated using (session_is_facilitator());
revoke all on summary_reports from anon, authenticated;
grant select, insert, update (resolved) on summary_reports to authenticated;

-- 7. Posts with the author's district and role, for the session page only.
create or replace view session_thread_view as
select t.id, t.scope_id as item_id, t.title, t.kind, t.created_at, t.author_id is null as seeded,
       coalesce(nullif(p.nickname, ''), t.author_name) as author_name,
       coalesce(p.session_role, '') as author_role,
       coalesce((select pl.name from places pl where pl.id = any (p.place_ids) and pl.kind = 'council_district' and pl.id like 'bv-%' limit 1), '') as author_place
from discussion_threads t left join profiles p on p.id = t.author_id
where t.scope_kind = 'item' and t.scope_id like 'bv-%';

create or replace view session_post_view as
select d.id, d.thread_id, d.body, d.created_at,
       coalesce(nullif(p.nickname, ''), d.author_name) as author_name,
       coalesce(p.session_role, '') as author_role,
       coalesce((select pl.name from places pl where pl.id = any (p.place_ids) and pl.kind = 'council_district' and pl.id like 'bv-%' limit 1), '') as author_place
from discussion_posts d
join discussion_threads t on t.id = d.thread_id and t.scope_kind = 'item' and t.scope_id like 'bv-%'
left join profiles p on p.id = d.author_id;

revoke all on session_thread_view, session_post_view from anon;
grant select on session_thread_view, session_post_view to authenticated;

-- 8. Reset between runs: removes participants' posts, summaries, and reports. Seeded posts stay.
create or replace function session_reset() returns void
language plpgsql security definer set search_path = public as $$
begin
  if not session_is_facilitator() then raise exception 'Only a facilitator can reset the session.'; end if;
  delete from discussion_threads where scope_kind = 'item' and scope_id like 'bv-%' and author_id is not null;
  delete from discussion_posts d using discussion_threads t
    where d.thread_id = t.id and t.scope_kind = 'item' and t.scope_id like 'bv-%' and d.author_id is not null;
  delete from item_summaries where item_id like 'bv-%';
  delete from summary_reports where item_id like 'bv-%';
  update session_state set phase = 'discuss', outcome = '', outcome_note = '', updated_at = now() where id = 1;
end $$;
revoke execute on function session_reset() from anon;
revoke execute on function session_claim_facilitator(text) from anon;

-- 9. Two seeded posts so the page is not empty when people arrive.
insert into discussion_threads (id, scope_kind, scope_id, title, kind, author_name, created_at) values
  ('b0000000-0000-4000-8000-000000000001', 'item', 'bv-it-council', 'What the redesign changes', 'information', 'City staff liaison', '2026-11-20T09:00:00-08:00'),
  ('b0000000-0000-4000-8000-000000000002', 'item', 'bv-it-planners', 'Will deliveries still be able to stop?', 'question', 'Rosa M.', '2026-11-21T12:00:00-08:00')
on conflict (id) do nothing;
insert into discussion_posts (id, thread_id, author_name, body, created_at) values
  ('b1000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'City staff liaison',
   'The plan removes 62 of 140 parking spaces on Maple Avenue between 5th and 12th Streets and adds a two-way bike lane separated by concrete curbs. Four loading zones are kept. Cost: $2.4 million, mostly from a state grant.' || chr(10) || 'Source: https://example.org/bayview/maple-avenue-staff-report',
   '2026-11-20T09:00:00-08:00'),
  ('b1000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'Rosa M.',
   'I run the bakery at Maple and 8th. Our flour delivery comes at 6 a.m. Where will the truck park?',
   '2026-11-21T12:00:00-08:00')
on conflict (id) do nothing;

-- Facilitator code. Change it before the session and share it only with your team.
insert into session_secrets (id, facilitator_code) values (1, 'maple-facilitator')
on conflict (id) do update set facilitator_code = excluded.facilitator_code;
