# Merk: Nachtvuur & Zijde

Bron: stijlspecificatie-PDF van de eigenaar (28 nov 2026, 32 p.) in `~/Downloads/`. Vervangt "Chic & minimal".
Status: ontvangen, nog NIET volledig gebouwd. Migratieplan staat in sectie 8 van de PDF
(dode code weg, dan tokens/fonts/`theme.ts`, dan `ui.tsx`, dan schermen).

## Twee thema's
- **Nachtvuur (donker):** `#130A10`, `#2A0F1F`, `#E11D48`, `#F7C6C0`, `#F6EBDD`
- **Zijde (licht):** `#FBF4EC`, `#2B1424`, `#C43D5C`, `#F3D3CF`, `#17484B`
(Rollen per kleur: controleer in de PDF.)

## Besluiten van de eigenaar (28 nov)
- Themanamen in de app blijven (Lovers, Friends, Swingersparty); bij twijfel eerst bevestigen.
- Favicon en linkpreview live sinds 25 nov: crème vlak, inkt serif "L" met cursief rood "or"
  (Cormorant Garamond). Geen emoji in favicon. Zit in `public/`, `index.html` en `layout()` in `scripts/prerender.mjs`.

## Nog te doen
Prerender-pagina's (`scripts/prerender.mjs`) en de app naar de nieuwe stijl brengen.
