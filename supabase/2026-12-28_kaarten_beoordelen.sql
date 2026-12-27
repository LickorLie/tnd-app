-- Uitgevoerd op 28-12-2026. Kaarten beoordelen (beheer) en melden (spelers); questions is niet aangepast.
create table public.card_reviews (
  question_id uuid primary key references public.questions(id) on delete cascade,
  sort integer not null,
  proposed text not null check (proposed in ('Sweet','Hot','Sexy','Spicy','WetnWild')),
  verdict text check (verdict in ('early','good','late','unclear')),
  level text check (level in ('Sweet','Hot','Sexy','Spicy','WetnWild')),
  note text check (char_length(note) <= 500),
  updated_at timestamptz
);
alter table public.card_reviews enable row level security;
revoke all on public.card_reviews from anon, authenticated;
grant select, insert, update, delete on public.card_reviews to authenticated;
create policy "beoordelen admin" on public.card_reviews for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create table public.card_reports (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  reason text not null check (reason in ('early','late','unclear','other')),
  note text check (char_length(note) <= 300),
  level text not null check (level in ('Sweet','Hot','Sexy','Spicy','WetnWild')),
  status text not null default 'pending' check (status in ('pending','done')),
  created_at timestamptz not null default now()
);
create index card_reports_question on public.card_reports (question_id);
create index card_reports_created on public.card_reports (created_at);
alter table public.card_reports enable row level security;
revoke all on public.card_reports from anon, authenticated;
grant insert on public.card_reports to anon;
grant select, insert, update, delete on public.card_reports to authenticated;
create policy "rapport insturen" on public.card_reports for insert to anon with check (status = 'pending');
create policy "rapporten admin" on public.card_reports for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Rem op spam: hooguit zoveel inzendingen per uur in totaal
create index if not exists card_submissions_created on public.card_submissions (created_at);
create function public.limit_inserts() returns trigger language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  execute format('select count(*) from public.%I where created_at > now() - interval ''1 hour''', tg_table_name) into n;
  if n >= tg_argv[0]::integer then raise exception 'too many submissions, try again later'; end if;
  new.created_at := now();
  return new;
end $$;
revoke all on function public.limit_inserts() from public, anon, authenticated;
create trigger card_reports_limit before insert on public.card_reports for each row execute function public.limit_inserts('300');
create trigger card_submissions_limit before insert on public.card_submissions for each row execute function public.limit_inserts('100');
