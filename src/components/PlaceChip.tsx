import React, { useState } from 'react';
import { MapPin, LocateFixed, ChevronDown, X } from 'lucide-react';
import { CITIES, COUNTRIES, Place, countryName } from '../utils/geo';
import { AlertCircle } from 'lucide-react';
import { Btn, Segmented, Sheet } from './ui';

/* Locatiebalk boven de lijst: "📍 Antwerpen · 50 km ▾" of "📍 België · Antwerpen ▾".
   Tik = keuzescherm met drie duidelijke manieren: In de buurt · Stad · Land/regio.
   ✕ op de balk = terug naar het hele land (zonder stad/afstand). */
const RADII = [25, 50, 100, 0];
type Mode = 'near' | 'town' | 'region';

const modeOf = (p: Place): Mode => (p.lat == null ? 'region' : p.city === 'Near me' ? 'near' : 'town');

const fieldCls = 'w-full h-12 px-3 rounded-field bg-paper border border-sand-strong hover:border-muted focus:border-2 focus:border-focus outline-none mb-3';

const Radius: React.FC<{ value: number; onChange: (r: number) => void }> = ({ value, onChange }) => (
  <>
    <label className="block text-[13px] font-semibold mb-1">Distance</label>
    <div className="grid grid-cols-4 gap-2 mb-4">
      {RADII.map(r => (
        <button key={r} type="button" onClick={() => onChange(r)} aria-pressed={value === r}
          className={`h-11 rounded-btn text-[14px] font-semibold border transition active:scale-[0.98] ${value === r ? 'bg-ink text-cream border-ink' : 'bg-paper border-sand-strong hover:bg-paper-hover'}`}>
          {r ? `${r} km` : 'Any'}
        </button>
      ))}
    </div>
  </>
);

