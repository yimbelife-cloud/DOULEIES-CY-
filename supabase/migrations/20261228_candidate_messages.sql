-- OPTIONAL future upgrade: proper candidate message history table.
-- Today the timeline lives as JSON entries in candidate_admin.message_to_candidate
-- (and request_admin.reply_to_company), so nothing breaks without this migration.
-- Run in the Supabase SQL editor when ready, then point the console/profile
-- function at this table. Agency role name follows profiles.role = 'agency'.

create table if not exists public.candidate_messages (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates(id) on delete cascade,
  stage text not null,
  language text not null default 'en',
  body text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists candidate_messages_candidate_idx
  on public.candidate_messages (candidate_id, created_at desc);

alter table public.candidate_messages enable row level security;

-- Agency staff (profiles.role = 'agency') can read/write all messages.
create policy "agency manages candidate messages"
  on public.candidate_messages for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'agency'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'agency'));

-- No anonymous or candidate direct access: candidates read their inbox only
-- through the candidate-profile Edge Function (reference + email verified
-- server-side with the service role), so no further policy is needed.
