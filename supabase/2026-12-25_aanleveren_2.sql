-- Aanleveren: spa, eigen soort, vrij interval (2w, 3m, 1y), losse datums en agenda's met verschillende steden
alter table public.submissions drop constraint submissions_kind_check, add constraint submissions_kind_check check (kind in ('party','club','spa','cruise','other'));
alter table public.submissions drop constraint submissions_repeats_check, add constraint submissions_repeats_check check (repeats ~ '^(once|dates|[1-9][0-9]?[wmy])$');
alter table public.submissions add column if not exists kind_other text, add column if not exists dates jsonb;
alter table public.agenda_feeds add column if not exists multi boolean not null default false;
create table if not exists public.geo_cache (q text primary key, hit jsonb, at timestamptz not null default now());
alter table public.geo_cache enable row level security;
revoke all on public.geo_cache from anon, authenticated;
