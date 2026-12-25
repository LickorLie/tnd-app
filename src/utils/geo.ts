import { useEffect, useState } from 'react';

/* Land + regio voor Deals en Agenda.
   1. De speler kan zelf kiezen (onthouden op dit apparaat).
   2. Anders: land automatisch via /api/geo (alleen het land, niets opgeslagen). */

export const COUNTRIES: { code: string; name: string; regions: string[] }[] = [
  { code: 'NL', name: 'Nederland', regions: ['Drenthe', 'Flevoland', 'Friesland', 'Gelderland', 'Groningen', 'Limburg', 'Noord-Brabant', 'Noord-Holland', 'Overijssel', 'Utrecht', 'Zeeland', 'Zuid-Holland'] },
  { code: 'BE', name: 'België', regions: ['Antwerpen', 'Brussel', 'Henegouwen', 'Limburg (BE)', 'Luik', 'Luxemburg', 'Namen', 'Oost-Vlaanderen', 'Vlaams-Brabant', 'Waals-Brabant', 'West-Vlaanderen'] },
  { code: 'DE', name: 'Deutschland', regions: [] },
  { code: 'GB', name: 'United Kingdom', regions: [] },
  { code: 'FR', name: 'France', regions: [] },
  { code: 'ES', name: 'España', regions: [] },
  { code: 'US', name: 'United States', regions: [] },
  { code: 'AT', name: 'Austria', regions: [] },
  { code: 'CA', name: 'Canada', regions: [] },
  { code: 'CZ', name: 'Czechia', regions: [] },
  { code: 'DK', name: 'Denmark', regions: [] },
  { code: 'GR', name: 'Greece', regions: [] },
  { code: 'IE', name: 'Ireland', regions: [] },
  { code: 'IT', name: 'Italy', regions: [] },
  { code: 'LU', name: 'Luxembourg', regions: [] },
  { code: 'MX', name: 'Mexico', regions: [] },
  { code: 'PL', name: 'Poland', regions: [] },
  { code: 'PT', name: 'Portugal', regions: [] },
  { code: 'SE', name: 'Sweden', regions: [] },
  { code: 'CH', name: 'Switzerland', regions: [] },
  { code: 'TH', name: 'Thailand', regions: [] },
];

export type Place = { country: string; region: string; city?: string; lat?: number; lng?: number; radius?: number };

