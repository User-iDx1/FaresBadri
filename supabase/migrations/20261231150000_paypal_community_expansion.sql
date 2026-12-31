-- PayPal checkout ledger and expanded member community.
create table if not exists public.payment_transactions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 course_id uuid not null references public.courses(id) on delete restrict,
 provider text not null default 'paypal' check(provider='paypal'),
 paypal_order_id text unique,
 status text not null default 'pending' check(status in ('pending','created','approved','paid','failed','refunded','cancelled')),
 jod_amount_minor integer not null check(jod_amount_minor>0),
 usd_amount_cents integer not null check(usd_amount_cents>0),
 fx_jod_per_usd numeric(12,6) not null,
 paypal_capture_id text,
 payer_email text,
 raw_capture jsonb,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 paid_at timestamptz
);
create index if not exists payment_transactions_user_created_idx on public.payment_transactions(user_id,created_at desc);
create index if not exists payment_transactions_course_idx on public.payment_transactions(course_id,status);
alter table public.payment_transactions enable row level security;
drop policy if exists payment_transactions_owner_read on public.payment_transactions;
create policy payment_transactions_owner_read on public.payment_transactions for select to authenticated using(user_id=auth.uid() or public.is_site_admin());
revoke all on public.payment_transactions from anon,authenticated;
grant select on public.payment_transactions to authenticated;

