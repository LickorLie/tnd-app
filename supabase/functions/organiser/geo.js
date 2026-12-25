// Zoekt de stad bij een locatietekst (OpenStreetMap) en geeft onze eigen provincienamen en tijdzone terug
import zones from './zones.js';
export const zoneOf = (country, region, city) => country !== 'US' ? zones.countries[country] || 'Europe/Amsterdam'
  : city === 'Sparta' ? 'America/Chicago' : Object.entries(zones.US).find(([, s]) => s.includes(region))?.[0] || 'America/New_York';
const REGION = { 'North Holland': 'Noord-Holland', 'South Holland': 'Zuid-Holland', 'North Brabant': 'Noord-Brabant', Frisia: 'Friesland', Guelders: 'Gelderland', Zealand: 'Zeeland', Antwerp: 'Antwerpen', 'East Flanders': 'Oost-Vlaanderen', 'West Flanders': 'West-Vlaanderen', 'Flemish Brabant': 'Vlaams-Brabant' };
const CITY = { Antwerp: 'Antwerpen', 'The Hague': 'Den Haag', Brussels: 'Brussel', Ghent: 'Gent', Bruges: 'Brugge' };
export function toSpot(d) {
  const a = d?.address || {}, country = (a.country_code || '').toUpperCase(), low = country === 'NL' || country === 'BE';
  const city = a.city || a.town || a.village || a.municipality;
  if (!city || !country) return null;
  let region = (country === 'BE' ? a.county || a.province : a.province) || a.state || '';
  if (low) region = REGION[region] || region;
  if (country === 'BE' && region === 'Limburg') region = 'Limburg (BE)';
  return { city: (low && CITY[city]) || city, country, region, lat: Math.round(d.lat * 100) / 100, lng: Math.round(d.lon * 100) / 100 };
}
/* 'Club X, Straat 1, 1234 Stad, Land' → eerst alles, dan zonder de clubnaam, dan alleen het einde */
export const tries = q => { const p = q.split(',').map(x => x.trim()).filter(Boolean); return [...new Set([p.join(', '), p.slice(1).join(', '), p.slice(-2).join(', ')])].filter(Boolean); };
