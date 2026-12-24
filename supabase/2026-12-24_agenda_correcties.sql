-- Zomertijd: deze feesten waren met de winterafwijking opgeslagen, dus een uur te laat.
-- De oude waarde staat in de voorwaarde, zodat nog eens uitvoeren niets verschuift.
update public.events e set starts_at = v.nieuw
from (values
  ('cfa381ae-13ee-44f8-9754-e89e1d09e6eb'::uuid, '2027-04-03 05:00+00'::timestamptz, '2027-04-03 04:00+00'::timestamptz), -- NYX Takeover, Tampa
  ('0a23cddb-9b8d-49eb-9304-187be6cfd97c', '2027-04-10 20:00+00', '2027-04-10 19:00+00'), -- Be Privileged 21:00
  ('e2dafbef-07b9-4e0a-aba8-89eb32bc9d4b', '2027-04-17 19:00+00', '2027-04-17 18:00+00'), -- Caviar de la Nuit 20:00
  ('3bcc6746-54b3-4b8c-a135-037acf21f3b3', '2027-05-01 19:00+00', '2027-05-01 18:00+00'), -- Stiletto-Club 20:00
  ('346e5c5b-080b-4ee5-a1b4-e7b12cdcfc45', '2027-05-28 05:00+00', '2027-05-28 04:00+00'), -- Libertine Miami
  ('1453c62a-9945-47e8-9344-b974c006ad8b', '2027-05-29 05:00+00', '2027-05-29 04:00+00'), -- Camp Crucible
  ('34951d69-5f72-4f27-ba63-4b9ae123848e', '2027-06-17 23:00+00', '2027-06-17 22:00+00'), -- ILK Castle Camp
  ('37522051-f50a-42bc-9c16-ab31e3694eed', '2027-09-02 23:00+00', '2027-09-02 22:00+00')  -- ILK Kinky Camp 3
) as v(id, oud, nieuw)
where e.id = v.id and e.starts_at = v.oud;

-- Eventpagina bestaat niet meer (404): naar het eventoverzicht.
update public.events set url = 'https://www.caviardelanuit.com/events' where id = 'e2dafbef-07b9-4e0a-aba8-89eb32bc9d4b';

-- Dubbele clubs: verbergen, niet verwijderen. De versie met de betere omschrijving blijft.
update public.places set active = false where id in (
  'ceb31824-9eef-4216-90fa-3f69bfcda5db', -- Acanthus
  '10a2446b-cfd9-4d94-a1cd-2819c9916212', -- Hedo Club (zelfde als Hedo)
  'c81e62b5-125c-446b-96d3-2828103658fb', -- Club Mi-Noi (zelfde als Mi-Noï Pecq)
  '8b8b8af7-cda3-4237-8b7f-abfcb7260dd1', -- Shivaz
  '305321fc-9410-46e5-a555-cb60b8fa3cce', -- Eroroma
  'e8752a27-0e16-4bb9-91ba-5b8dbbe5ebe2'  -- PartyPlayers (zelfde als Parenclub PartyPlayers)
);
update public.places set region = 'Henegouwen' where id = '5fff5893-8699-4990-ad82-7851f751a742'; -- Pecq ligt in Henegouwen

-- Links: Azzurra verwijst zelf door naar dit adres; de andere twee domeinen hebben geen clubsite meer.
update public.places set url = 'http://www.gaysaunaazzurra.nl/' where id = '440c34d4-40a5-4cac-a074-6d95ed772817';
update public.places set url = null where id in ('91074678-78b1-4000-8bd7-bb4e10d3dd4e', '7ede40d4-f28f-4129-add6-e12423e7c167');
