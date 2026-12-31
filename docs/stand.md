# Lickorlie: stand van zaken

Bron: claude.ai-project "LickOrLie" (kernstand 1 dec 2026, detail-archief 25 nov, onderzoek 29 nov).
Dit is een samenvatting; controleer cijfers in de bron voordat je erop bouwt.

## Live
- www.lickorlie.com (lickorlie.com stuurt door) en admin.lickorlie.com (repo `LickorLie/admin`).
- 23 SEO-pagina's in sitemap, Search Console geverifieerd (`public/google561e4164973ba5c4.html`: laten staan).
- Google toont nog het oude zoekresultaat ("The Truth or Dare Game", oud favicon); indexering is aangevraagd.
- Spice level en korte info per feest live (29 nov). PR #19, #20, #21 live sinds 1 dec:
  steden DE/UK/US + "Nearest parties", filters (Near me / Choose a place, Reset), Deals v2 (Pick of the week).
- Landfilter via `/api/geo`.

## Cijfers (GA4 3 t/m 30 nov, nulmeting vóór Deals v2)
15 gebruikers, 391 events, 13 game_start, 40 sponsor_view, 2 event_click, 0 sponsor_click, 0 partner_click.

## Besluiten
- Thema's (23 nov): Swingersparty (🍍), Lovers, Friends. Alle kaarten Engels, met emoji, unisex.
- Vragen: voorstel in het claude.ai-project (bestand `claude/vragencheck-themas-2026-11-23.md`; Lovers en Friends bijna leeg, NL-kaarten fout als dare/truth,
  typefouten, "Wet & Wild" nog te dun). Backup `questions_backup_20261123`; SQL via PR in
  `supabase/2026-11-23_themas_vragen.sql`.
- Agenda-uitbreiding akkoord 29 nov: organisatorsites als bron, anderen alleen als tip. Onderzoek (Berlijn, Hamburg, Londen eerst) staat in het
  claude.ai-project: `claude/onderzoek-agenda-steden-en-cruises-2026-11-29.md`.
- Cruises met commissie: Bliss Cruise (tot 20%), Desire Experience (tot 10%). Eigenaar moet zelf aanmelden.
- AWIN (publisher 2094875): aanvragen LingaDore NL, Erotic Treasure NL, Passage du désir NL, mey NL/BE,
  Dorina Benelux, Hotel Tr… (lijst afgekapt, check bron).
- Easytoys: AWIN Exposure Level 2, tot 15%. Just Pleasure verwijderd (1 dec, wanbetaler).
- Lange termijn: eigen matchingplatform (zoals Feeld). Chat en profielen niet vóór 1 sep 2027 en alleen met juridisch advies.
- SEO-idee, nog geen akkoord: NL-versies, stads-SEO-pagina's, links app naar SEO-pagina's.

## Open risico's
- Inkomsten ~0: 15 gebruikers per maand. Verkeer (SEO/social) is prioriteit 1.
- Eén toyshop (Easytoys) met kredietwaarschuwing; geen party- of outfit-partner.
- Google indexeert adult-sites trager/strenger; adverteerders kunnen adult-sites weigeren.
- Maandagtaak faalt als de computer uit staat of Chrome niet draait.

## Auth en beveiliging
Admin-wachtwoord ingesteld, signups uit. RLS aan op alle tabellen; adminrechten via `public.is_admin()`.
