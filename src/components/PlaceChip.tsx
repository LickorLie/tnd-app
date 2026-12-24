import React, { useState } from 'react';
import { MapPin, LocateFixed, ChevronDown, X, AlertCircle } from 'lucide-react';
import { CITIES, COUNTRIES, Place, PlaceCtl, countryName } from '../utils/geo';
import { Btn, Segmented, Sheet } from './ui';
import SearchSelect from './SearchSelect';

/* Locatiebalk boven de lijst: "📍 Antwerpen · within 50 km · 2 parties ▾".
   Keuzescherm met 2 tabs: Near me (eigen locatie) en Choose (land → stad → afstand).
   ✕ / Reset = alles terug naar het automatisch herkende land, ook andere filters (spice). */
const RADII = [25, 50, 100, 0];
type Mode = 'near' | 'pick';

const Radius: React.FC<{ value: number; onChange: (r: number) => void }> = ({ value, onChange }) => {
  const isPreset = RADII.includes(value);
  const [custom, setCustom] = useState(isPreset ? '' : String(value));
  return (
    <>
      <label className="block text-[13px] font-semibold mb-1">Distance</label>
      <div className="grid grid-cols-4 gap-2 mb-2">
        {RADII.map(r => (
          <button key={r} type="button" onClick={() => { onChange(r); setCustom(''); }} aria-pressed={isPreset && value === r}
            className={`h-11 rounded-btn text-[14px] font-semibold border transition active:scale-[0.98] ${isPreset && value === r ? 'bg-ink text-cream border-ink' : 'bg-paper border-sand-strong hover:bg-paper-hover'}`}>
            {r ? `${r} km` : 'Any'}
          </button>
        ))}
      </div>
      <div className={`flex items-center h-11 mb-4 px-3 gap-2 rounded-btn border ${!isPreset && value ? 'border-ink' : 'border-sand-strong'}`}>
        <input
          type="number" inputMode="numeric" min={1} placeholder="Or type your own distance in km"
          value={custom}
          onChange={e => {
            const v = e.target.value;
            setCustom(v);
            const n = parseInt(v, 10);
            if (n > 0) onChange(n);
          }}
          className="flex-1 min-w-0 bg-transparent outline-none text-[14px] placeholder:text-muted"
        />
        {custom && <span className="shrink-0 text-[13px] text-muted">km</span>}
      </div>
    </>
  );
};

type Props = {
  place: Place;
  onChange: (p: Place) => void;
  ctl?: PlaceCtl;
  count?: number;
  noun?: [string, string];   // ['party', 'parties']
  cta?: string;
  extraActive?: boolean;     // ander filter aan (bv. spice) → Reset ook tonen
  onResetExtra?: () => void;
};

