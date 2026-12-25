import { supabase } from './supabase';

export type EventRow = { id: string; title: string; starts_at: string; city: string | null; country: string | null; region: string | null; venue: string | null; category: string | null; url: string | null; featured: boolean; lat: number | null; lng: number | null; spice_level?: number | null; ends_on?: string | null };

export const AGENDA_PATH = '/adult-party-lifestyle-agenda/';
export const onAgendaPath = () => location.pathname.replace(/\/+$/, '') === AGENDA_PATH.slice(0, -1);

let ready: EventRow[] | null = null;
/* Al opgehaalde feesten, zodat de lijst meteen compleet verschijnt */
export const eventsNow = () => ready;

let pending: Promise<EventRow[] | null> | null = null;
/* Feesten één keer ophalen en delen; null bij een fout, dan kan de speler het opnieuw proberen */
export function loadEvents(): Promise<EventRow[] | null> {
  pending ??= Promise.resolve(
    supabase.from('events').select('id,title,starts_at,city,country,region,venue,category,url,featured,lat,lng,spice_level,ends_on')
      .eq('active', true).gte('starts_at', new Date(Date.now() - 26 * 36e5).toISOString()).order('starts_at').order('id')
  ).then(({ data, error }) => {
    if (error || !data) { console.warn('events', error); pending = null; return null; }
    return (ready = data as EventRow[]);
  }).catch(e => { console.warn('events', e); pending = null; return null; });
  return pending;
}
