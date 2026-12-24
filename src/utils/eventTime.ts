import zones from './eventZones.json';

/* Feesten tonen we altijd in de tijd van de plaats zelf, niet in die van de bezoeker.
   eventZones.json wordt ook gebruikt door scripts/agendaPages.mjs. */
type Timed = { starts_at: string; country: string | null; region: string | null; city: string | null };

export function eventZone(e: Omit<Timed, 'starts_at'>): string {
  if (e.country !== 'US') return (zones.countries as Record<string, string>)[e.country ?? ''] || 'Europe/Amsterdam';
  if (e.city === 'Sparta') return 'America/Chicago'; // Tennessee ligt in twee tijdzones
  return Object.entries(zones.US).find(([, states]) => states.includes(e.region ?? ''))?.[0] || 'America/New_York';
}

const isoDay = (d: Date, timeZone: string) => d.toLocaleDateString('en-CA', { timeZone });

/* Datum (YYYY-MM-DD) op de plaats van het feest */
export const eventDay = (e: Timed) => isoDay(new Date(e.starts_at), eventZone(e));

/* Begintijd ter plaatse; null als die onbekend is (in de bron opgeslagen als 00:00) */
export function eventTime(e: Timed): string | null {
  const t = new Date(e.starts_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: eventZone(e) });
  return t === '00:00' ? null : t;
}

/* Kalenderdatum als Date om te formatteren (12:00 lokaal, dus nooit een dag verschoven) */
export const dayToDate = (iso: string) => new Date(`${iso}T12:00:00`);

/* Vandaag of later, of vannacht nog bezig (begintijd bekend en korter dan 6 uur geleden) */
export function isCurrent(e: Timed, now = Date.now()): boolean {
  if (eventDay(e) >= isoDay(new Date(now), eventZone(e))) return true;
  return eventTime(e) !== null && now - new Date(e.starts_at).getTime() < 6 * 36e5;
}
