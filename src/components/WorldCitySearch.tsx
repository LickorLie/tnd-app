import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, Loader2 } from 'lucide-react';
import { CITIES } from '../utils/geo';

/* Vrij zoeken op elke plaats ter wereld, niet alleen de meegeleverde CITIES-lijst.
   Eerst lokaal matchen (instant, geen netwerk), en als dat weinig oplevert ook
   OpenStreetMap/Nominatim raadplegen (gratis, geen key, met debounce). */

export type CityHit = { name: string; country: string; region: string; lat: number; lng: number };

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

type NominatimResult = {
  lat: string; lon: string; name?: string; display_name: string;
  address?: { city?: string; town?: string; village?: string; municipality?: string; state?: string; country_code?: string };
};

async function searchNominatim(q: string): Promise<CityHit[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&accept-language=en&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error('nominatim_failed');
  const data: NominatimResult[] = await res.json();
  return data
    .map(d => {
      const a = d.address || {};
      const name = a.city || a.town || a.village || a.municipality || d.name || d.display_name.split(',')[0];
      const country = (a.country_code || '').toUpperCase();
      if (!name || !country) return null;
      return { name, country, region: a.state || '', lat: Math.round(parseFloat(d.lat) * 100) / 100, lng: Math.round(parseFloat(d.lon) * 100) / 100 };
    })
    .filter((x): x is CityHit => !!x);
}

const WorldCitySearch: React.FC<{ value: string; onPick: (hit: CityHit) => void; placeholder?: string; label?: string }> = ({ value, onPick, label = 'Search a city', placeholder = 'Type a city anywhere in the world' }) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [remote, setRemote] = useState<CityHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      const t = e.target as Node;
      if (box.current?.contains(t) || listRef.current?.contains(t)) return;
      setOpen(false); setQ('');
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  useEffect(() => {
    if (!open || !box.current) return;
    const place = () => { if (box.current) { const r = box.current.getBoundingClientRect(); setPos({ top: r.bottom + 4, left: r.left, width: r.width }); } };
    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => { window.removeEventListener('scroll', place, true); window.removeEventListener('resize', place); };
  }, [open]);

  // Lokale lijst eerst (instant); pas bij 3+ tekens ook de wereld doorzoeken
  const local = q.trim().length >= 2 ? CITIES.filter(c => norm(c.name).includes(norm(q))).slice(0, 8) : [];

  useEffect(() => {
    if (q.trim().length < 3) { setRemote([]); setFailed(false); return; }
    setLoading(true); setFailed(false);
    const t = setTimeout(() => {
      searchNominatim(q.trim())
        .then(hits => {
          const have = new Set(local.map(c => `${norm(c.name)}|${c.country}`));
          setRemote(hits.filter(h => {
            // Zelfde plaats maar één keer tonen (OpenStreetMap geeft vaak stad én gemeente)
            const key = `${norm(h.name)}|${h.country}`;
            if (have.has(key) || have.has(`${key}|${h.region}`)) return false;
            have.add(`${key}|${h.region}`);
            return true;
          }));
        })
        .catch(() => setFailed(true))
        .finally(() => setLoading(false));
    }, 600);
    return () => { clearTimeout(t); setLoading(false); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const pick = (hit: CityHit) => { onPick(hit); setOpen(false); setQ(''); };
  const showList = open && q.trim().length >= 2;

  return (
    <div ref={box} className="relative mb-1">
      <label className="block text-[14px] font-semibold mb-1">{label}</label>
      <div className={`flex items-center h-12 px-3 gap-2 rounded-field bg-paper border ${open ? 'border-2 border-focus' : 'border-sand-strong hover:border-muted'}`}>
        <Search size={16} strokeWidth={1.75} className="shrink-0 text-muted" />
        <input
          value={open ? q : value}
          onChange={e => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => { setOpen(true); setQ(''); }}
          onKeyDown={e => { if (e.key === 'Escape') { setOpen(false); setQ(''); } }}
          placeholder={placeholder}
          aria-label={label}
          role="combobox"
          aria-expanded={open}
          className="flex-1 min-w-0 bg-transparent !outline-none text-[16px] placeholder:text-muted"
        />
        {loading && <Loader2 size={16} className="shrink-0 text-muted animate-spin" />}
      </div>
      {showList && pos && createPortal(
        <ul ref={listRef} role="listbox" className="fixed z-50 max-h-64 overflow-y-auto rounded-field bg-paper border border-sand-strong shadow-lg py-1" style={{ top: pos.top, left: pos.left, width: pos.width }}>
          {local.map(c => (
            <li key={`l-${c.name}-${c.country}`}>
              <button type="button" role="option" onClick={() => pick(c)} className="w-full text-left px-3 py-2.5 text-[15px] hover:bg-paper-hover flex justify-between gap-2">
                <span>{c.name}</span><span className="text-muted text-[13px]">{[c.region, c.country].filter(Boolean).join(' · ')}</span>
              </button>
            </li>
          ))}
          {remote.map(c => (
            <li key={`r-${c.name}-${c.country}-${c.lat}`}>
              <button type="button" role="option" onClick={() => pick(c)} className="w-full text-left px-3 py-2.5 text-[15px] hover:bg-paper-hover flex justify-between gap-2">
                <span>{c.name}</span><span className="text-muted text-[13px]">{[c.region, c.country].filter(Boolean).join(' · ')}</span>
              </button>
            </li>
          ))}
          {!local.length && !remote.length && q.trim().length >= 3 && !loading && (
            <li className="px-3 py-2.5 text-[14px] text-muted">
              {failed ? 'Could not search right now. Try again.' : `Nothing found for "${q}"`}
            </li>
          )}
          {!local.length && !remote.length && q.trim().length === 2 && !loading && (
            <li className="px-3 py-2.5 text-[14px] text-muted">Keep typing… (1 more letter to search worldwide)</li>
          )}
          {(remote.length > 0) && (
            <li className="px-3 py-1.5 text-[11px] text-muted border-t border-sand mt-1">Results via OpenStreetMap</li>
          )}
        </ul>,
        document.body
      )}
    </div>
  );
};
export default WorldCitySearch;
