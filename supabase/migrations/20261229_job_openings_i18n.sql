-- DOULEIES CY — trilingual job openings (EN source + EL/FR versions).
-- Run once in the Supabase SQL editor (project lubnmuaxpfptefjgntxu).
-- The website works before this is run: candidates see the English text
-- (fallback), and staff saves retry without these columns if they are
-- missing. After running, template-filled Greek/French description,
-- requirements and perks are stored and shown to EL/FR candidates.
-- No policy changes: existing RLS on job_openings covers the new columns
-- (anon/authenticated SELECT published+non-expired; agency staff CRUD).

alter table public.job_openings
  add column if not exists description_el text,
  add column if not exists description_fr text,
  add column if not exists requirements_el text,
  add column if not exists requirements_fr text,
  add column if not exists perks_el text,
  add column if not exists perks_fr text;
