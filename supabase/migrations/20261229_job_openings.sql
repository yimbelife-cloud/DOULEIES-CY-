-- DOULEIES CY — Current openings (candidates only).
-- Run this once in the Supabase SQL editor (project lubnmuaxpfptefjgntxu).
-- Until it is run, the website shows the openings empty state and the staff
-- console Openings tab explains this step. No fake jobs are shown.
--
-- Visibility model:
--   * Candidates (anon) can SELECT only published, non-expired openings.
--   * Company identity is anonymized in the UI unless staff set
--     display_employer; source_request_id is never shown to candidates.
--   * Agency staff (profiles.role = 'agency', same pattern as
--     candidate_messages) have full CRUD.
--   * Company owners have no access path to this table from the website:
--     it is never linked from Companies/company profile/company login.

create table if not exists public.job_openings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  sector text,
  district text,
  openings_count integer not null default 1 check (openings_count > 0),
  employment_type text,
  salary_text text,
  start_month text check (start_month is null or start_month ~ '^\d{4}-\d{2}$'),
  description text,
  requirements text,
  perks text,
  languages text,
  display_employer text,
  status text not null default 'draft' check (status in ('draft', 'published', 'closed')),
  expires_at timestamptz,
  source_request_id uuid references public.requests(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists job_openings_status_expires_idx
  on public.job_openings (status, expires_at);
create index if not exists job_openings_source_request_idx
  on public.job_openings (source_request_id);

create or replace function public.job_openings_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists job_openings_updated_at on public.job_openings;
create trigger job_openings_updated_at
  before update on public.job_openings
  for each row execute function public.job_openings_set_updated_at();

alter table public.job_openings enable row level security;

grant select on public.job_openings to anon, authenticated;
grant insert, update, delete on public.job_openings to authenticated;

-- Candidates / public: published and not expired only.
drop policy if exists "public reads published openings" on public.job_openings;
create policy "public reads published openings"
  on public.job_openings for select
  to anon, authenticated
  using (status = 'published' and (expires_at is null or expires_at > now()));

-- Agency staff (profiles.role = 'agency') manage all openings.
drop policy if exists "agency manages job openings" on public.job_openings;
create policy "agency manages job openings"
  on public.job_openings for all
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'agency'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'agency'));
