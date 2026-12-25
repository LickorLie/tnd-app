-- Feesten aanleveren door organisatoren en aanraden door bezoekers.
-- Contactgegevens staan in eigen tabellen: alleen de beheerder kan ze lezen.
alter table public.events add column if not exists ends_on date; -- meerdaags, zoals een cruise

create table public.organisers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and char_length(email) <= 254),
  name text, phone text,
  trusted boolean not null default false, -- feesten gaan zonder goedkeuring door (alleen als ze ingelogd zijn)
  created_at timestamptz not null default now(), last_login timestamptz
);
create table public.organiser_tokens (
  hash text primary key, organiser_id uuid not null references public.organisers on delete cascade,
  kind text not null check (kind in ('login','session')), expires_at timestamptz not null, used_at timestamptz
);
create table public.agenda_feeds (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  url text not null, status text not null default 'pending' check (status in ('pending','approved','rejected')),
  venue text, city text, country text, region text, lat double precision, lng double precision, tz text not null,
  spice_level smallint check (spice_level between 1 and 3),
  contact_name text, contact_email text not null, contact_phone text, organiser_id uuid references public.organisers on delete set null,
  last_run timestamptz, last_count int, last_problem text
);
create table public.submissions (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  role text not null check (role in ('organiser','fan')), kind text not null check (kind in ('party','club','cruise')),
  title text, url text, local_start text, ends_on date, repeats text not null default 'once' check (repeats in ('once','weekly','monthly')),
  venue text, city text, country text, region text, lat double precision, lng double precision, tz text,
  description text, spice_level smallint check (spice_level between 1 and 3),
  contact_name text, contact_email text, contact_phone text, organiser_id uuid references public.organisers on delete set null,
  change_of uuid references public.events on delete cascade, reply text
);
-- Welk feest hoort bij wie; los van events, want die tabel is openbaar
create table public.event_owners (
  event_id uuid primary key references public.events on delete cascade,
  email text, feed_id uuid references public.agenda_feeds on delete set null
);
create table public.event_clicks (
  event_id uuid not null references public.events on delete cascade, day date not null default current_date, n int not null default 0,
  primary key (event_id, day)
);
create table public.intake_log (id bigint generated always as identity primary key, at timestamptz not null default now(), who text not null, action text not null);
create index on public.intake_log (who, at);
create index on public.submissions (status, created_at);
create index on public.submissions (contact_email);
create index on public.event_owners (email);
create index on public.event_owners (feed_id);
create index on public.organiser_tokens (organiser_id);

do $$ declare t text; begin
  foreach t in array array['organisers','organiser_tokens','agenda_feeds','submissions','event_owners','event_clicks','intake_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    if t not in ('organiser_tokens','intake_log') then
      execute format('grant select, insert, update, delete on public.%I to authenticated', t);
      execute format('create policy %I on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t || ' admin', t);
    end if;
  end loop;
end $$;

-- Telt een klik op een zichtbaar feest; anoniem, alleen een aantal per dag
create function public.count_click(p_event uuid) returns void language sql security definer set search_path = '' as $$
  insert into public.event_clicks (event_id, n) select id, 1 from public.events where id = p_event and active
  on conflict (event_id, day) do update set n = public.event_clicks.n + 1;
$$;
revoke all on function public.count_click(uuid) from public;
grant execute on function public.count_click(uuid) to anon, authenticated;

-- Elke maandag, na de vaste clubs: één verzoek per goedgekeurde agendalink
create function public.start_feeds_update() returns void language sql security definer set search_path = '' as $$
  select net.http_post(
    url := 'https://kplzzjzmatnxyjfkyflx.supabase.co/functions/v1/organiser',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-agenda-key', (select decrypted_secret from vault.decrypted_secrets where name = 'agenda_key')),
    body := jsonb_build_object('action', 'run_feed', 'id', id), timeout_milliseconds := 120000)
  from public.agenda_feeds where status = 'approved';
$$;
revoke all on function public.start_feeds_update() from public, anon, authenticated;
select cron.schedule('feeds-maandag', '37 4 * * 1', 'select public.start_feeds_update()');
