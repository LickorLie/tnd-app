-- Agenda automatisch bijwerken: elke maandagochtend één verzoek per club naar de
-- Edge Function update-agenda. Er staan geen sleutels in dit bestand of in GitHub.
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Logboek; alleen leesbaar voor de beheerder (RLS aan, geen regels).
create table if not exists public.agenda_log (
  id bigint generated always as identity primary key,
  run_at timestamptz not null default now(),
  source text not null,
  apply boolean not null,
  problem text,
  report jsonb
);
alter table public.agenda_log enable row level security;
revoke all on public.agenda_log from anon, authenticated;

-- Willekeurige sleutel in de kluis, zodat alleen de database de functie kan starten.
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'agenda_key') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'agenda_key', 'Start update-agenda');
  end if;
end $$;

create or replace function public.agenda_key_ok(p_key text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from vault.decrypted_secrets where name = 'agenda_key' and decrypted_secret = p_key);
$$;
revoke all on function public.agenda_key_ok(text) from public, anon, authenticated;
grant execute on function public.agenda_key_ok(text) to service_role;

-- Start een ronde. p_apply = false is een proefronde: alleen het logboek wordt gevuld.
-- 19 = aantal clubs in SOURCES (supabase/functions/update-agenda/agenda.js).
create or replace function public.start_agenda_update(p_apply boolean default false) returns void
language sql security definer set search_path = '' as $$
  select net.http_post(
    url := 'https://kplzzjzmatnxyjfkyflx.supabase.co/functions/v1/update-agenda',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-agenda-key', (select decrypted_secret from vault.decrypted_secrets where name = 'agenda_key')),
    body := jsonb_build_object('source', n, 'apply', p_apply),
    timeout_milliseconds := 120000)
  from generate_series(0, 18) n;
$$;
revoke all on function public.start_agenda_update(boolean) from public, anon, authenticated;

-- Maandag 04:17 UTC: 05:17 (winter) of 06:17 (zomer) in Nederland.
select cron.schedule('agenda-maandag', '17 4 * * 1', 'select public.start_agenda_update(true)');
