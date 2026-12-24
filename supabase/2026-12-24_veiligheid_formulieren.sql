-- Uitgevoerd op 24-12-2026: vaste search_path, maximale lengtes in het contactformulier, Nederlandse tikfout in een kaart.
alter function public.is_admin() set search_path = '';
alter table public.contact add constraint contact_lengte check (char_length(name) <= 200 and char_length(email) <= 254 and char_length(message) <= 5000 and char_length(type) <= 40) not valid;
update public.questions set question = replace(question, 'has een orgasm', 'has an orgasm') where question like '%has een orgasm%';
-- Level 'Hot' ontbrak bij ingestuurde kaarten.
alter table public.card_submissions drop constraint card_submissions_level_check;
alter table public.card_submissions add constraint card_submissions_level_check check (level in ('Sweet','Hot','Sexy','Spicy','WetnWild'));
