-- Spice level per feest: 1 = Flirty (geen playroom), 2 = Playful (playroom optioneel), 3 = Wild (play centraal)
alter table public.events add column if not exists spice_level smallint check (spice_level between 1 and 3);

-- Voorstel per locatie (TER CONTROLE door eigenaar)
update public.events set spice_level = 3 where venue in ('Club Paradise','Fun4Two','Club Eroxx','Bornedries','Big Little Secrets');
update public.events set spice_level = 2 where venue in ('Euphoria','Caviar de la Nuit','Wasteland','Crazyland','Kinky On The Beach','Sauna Javali','Stiletto-Club','Madame Homard','Be Privileged');
-- Uitzonderingen op titel
update public.events set spice_level = 3 where venue = 'Euphoria' and title ilike 'Dark & Naked%';
update public.events set spice_level = 2 where venue = 'Club Eroxx' and title ilike 'Topless Sunday%';