const PlaceChip: React.FC<{ place: Place; onChange: (p: Place) => void; count?: number; cta?: string }> = ({ place, onChange, count, cta = 'Show parties' }) => {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>(modeOf(place));
  const [draft, setDraft] = useState<Place>(place);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState<'' | 'denied' | 'failed' | 'none'>('');
  const regions = COUNTRIES.find(c => c.code === draft.country)?.regions || [];
  const hasPoint = place.lat != null;

  const label = hasPoint
    ? `${place.city || 'Near me'} · ${place.radius ? `within ${place.radius} km` : 'any distance'}`
    : place.country
      ? `${countryName(place.country)} · ${place.region || 'all regions'}`
      : 'All countries';

  const openSheet = () => { setDraft(place); setMode(modeOf(place)); setLocError(''); setOpen(true); };

  const useMyLocation = () => {
    setLocError('');
    if (!navigator.geolocation) { setLocError('none'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLocating(false);
        // Afgerond op ~1 km: genoeg voor afstand, niet exact
        const lat = Math.round(pos.coords.latitude * 100) / 100, lng = Math.round(pos.coords.longitude * 100) / 100;
        setDraft(d => ({ ...d, city: 'Near me', lat, lng, radius: d.radius ?? 50 }));
      },
      err => { setLocating(false); setLocError(err.code === 1 ? 'denied' : 'failed'); },
      { enableHighAccuracy: false, maximumAge: 600000, timeout: 20000 }
    );
  };

  const pickCity = (name: string) => {
    const c = CITIES.find(x => x.name === name);
    if (!c) return;
    setDraft(d => ({ country: c.country, region: c.region, city: c.name, lat: c.lat, lng: c.lng, radius: d.lat != null && d.city !== 'Near me' ? d.radius ?? 50 : 50 }));
  };

  // Alleen bewaren wat bij de gekozen tab hoort
  const canSave = mode === 'region' || (mode === 'near' ? draft.city === 'Near me' && draft.lat != null : draft.lat != null && draft.city !== 'Near me');
  const save = () => {
    onChange(mode === 'region' ? { country: draft.country, region: draft.region } : draft);
    setOpen(false);
  };
  const toCountry = (e: React.MouseEvent) => { e.stopPropagation(); onChange({ country: place.country, region: '' }); };

  return (
    <>
      <div className="flex items-center gap-2 mb-3">
        <button type="button" onClick={openSheet} aria-label="Change location"
          className="flex-1 min-w-0 flex items-center gap-2 h-11 px-3.5 rounded-btn bg-paper border border-sand-strong hover:bg-paper-hover transition text-left">
          <MapPin size={16} strokeWidth={1.75} className="shrink-0 text-rouge-text" />
          <span className="flex-1 min-w-0 truncate text-[15px] font-semibold">{label}</span>
          {count != null && <span className="shrink-0 text-[13px] text-muted">{count} {count === 1 ? 'party' : 'parties'}</span>}
          <ChevronDown size={16} strokeWidth={1.75} className="shrink-0 text-muted" />
        </button>
        {(hasPoint || place.region) && (
          <button type="button" onClick={toCountry} aria-label={`Show all of ${place.country ? countryName(place.country) : 'the country'}`}
            className="shrink-0 w-11 h-11 rounded-btn bg-paper border border-sand-strong hover:bg-paper-hover flex items-center justify-center">
            <X size={16} strokeWidth={1.75} />
          </button>
        )}
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} title="Where are you? 📍">
        <p className="text-muted text-[15px] mb-3">We use this only to show what's near you. It stays on this device.</p>

        <div className="mb-4 [&>div]:w-full [&>div>button]:flex-1">
          <Segmented<Mode> value={mode} onChange={m => { setMode(m); setLocError(''); }}
            options={[{ value: 'near', label: 'Near me' }, { value: 'town', label: 'Town' }, { value: 'region', label: 'Country' }]} />
        </div>

        {mode === 'near' && (
          <>
            <button type="button" onClick={useMyLocation} disabled={locating}
              className="w-full h-12 mb-3 rounded-btn bg-paper border border-sand-strong hover:bg-paper-hover flex items-center justify-center gap-2 font-semibold disabled:opacity-40">
              <LocateFixed size={18} strokeWidth={1.5} />{locating ? 'Finding you…' : draft.city === 'Near me' ? 'Using your location ✓' : 'Use my location'}
            </button>
            {locError && (
              <div className="flex gap-2 text-[13px] text-rouge-text mb-3">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <div>
                  {locError === 'denied' ? <>
                    <p className="font-semibold">Location is switched off for this site.</p>
                    <p className="text-muted mt-1"><b>iPhone:</b> Settings → Privacy &amp; Security → Location Services → Safari Websites → “While Using”. Then tap <b>aA</b> in the address bar → Website Settings → Location → Allow.</p>
                    <p className="text-muted mt-1"><b>Android:</b> tap the lock icon next to the address → Permissions → Location → Allow.</p>
                  </> : <p>Couldn't find you right now. Try again, or pick a town.</p>}
                  <button type="button" onClick={() => setMode('town')} className="underline font-semibold mt-1">Pick a town instead</button>
                </div>
              </div>
            )}
            {draft.city === 'Near me' && <Radius value={draft.radius ?? 50} onChange={r => setDraft(d => ({ ...d, radius: r }))} />}
          </>
        )}

        {mode === 'town' && (
          <>
            <label className="block text-[13px] font-semibold mb-1">Town</label>
            <select value={draft.city && draft.city !== 'Near me' ? draft.city : ''} onChange={e => pickCity(e.target.value)} className={fieldCls}>
              <option value="" disabled>Choose a town…</option>
              {COUNTRIES.filter(c => CITIES.some(x => x.country === c.code)).map(c => (
                <optgroup key={c.code} label={c.name}>
                  {CITIES.filter(x => x.country === c.code).map(x => <option key={x.name} value={x.name}>{x.name}</option>)}
                </optgroup>
              ))}
            </select>
            {draft.lat != null && draft.city !== 'Near me' && <Radius value={draft.radius ?? 50} onChange={r => setDraft(d => ({ ...d, radius: r }))} />}
          </>
        )}

        {mode === 'region' && (
          <>
            <label className="block text-[13px] font-semibold mb-1">Country</label>
            <select value={draft.country} onChange={e => setDraft({ country: e.target.value, region: '' })} className={fieldCls}>
              <option value="">All countries</option>
              {COUNTRIES.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
              {draft.country && !COUNTRIES.some(c => c.code === draft.country) && <option value={draft.country}>{countryName(draft.country)}</option>}
            </select>
            {regions.length > 0 && (
              <>
                <label className="block text-[13px] font-semibold mb-1">Region</label>
                <select value={draft.region} onChange={e => setDraft({ ...draft, region: e.target.value })} className={fieldCls}>
                  <option value="">All regions</option>
                  {regions.map(r => <option key={r}>{r}</option>)}
                </select>
              </>
            )}
          </>
        )}

        <Btn variant="primary" full disabled={!canSave} onClick={save}>{cta}</Btn>
      </Sheet>
    </>
  );
};
export default PlaceChip;