create table if not exists public.community_blocks (
 blocker_id uuid not null references auth.users(id) on delete cascade,
 blocked_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(blocker_id,blocked_id),check(blocker_id<>blocked_id)
);
create table if not exists public.community_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default 'Member' check(char_length(display_name) between 1 and 60),
 avatar_url text,bio text not null default '' check(char_length(bio)<=500),
 updated_at timestamptz not null default now()
);
create table if not exists public.community_post_reactions (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.community_posts(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 reaction text not null check(reaction in ('like','love','insightful','helpful')),
 created_at timestamptz not null default now(),unique(post_id,user_id,reaction)
);
create table if not exists public.community_reports (
 id uuid primary key default gen_random_uuid(),
 reporter_id uuid not null references auth.users(id) on delete cascade,
 post_id uuid references public.community_posts(id) on delete cascade,
 comment_id uuid references public.community_comments(id) on delete cascade,
 reason text not null check(char_length(reason) between 3 and 500),
 status text not null default 'open' check(status in ('open','reviewing','resolved','dismissed')),
 created_at timestamptz not null default now(),resolved_at timestamptz,
 resolved_by uuid references auth.users(id),
 check((post_id is not null)::int+(comment_id is not null)::int=1)
);
create table if not exists public.community_direct_messages (
 id uuid primary key default gen_random_uuid(),
 sender_id uuid not null references auth.users(id) on delete cascade,
 recipient_id uuid not null references auth.users(id) on delete cascade,
 body text not null check(char_length(body) between 1 and 3000),
 read_at timestamptz,created_at timestamptz not null default now(),
 deleted_at timestamptz,check(sender_id<>recipient_id)
);
create table if not exists public.community_notifications (
 id uuid primary key default gen_random_uuid(),
 recipient_id uuid not null references auth.users(id) on delete cascade,
 actor_id uuid references auth.users(id) on delete set null,
 kind text not null check(kind in ('comment','reaction','message','mention','system')),
 entity_id uuid,body text not null check(char_length(body)<=500),
 read_at timestamptz,created_at timestamptz not null default now()
);
create index if not exists community_dm_inbox_idx on public.community_direct_messages(recipient_id,created_at desc);
create index if not exists community_dm_sent_idx on public.community_direct_messages(sender_id,created_at desc);
create index if not exists community_notifications_inbox_idx on public.community_notifications(recipient_id,created_at desc);
create index if not exists community_reports_status_idx on public.community_reports(status,created_at desc);
alter table public.community_profiles enable row level security;
alter table public.community_post_reactions enable row level security;
alter table public.community_reports enable row level security;
alter table public.community_direct_messages enable row level security;
alter table public.community_notifications enable row level security;
alter table public.community_blocks enable row level security;
drop policy if exists community_blocks_read_self on public.community_blocks;
create policy community_blocks_read_self on public.community_blocks for select to authenticated using(blocker_id=auth.uid() or blocked_id=auth.uid());
drop policy if exists community_blocks_insert_self on public.community_blocks;
create policy community_blocks_insert_self on public.community_blocks for insert to authenticated with check(blocker_id=auth.uid());
drop policy if exists community_blocks_delete_self on public.community_blocks;
create policy community_blocks_delete_self on public.community_blocks for delete to authenticated using(blocker_id=auth.uid());
drop policy if exists community_profiles_read on public.community_profiles;
create policy community_profiles_read on public.community_profiles for select to authenticated using(true);
drop policy if exists community_profiles_insert_self on public.community_profiles;
create policy community_profiles_insert_self on public.community_profiles for insert to authenticated with check(user_id=auth.uid());
drop policy if exists community_profiles_update_self on public.community_profiles;
create policy community_profiles_update_self on public.community_profiles for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
drop policy if exists community_reactions_read on public.community_post_reactions;
create policy community_reactions_read on public.community_post_reactions for select to authenticated using(true);
drop policy if exists community_reactions_insert_self on public.community_post_reactions;
create policy community_reactions_insert_self on public.community_post_reactions for insert to authenticated with check(user_id=auth.uid() and exists(select 1 from public.community_posts p where p.id=post_id and p.deleted_at is null));
drop policy if exists community_reactions_delete_self on public.community_post_reactions;
create policy community_reactions_delete_self on public.community_post_reactions for delete to authenticated using(user_id=auth.uid());
drop policy if exists community_reports_insert_self on public.community_reports;
create policy community_reports_insert_self on public.community_reports for insert to authenticated with check(reporter_id=auth.uid());
drop policy if exists community_reports_read_own_or_admin on public.community_reports;
create policy community_reports_read_own_or_admin on public.community_reports for select to authenticated using(reporter_id=auth.uid() or public.is_site_admin());
drop policy if exists community_reports_update_admin on public.community_reports;
create policy community_reports_update_admin on public.community_reports for update to authenticated using(public.is_site_admin()) with check(public.is_site_admin());
drop policy if exists community_dm_read_participants on public.community_direct_messages;
create policy community_dm_read_participants on public.community_direct_messages for select to authenticated using(sender_id=auth.uid() or recipient_id=auth.uid());
drop policy if exists community_dm_insert_sender on public.community_direct_messages;
create policy community_dm_insert_sender on public.community_direct_messages for insert to authenticated with check(sender_id=auth.uid() and recipient_id<>auth.uid() and not exists(select 1 from public.community_blocks b where (b.blocker_id=recipient_id and b.blocked_id=auth.uid()) or (b.blocker_id=auth.uid() and b.blocked_id=recipient_id)));
drop policy if exists community_dm_update_recipient on public.community_direct_messages;
create policy community_dm_update_recipient on public.community_direct_messages for update to authenticated using(recipient_id=auth.uid()) with check(recipient_id=auth.uid());
drop policy if exists community_notifications_read_self on public.community_notifications;
create policy community_notifications_read_self on public.community_notifications for select to authenticated using(recipient_id=auth.uid());
drop policy if exists community_notifications_update_self on public.community_notifications;
create policy community_notifications_update_self on public.community_notifications for update to authenticated using(recipient_id=auth.uid()) with check(recipient_id=auth.uid());
grant select,insert,update,delete on public.community_blocks to authenticated;
grant select,insert,update on public.community_profiles to authenticated;
grant select,insert,delete on public.community_post_reactions to authenticated;
grant select,insert,update on public.community_reports to authenticated;
grant select,insert on public.community_direct_messages to authenticated;
revoke update on public.community_direct_messages from authenticated;
grant update(read_at) on public.community_direct_messages to authenticated;
grant select on public.community_notifications to authenticated;
revoke update on public.community_notifications from authenticated;
grant update(read_at) on public.community_notifications to authenticated;
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='community_post_reactions') then alter publication supabase_realtime add table public.community_post_reactions; end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='community_notifications') then alter publication supabase_realtime add table public.community_notifications; end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='community_direct_messages') then alter publication supabase_realtime add table public.community_direct_messages; end if;
end $$;
