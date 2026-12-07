# Lickorlie (tnd-app)

Truth-or-Dare-webapp voor volwassenen op www.lickorlie.com. Doel: winstgevend maken.
Het spel blijft altijd gratis voor spelers; geld komt van sponsors, affiliate en advertenties.
Eigenaar is geen techneut: leg uit in gewone taal, doe dingen liever zelf dan stappen uit te leggen.

## Werkwijze (agentteam)
Werk als het Lickorlie-agentteam. Zie @docs/agent-team.md (rollen, werkwijze, zuinigheidsregels).
Per vraag: General Manager bepaalt welke rollen meekijken, rollen geven kort oordeel,
GM sluit af met besluit/advies, risico's, eerstvolgende actie.
Lichtste hulpmiddel eerst. Houd dit bestand kort; details horen in `docs/`.

## Harde regels
- Geen productiecode wijzigen zonder akkoord van de eigenaar. Werk via branch + pull request.
- Geen verzonnen cijfers; scheid geverifieerd van aanname.
- Geen opdringerige ads, nooit identificeerbare spelersdata verkopen, AVG vanaf het begin.
- Geen adverteerders met "Exposure Level 4" in AWIN (wanbetalers).
- Nooit adultpartyagenda.com overnemen; agenda-data komt van sites van organisatoren, verifieer per feest.
- Geen wachtwoorden of API-sleutels in de repo.

## Stack
React 18 + Vite + TypeScript + Tailwind + Framer Motion + Supabase, gehost op Vercel
(project tnd-app). Admin staat in een aparte repo `LickorLie/admin` (admin.lickorlie.com).
`lucide-react` is versie 0.344, dus controleer of een icoon bestaat (bijv. `AlertCircle`).
Build: `npm run build` = `vite build` + `scripts/prerender.mjs` (maakt echte HTML voor SEO).
Commando's: `npm run dev`, `npm run lint`, `npm run build`.

## Structuur
- `src/screens`: PlayScreens, GameScreen, Social, Deals, More
- `src/utils`: questionSelector, interactionRules, gameSession, deals, geo, analytics, supabase, theme
- `src/data/questions.ts`: vragen; live vragen staan in Supabase-tabel `questions`
- `api/geo.ts`: landdetectie (`x-vercel-ip-country`); land ook in sessionStorage `lol_geo`
- `supabase/`: SQL-migraties op datum (`YYYY-MM-DD_naam.sql`). De eigenaar draait ze zelf;
  maak voor je een SQL-bestand via PR. Maak een backup van de tabel vóór grote wijzigingen.
- `supabase/scripts/agenda_bronnen.py`: agenda-bronnen en spice-levels

## Inhoud en producten
- Thema's: Swingersparty (🍍), Lovers, Friends. Levels: Sweet, Sexy, Spicy, Wet & Wild.
  Alle kaarten Engels, met emoji, unisex. Partnerkaarten gebruiken `[partner]`.
- Partyagenda: spice level 🌶️ Flirty, 🌶️🌶️ Playful, 🌶️🌶️🌶️ Wild. Filters: Near me / Choose a place.
- Deals: tabel `sponsors`, Pick of the week, secties game/party/meet. Na 24 dec nieuwe pick kiezen.
- Maandagtaak (ma 08:47, op computer van eigenaar + Chrome) werkt de partyagenda bij.
  Faalt als de computer uit staat of Chrome niet draait.

## Merk
Nieuwe stijl "Nachtvuur & Zijde" (PDF van 28 nov, 32 p.), nog niet volledig gebouwd. Zie @docs/stijl.md.

## Stand en plannen
Zie @docs/stand.md voor de stand, open risico's en besluiten. Werk dat bestand bij bij belangrijke wijzigingen.