const PlaceChip: React.FC<Props> = ({ place, onChange, ctl, count, noun = ['party', 'parties'], cta = 'Show parties', extraActive, onResetExtra }) => {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('pick');
  const [draft, setDraft] = useState<Place>(place);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState<'' | 'denied' | 'failed' | 'none'>('');
  const isNear = (p: Place) => p.city === 'Near me' && p.lat != null;

  const label = place.lat != null
    ? `${place.city || 'Near me'} · ${place.radius ? `within ${place.radius} km` : 'any distance'}`
    : place.country
      ? `${countryName(place.country)}${place.region ? ` · ${place.region}` : ''}`
      : 'All countries';

  const showReset = !!ctl?.custom || !!extraActive;
  const resetAll = () => { ctl?.reset(); onResetExtra?.(); setOpen(false); };

  const openSheet = () => { setDraft(place); setMode(isNear(place) ? 'near' : 'pick'); setLocError(''); setOpen(true); };

  const useMyLocation = () => {
    setLocError('');
    if (!navigator.geolocation) { setLocError('none'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLocating(false);
        // Afgerond op ~1 km: genoeg voor afstand, niet exact
        const lat = Math.round(pos.coords.latitude * 100) / 100, lng = Math.round(pos.coords.longitude * 100) / 100;
        setDraft(d => ({ country: d.country, region: '', city: 'Near me', lat, lng, radius: isNear(d) ? d.radius ?? 50 : 50 }));
      },
      err => { setLocating(false); setLocError(err.code === 1 ? 'denied' : 'failed'); },
      { enableHighAccuracy: false, maximumAge: 600000, timeout: 20000 }
    );
  };

  // Keuzes in de tab "Choose a place": vrij zoeken op stad (land volgt automatisch),
  // of eerst land kiezen en dan (optioneel) een stad uit dát land.
  const pickCountry = (code: string) => setDraft({ country: code, region: '' });
  const pickAnyCity = (key: string) => {
    if (!key) return;
    const [name, country] = key.split('|');
    const c = CITIES.find(x => x.name === name && x.country === country);
    if (!c) return;
    setDraft(d => ({ country: c.country, region: '', city: c.name, lat: c.lat, lng: c.lng, radius: d.lat != null && !isNear(d) ? d.radius ?? 50 : 50 }));
  };
  const pickCity = (name: string) => {
    const c = CITIES.find(x => x.name === name && x.country === draft.country);
    if (!c) { setDraft(d => ({ country: d.country, region: '' })); return; }
    setDraft(d => ({ country: c.country, region: '', city: c.name, lat: c.lat, lng: c.lng, radius: d.lat != null && !isNear(d) ? d.radius ?? 50 : 50 }));
  };
  const towns = CITIES.filter(x => x.country === draft.country);
  const pickedTown = draft.lat != null && !isNear(draft) ? draft.city || '' : '';
  const pickedAnyCityKey = pickedTown ? `${draft.city}|${draft.country}` : '';
  const anyCityOptions = [...CITIES].sort((a, b) => a.name.localeCompare(b.name))
    .map(c => ({ value: `${c.name}|${c.country}`, label: c.name, hint: countryName(c.country) }));

  const canSave = mode === 'pick' || isNear(draft);
  const save = () => {
    onChange(mode === 'pick' ? (pickedTown ? draft : { country: draft.country, region: isNear(draft) ? '' : draft.region }) : draft);
    setOpen(false);
  };

  return (
    <>
      <div className="flex items-center gap-2 mb-3">
        <button type="button" onClick={openSheet} aria-label="Change location"
          className="flex-1 min-w-0 flex items-center gap-2 h-11 px-3.5 rounded-btn bg-paper border border-sand-strong hover:bg-paper-hover transition text-left">
          <MapPin size={16} strokeWidth={1.75} className="shrink-0 text-rouge-text" />
          <span className="flex-1 min-w-0 truncate text-[15px] font-semibold">{label}</span>
          {count != null && <span className="shrink-0 text-[13px] text-muted">{count} {count === 1 ? noun[0] : noun[1]}</span>}
          <ChevronDown size={16} strokeWidth={1.75} className="shrink-0 text-muted" />
        </button>
        {showReset && (
          <button type="button" onClick={resetAll} aria-label="Reset filters"
            className="shrink-0 h-11 px-3 rounded-btn bg-paper border border-sand-strong hover:bg-paper-hover flex items-center gap-1 text-[13px] font-semibold">
            <X size={15} strokeWidth={2} />Reset
          </button>
        )}
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} title="Where are you? 📍">
        <p className="text-muted text-[15px] mb-3">We use this only to show what's near you. It stays on this device.</p>

        <div className="mb-4 [&>div]:w-full [&>div>button]:flex-1">
          <Segmented<Mode> value={mode} onChange={m => { setMode(m); setLocError(''); }}
            options={[{ value: 'near', label: '📍 Near me' }, { value: 'pick', label: 'Choose a place' }]} />
        </div>

        {mode === 'near' && (
          <>
            <button type="button" onClick={useMyLocation} disabled={locating}
              className="w-full h-12 mb-3 rounded-btn bg-paper border border-sand-strong hover:bg-paper-hover flex items-center justify-center gap-2 font-semibold disabled:opacity-40">
              <LocateFixed size={18} strokeWidth={1.5} />{locating ? 'Finding you…' : isNear(draft) ? 'Using your location ✓' : 'Use my location'}
            </button>
            {locError && (
              <div className="flex gap-2 text-[13px] text-rouge-text mb-3">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <div>
                  {locError === 'denied' ? <>
                    <p className="font-semibold">Location is switched off for this site.</p>
                    <p className="text-muted mt-1"><b>iPhone:</b> Settings → Privacy &amp; Security → Location Services → Safari Websites → “While Using”. Then tap <b>aA</b> in the address bar → Website Settings → Location → Allow.</p>
                    <p className="text-muted mt-1"><b>Android:</b> tap the lock icon next to the address → Permissions → Location → Allow.</p>
                  </> : <p>Couldn't find you right now. Try again, or choose a place.</p>}
                  <button type="button" onClick={() => setMode('pick')} className="underline font-semibold mt-1">Choose a place instead</button>
                </div>
              </div>
            )}
            {isNear(draft) && <Radius value={draft.radius ?? 50} onChange={r => setDraft(d => ({ ...d, radius: r }))} />}
          </>
        )}

        {mode === 'pick' && (
          <>
            <SearchSelect label="Search a city" value={pickedAnyCityKey} onChange={pickAnyCity} placeholder="Type a city, e.g. Antwerp"
              options={anyCityOptions} />
            <p className="text-[13px] text-muted -mt-2 mb-3">Or choose by country instead:</p>
            <SearchSelect label="Country" value={draft.country} onChange={pickCountry} placeholder="Choose a country"
              options={[{ value: '', label: '🌍 All countries' }, ...COUNTRIES.map(c => ({ value: c.code, label: c.name }))]} />
            {draft.country && towns.length > 0 && (
              <SearchSelect label="Town (optional)" value={pickedTown} onChange={pickCity} placeholder={`Whole of ${countryName(draft.country)}`}
                options={[{ value: '', label: `Whole of ${countryName(draft.country)}` }, ...towns.map(t => ({ value: t.name, label: t.name, hint: t.region || undefined }))]} />
            )}
            {pickedTown && <Radius value={draft.radius ?? 50} onChange={r => setDraft(d => ({ ...d, radius: r }))} />}
          </>
        )}

        <Btn variant="primary" full disabled={!canSave} onClick={save}>{cta}</Btn>
        {showReset && (
          <button type="button" onClick={resetAll} className="w-full mt-2 h-11 text-[14px] font-semibold text-muted hover:text-ink">
            Reset · show everything for my country
          </button>
        )}
      </Sheet>
    </>
  );
};
export default PlaceChip;
