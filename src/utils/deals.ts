import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import { currentCountry } from './geo';

/* Deals (tabel sponsors). Extra velden zijn optioneel: oude rijen werken gewoon.
   section: 'game' | 'party' | 'meet'  · perk: concreet voordeel · cta: knoptekst
   featured: bovenaan als "Pick of the week" · keywords: woorden in een dare-kaart waarbij deze deal past (bv. blindfold)
   ends_at: verdwijnt vanzelf na deze datum */
export type Deal = {
  id: number | string; title: string; description: string | null; image: string | null; link: string;
  discount: string | null; country: string | null; region: string | null; label: string | null;
  is_fullscreen?: boolean; created_at?: string;
  section?: string | null; perk?: string | null; cta?: string | null; featured?: boolean | null;
  sort?: number | null; keywords?: string[] | null; ends_at?: string | null; brand?: string | null;
};

let cache: Promise<Deal[]> | null = null;
export function loadDeals(): Promise<Deal[]> {
  if (!cache) {
    cache = Promise.resolve(supabase.from('sponsors').select('*').eq('is_fullscreen', false)).then(({ data, error }) => {
      if (error) console.warn('sponsors', error);
      const now = Date.now();
      return ((data as Deal[]) || [])
        .filter(d => !d.ends_at || new Date(d.ends_at).getTime() > now)
        .sort((a, b) => (a.sort ?? 99) - (b.sort ?? 99));
    });
  }
  return cache;
}

export function useDeals(): Deal[] | null {
  const [deals, setDeals] = useState<Deal[] | null>(null);
  useEffect(() => { let alive = true; loadDeals().then(d => { if (alive) setDeals(d); }); return () => { alive = false; }; }, []);
  return deals;
}

const forCountry = (d: Deal, c: string) => !d.country || !c || d.country === c;

/* Rood stipje op de Deals-tab als er een deal is die je nog niet hebt gezien */
const SEEN = 'lol_deals_seen';
export function useNewDeals(): [boolean, () => void] {
  const deals = useDeals();
  const [seen, setSeen] = useState<string>(() => { try { return localStorage.getItem(SEEN) || ''; } catch { return ''; } });
  const c = currentCountry();
  const newest = (deals || []).filter(d => forCountry(d, c)).map(d => d.created_at || '').sort().pop() || '';
  const markSeen = () => { if (!newest) return; setSeen(newest); try { localStorage.setItem(SEEN, newest); } catch { /* ignore */ } };
  return [!!newest && newest > seen, markSeen];
}

/* Spelkaart: past er een deal bij deze dare? Max. 1 keer per 10 kaarten. */
let cardsSinceAd = 10;
export function countCard() { cardsSinceAd++; }
export async function propDealFor(text: string): Promise<{ deal: Deal; word: string } | null> {
  if (cardsSinceAd < 10) return null;
  const c = currentCountry();
  const t = text.toLowerCase();
  for (const d of await loadDeals()) {
    if (!forCountry(d, c)) continue;
    const word = (d.keywords || []).find(k => new RegExp(`\\b${k.toLowerCase()}`).test(t));
    if (word) { cardsSinceAd = 0; return { deal: d, word }; }
  }
  return null;
}

/* Eén deal voor een vaste plek (agenda, einde spel) */
export async function dealFor(section: string, featuredFirst = true): Promise<Deal | null> {
  const c = currentCountry();
  const list = (await loadDeals()).filter(d => d.section === section && forCountry(d, c));
  return (featuredFirst ? list.find(d => d.featured) : null) || list[0] || null;
}