/* Plaatsen voor 'afstand vanaf jou' (centrum van de plaats, afgerond). */
export const CITIES: { name: string; country: string; region: string; lat: number; lng: number }[] = [
  ['Amsterdam','NL','Noord-Holland',52.37,4.90],['Haarlem','NL','Noord-Holland',52.38,4.64],['Zaandam','NL','Noord-Holland',52.44,4.83],['Alkmaar','NL','Noord-Holland',52.63,4.75],['Hoorn','NL','Noord-Holland',52.64,5.06],['Den Helder','NL','Noord-Holland',52.96,4.76],['Hilversum','NL','Noord-Holland',52.22,5.18],['Purmerend','NL','Noord-Holland',52.51,4.96],['Heerhugowaard','NL','Noord-Holland',52.67,4.84],['Velsen','NL','Noord-Holland',52.46,4.65],['Haarlemmermeer','NL','Noord-Holland',52.30,4.69],['Texel','NL','Noord-Holland',53.05,4.81],
  ['Rotterdam','NL','Zuid-Holland',51.92,4.48],['Den Haag','NL','Zuid-Holland',52.08,4.30],['Leiden','NL','Zuid-Holland',52.16,4.49],['Delft','NL','Zuid-Holland',52.01,4.36],['Dordrecht','NL','Zuid-Holland',51.81,4.67],['Gouda','NL','Zuid-Holland',52.01,4.71],['Zoetermeer','NL','Zuid-Holland',52.06,4.49],['Spijkenisse','NL','Zuid-Holland',51.85,4.33],['Alphen aan den Rijn','NL','Zuid-Holland',52.13,4.66],['Katwijk','NL','Zuid-Holland',52.20,4.40],['Westland','NL','Zuid-Holland',52.00,4.20],['Capelle aan den IJssel','NL','Zuid-Holland',51.93,4.58],
  ['Utrecht','NL','Utrecht',52.09,5.12],['Amersfoort','NL','Utrecht',52.16,5.39],['Veenendaal','NL','Utrecht',52.03,5.56],['Nieuwegein','NL','Utrecht',52.03,5.08],['Zeist','NL','Utrecht',52.09,5.23],
  ['Almere','NL','Flevoland',52.37,5.22],['Lelystad','NL','Flevoland',52.52,5.47],['Dronten','NL','Flevoland',52.52,5.72],
  ['Eindhoven','NL','Noord-Brabant',51.44,5.48],['Tilburg','NL','Noord-Brabant',51.56,5.09],['Breda','NL','Noord-Brabant',51.59,4.78],["'s-Hertogenbosch",'NL','Noord-Brabant',51.69,5.30],['Helmond','NL','Noord-Brabant',51.48,5.66],['Bergen op Zoom','NL','Noord-Brabant',51.49,4.29],['Oss','NL','Noord-Brabant',51.77,5.52],['Roosendaal','NL','Noord-Brabant',51.53,4.46],['Veldhoven','NL','Noord-Brabant',51.42,5.40],['Zundert','NL','Noord-Brabant',51.47,4.65],['Gemert','NL','Noord-Brabant',51.56,5.69],
  ['Maastricht','NL','Limburg',50.85,5.69],['Venlo','NL','Limburg',51.37,6.17],['Roermond','NL','Limburg',51.19,5.99],['Heerlen','NL','Limburg',50.89,5.98],['Sittard','NL','Limburg',51.00,5.87],['Weert','NL','Limburg',51.25,5.71],['Kerkrade','NL','Limburg',50.87,6.07],['Beesel','NL','Limburg',51.26,6.07],
  ['Arnhem','NL','Gelderland',51.98,5.91],['Nijmegen','NL','Gelderland',51.84,5.86],['Apeldoorn','NL','Gelderland',52.21,5.97],['Ede','NL','Gelderland',52.04,5.66],['Doetinchem','NL','Gelderland',51.97,6.29],['Harderwijk','NL','Gelderland',52.34,5.62],['Tiel','NL','Gelderland',51.89,5.43],['Wilp','NL','Gelderland',52.21,6.10],['Beuningen','NL','Gelderland',51.86,5.78],
  ['Zwolle','NL','Overijssel',52.52,6.08],['Enschede','NL','Overijssel',52.22,6.89],['Deventer','NL','Overijssel',52.25,6.16],['Almelo','NL','Overijssel',52.36,6.66],['Hengelo','NL','Overijssel',52.27,6.79],
  ['Groningen','NL','Groningen',53.22,6.57],['Hoogezand','NL','Groningen',53.16,6.76],['Veendam','NL','Groningen',53.10,6.87],
  ['Leeuwarden','NL','Friesland',53.20,5.80],['Sneek','NL','Friesland',53.03,5.66],['Drachten','NL','Friesland',53.11,6.10],
  ['Assen','NL','Drenthe',52.99,6.56],['Emmen','NL','Drenthe',52.78,6.90],['Hoogeveen','NL','Drenthe',52.72,6.48],
  ['Middelburg','NL','Zeeland',51.50,3.61],['Goes','NL','Zeeland',51.50,3.89],['Vlissingen','NL','Zeeland',51.44,3.57],['Terneuzen','NL','Zeeland',51.33,3.83],['Zierikzee','NL','Zeeland',51.65,3.92],
  ['Antwerpen','BE','Antwerpen',51.22,4.40],['Mechelen','BE','Antwerpen',51.03,4.48],['Turnhout','BE','Antwerpen',51.32,4.94],['Gent','BE','Oost-Vlaanderen',51.05,3.72],['Aalst','BE','Oost-Vlaanderen',50.94,4.04],['Sint-Niklaas','BE','Oost-Vlaanderen',51.17,4.14],['Dendermonde','BE','Oost-Vlaanderen',51.03,4.10],
  ['Brussel','BE','Brussel',50.85,4.35],['Leuven','BE','Vlaams-Brabant',50.88,4.70],['Halle','BE','Vlaams-Brabant',50.74,4.24],['Hasselt','BE','Limburg (BE)',50.93,5.34],['Genk','BE','Limburg (BE)',50.97,5.50],
  ['Brugge','BE','West-Vlaanderen',51.21,3.22],['Kortrijk','BE','West-Vlaanderen',50.83,3.26],['Oostende','BE','West-Vlaanderen',51.22,2.93],['Pecq','BE','West-Vlaanderen',50.68,3.33],
  ['Luik','BE','Luik',50.63,5.57],['Namen','BE','Namen',50.47,4.87],['Charleroi','BE','Henegouwen',50.41,4.44],['Bergen','BE','Henegouwen',50.45,3.95],['Waals-Brabant','BE','Waals-Brabant',50.72,4.57],['Luxemburg','BE','Luxemburg',49.94,5.35],
  ['Berlin','DE','',52.52,13.40],['Hamburg','DE','',53.55,9.99],['Köln','DE','',50.94,6.96],['Düsseldorf','DE','',51.23,6.77],['München','DE','',48.14,11.58],['Frankfurt','DE','',50.11,8.68],
  ['London','GB','',51.51,-0.13],['Manchester','GB','',53.48,-2.24],['Birmingham','GB','',52.49,-1.89],
  ['Paris','FR','',48.86,2.35],['Lille','FR','',50.63,3.07],
  ['Madrid','ES','',40.42,-3.70],['Barcelona','ES','',41.39,2.17],
  ['New York','US','New York',40.71,-74.01],['Las Vegas','US','Nevada',36.17,-115.14],['Miami','US','Florida',25.76,-80.19],['Los Angeles','US','California',34.05,-118.24],['San Francisco','US','California',37.77,-122.42],['Portland','US','Oregon',45.52,-122.68],['Baltimore','US','Maryland',39.29,-76.61],['Desert Hot Springs','US','California',33.96,-116.50],['Chicago','US','Illinois',41.88,-87.63],['Seattle','US','Washington',47.61,-122.33],
].map(([name, country, region, lat, lng]) => ({ name, country, region, lat, lng } as { name: string; country: string; region: string; lat: number; lng: number }));

/* Hemelsbrede afstand in km */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/* Ruwe reistijd met de auto: ~1,3x hemelsbreed, gemiddeld 75 km/u */
export const driveMinutes = (km: number) => Math.max(5, Math.round((km * 1.3) / 75 * 60 / 5) * 5);

export const formatTrip = (km: number) => {
  const m = driveMinutes(km);
  return `${Math.round(km)} km · ≈ ${m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}`}`;
};

type Located = { country?: string | null; region?: string | null; lat?: number | null; lng?: number | null };

/* Afstand van een item tot de gekozen plaats, of null */
export function itemDistance(item: Located, place: Place): number | null {
  if (place.lat == null || place.lng == null || item.lat == null || item.lng == null) return null;
  return distanceKm({ lat: place.lat, lng: place.lng }, { lat: item.lat, lng: item.lng });
}
const KEY = 'lol_place';

export function countryName(code: string) {
  if (!code) return 'Worldwide';
  const known = COUNTRIES.find(c => c.code === code)?.name;
  if (known) return known;
  try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code; } catch { return code; }
}

/* Automatisch herkend land (alleen het land, niets opgeslagen); één keer ophalen */
let geoCountry = '';
let geoPending: Promise<string> | null = null;
export function loadCountry(): Promise<string> {
  geoPending ??= fetch('/api/geo')
    .then(r => (r.ok ? r.json() : null))
    .then(d => {
      geoCountry = d?.country || '';
      if (geoCountry) try { sessionStorage.setItem('lol_geo', geoCountry); } catch { /* ignore */ }
      return geoCountry;
    })
    .catch(() => { geoPending = null; return ''; }); // lokaal of offline: geen land
  return geoPending;
}

export type PlaceCtl = { reset: () => void; custom: boolean };

/* place = huidige keuze; custom = speler heeft zelf iets gekozen (dan tonen we ✕/Reset);
   reset = terug naar het automatisch herkende land. */
export function usePlace(): [Place, (p: Place) => void, PlaceCtl] {
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
  const [place, setPlaceState] = useState<Place>(() => read() || { country: geoCountry, region: '' });
  const [custom, setCustom] = useState<boolean>(() => !!read());

  useEffect(() => {
    // 'custom' = speler heeft zelf al iets gekozen (ook "Alle landen" = country: '').
    // Alleen zonder enige keuze vragen we het automatische land op.
    if (custom) return;
    loadCountry().then(country => { if (country) setPlaceState(p => (p.country ? p : { country, region: '' })); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [custom]);

  const setPlace = (p: Place) => {
    setPlaceState(p);
    setCustom(true);
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* ignore */ }
  };
  const reset = () => {
    if (!custom) return; // staat al op het automatisch herkende land
    try { localStorage.removeItem(KEY); } catch { /* ignore */ }
    setCustom(false);
    setPlaceState({ country: '', region: '' }); // effect hierboven haalt het eigen land opnieuw op
  };
  return [place, setPlace, { reset, custom }];
}

/* Een item past bij de plek als het geen land heeft (overal), of hetzelfde land
   en (geen regio of dezelfde regio). */
export function matchesPlace(item: Located, place: Place) {
  // Met een gekozen plaats: binnen de straal (items zonder coördinaten vallen dan weg, behalve 'overal'-items)
  if (place.lat != null && place.lng != null) {
    const d = itemDistance(item, place);
    if (d !== null) return !place.radius || d <= place.radius;
    // Zonder coördinaten (geheime locatie, deals): tonen als het land klopt
    return !item.country || !place.country || item.country === place.country;
  }
  if (!item.country) return true;
  if (!place.country) return true;
  if (item.country !== place.country) return false;
  if (!item.region || !place.region) return true;
  return item.region === place.region;
}

/* Land van de speler zonder hook (voor kleine plekken zoals de spelkaart) */
export function currentCountry(): string {
  try { const p = JSON.parse(localStorage.getItem(KEY) || 'null'); if (p?.country) return p.country; } catch { /* ignore */ }
  try { return sessionStorage.getItem('lol_geo') || ''; } catch { return ''; }
}
