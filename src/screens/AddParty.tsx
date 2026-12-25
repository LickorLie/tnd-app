import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowRight, CalendarClock, Check, ChevronLeft, PenLine, UserRound, X } from 'lucide-react';
import { track } from '../utils/analytics';
import { CITIES, distanceKm } from '../utils/geo';
import { dayToDate, eventDay, eventTime, eventZone } from '../utils/eventTime';
import { api, ApiError, finishLogin, Me, MyEvent, say, session, signOut } from '../utils/organiser';
import { Btn, Segmented, Sheet } from '../components/ui';
import WorldCitySearch, { CityHit } from '../components/WorldCitySearch';

type Step = 'who' | 'how' | 'form' | 'feed' | 'login' | 'account' | 'done';
type Kind = 'party' | 'club' | 'spa' | 'cruise' | 'other';
const KINDS: [Kind, string][] = [['party', 'Party'], ['club', 'Club'], ['spa', 'Spa & wellness'], ['cruise', 'Cruise'], ['other', 'Other']];
const NOUN: Record<Kind, string> = { party: 'party', club: 'club', spa: 'spa', cruise: 'cruise', other: 'event or place' };
const REPEAT: [string, string][] = [['once', 'Once'], ['1w', 'Every week'], ['2w', 'Every 2 weeks'], ['1m', 'Every month'], ['2m', 'Every 2 months'], ['3m', 'Every 3 months'], ['6m', 'Every 6 months'], ['1y', 'Every year'], ['custom', 'My own interval'], ['dates', 'On different dates or in different cities']];
const MOODS: [number, string, string][] = [[1, 'Flirty', 'Dancing and flirting. No playroom.'], [2, 'Playful', "Party first. There is a playroom if you want it."], [3, 'Wild', 'It is all about the playrooms.']];
type Row = Where & { id: number; date: string; time: string; venue: string };
type Where = { city: string; country: string; region: string; lat: number | null; lng: number | null };
type Form = Where & { kind: Kind; title: string; url: string; date: string; time: string; ends_on: string; repeats: string; every: string; unit: 'w' | 'm' | 'y'; kind_other: string; venue: string; description: string; spice_level: number };
const NOWHERE: Where = { city: '', country: '', region: '', lat: null, lng: null };
const EMPTY: Form = { kind: 'party', title: '', url: '', date: '', time: '', ends_on: '', repeats: 'once', every: '', unit: 'm', kind_other: '', venue: '', description: '', spice_level: 0, ...NOWHERE };
type Contact = { contact_name: string; contact_email: string; contact_phone: string; website: string };

const field = 'w-full h-12 px-3.5 rounded-field bg-paper border border-sand-strong text-[16px] placeholder:text-muted outline-none hover:border-muted focus:border-2 focus:border-focus';
const Field: React.FC<{ label: string; optional?: boolean; hint?: string; className?: string; children: React.ReactNode }> = ({ label, optional, hint, className = '', children }) => (
  <label className={`block min-w-0 ${className}`}>
    <span className="block text-[14px] font-semibold mb-1">{label}{optional && <span className="font-normal text-muted"> · optional</span>}</span>
    {children}
    {hint && <span className="block text-[13px] text-muted mt-1">{hint}</span>}
  </label>
);
const Problem: React.FC<{ children: React.ReactNode }> = ({ children }) => <p role="alert" className="flex items-start gap-1.5 text-[14px] text-rouge-text"><AlertCircle size={16} className="shrink-0 mt-0.5" /><span>{children}</span></p>;
const Option: React.FC<{ icon?: React.ReactNode; title: string; text: string; onClick: () => void }> = ({ icon, title, text, onClick }) => (
  <button type="button" onClick={onClick} className="w-full flex items-center gap-3.5 text-left p-4 rounded-card bg-paper border border-sand-strong hover:bg-paper-hover active:scale-[0.99] transition duration-[120ms]">
    {icon && <span className="shrink-0 text-rouge-text">{icon}</span>}
    <span className="flex-1 min-w-0"><b className="block font-serif font-[550] text-[20px] leading-tight">{title}</b><span className="block text-[14px] text-muted mt-0.5">{text}</span></span>
    <ArrowRight size={18} strokeWidth={1.5} className="shrink-0 text-muted" />
  </button>
);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const tzOf = (w: Where) => eventZone({ country: w.country || 'NL', region: w.region, city: w.city });
const weekday = (day: string) => dayToDate(day).toLocaleDateString('en-GB', { weekday: 'long' });
const nice = (day: string) => dayToDate(day).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
/* In Nederland en België onze eigen provincienamen gebruiken, zodat het feest op de juiste regiopagina komt */
const toWhere = (h: CityHit): Where => {
  const { name, ...rest } = h;
  if (h.country !== 'NL' && h.country !== 'BE') return { city: name, ...rest };
  const near = CITIES.filter(c => c.country === h.country).sort((a, b) => distanceKm(a, h) - distanceKm(b, h))[0];
  return { city: name, ...rest, region: near?.region || h.region };
};
const CitySearch: React.FC<{ value: Where; onChange: (w: Where) => void; label?: string }> = ({ value, onChange, label = 'City' }) => <WorldCitySearch label={label} value={value.city ? `${value.city}, ${value.country}` : ''} onPick={h => onChange(toWhere(h))} placeholder="Type a city" />;

const ContactFields: React.FC<{ v: Contact; set: (c: Contact) => void; required?: boolean; me?: Me | null }> = ({ v, set, required, me }) => (
  <fieldset className="rounded-card border border-sand p-4 space-y-3">
    <legend className="px-1.5 -ml-1.5 font-semibold text-[15px]">How can we reach you?</legend>
    <p className="text-[13px] text-muted !mt-0">{required ? 'Only we see this. We use it to tell you when your party is online, or to ask a question.' : "You don't have to fill this in, but it helps if we have a question. Only we see it."}</p>
    {me ? <p className="text-[15px]">{me.email}</p> : <Field label="Email" optional={!required}><input type="email" autoComplete="email" maxLength={254} required={required} className={field} value={v.contact_email} onChange={e => set({ ...v, contact_email: e.target.value })} /></Field>}
    <div className="grid sm:grid-cols-2 gap-3">
      <Field label="Your name" optional><input autoComplete="name" maxLength={100} className={field} value={v.contact_name} onChange={e => set({ ...v, contact_name: e.target.value })} /></Field>
      <Field label="Phone" optional><input type="tel" autoComplete="tel" maxLength={40} className={field} value={v.contact_phone} onChange={e => set({ ...v, contact_phone: e.target.value })} /></Field>
    </div>
    <input tabIndex={-1} aria-hidden="true" autoComplete="off" name="website" className="absolute -left-[9999px] w-px h-px" value={v.website} onChange={e => set({ ...v, website: e.target.value })} />
  </fieldset>
);

/* ---------- Formulier ---------- */
const PartyForm: React.FC<{ organiser: boolean; me: Me | null; edit?: MyEvent; contact: Contact; setContact: (c: Contact) => void; onDone: (live: boolean) => void }> = ({ organiser, me, edit, contact, setContact, onDone }) => {
  const [f, setF] = useState<Form>(() => edit ? {
    ...EMPTY, kind: edit.category === 'Cruise' || edit.ends_on ? 'cruise' : 'party', title: edit.title, url: edit.url || '', date: eventDay(edit), time: eventTime(edit) || '', ends_on: edit.ends_on || '', venue: edit.venue || '',
    description: edit.description || '', spice_level: edit.spice_level || 0, city: edit.city || '', country: edit.country || '', region: edit.region || '', lat: edit.lat, lng: edit.lng,
  } : EMPTY);
  const [busy, setBusy] = useState<'' | 'send' | 'fill'>('');
  const [error, setError] = useState('');
  const [filled, setFilled] = useState('');
  const set = (p: Partial<Form>) => { setF(v => ({ ...v, ...p })); setError(''); };
  const [rows, setRows] = useState<Row[]>([]);
  const { kind } = f, dated = kind !== 'club' && kind !== 'spa', mustDate = kind === 'party' || kind === 'cruise', noun = NOUN[kind];
  const canRepeat = organiser && !edit && dated && kind !== 'cruise', many = canRepeat && f.repeats === 'dates';
  const repeats = !canRepeat ? 'once' : f.repeats === 'custom' ? `${f.every}${f.unit}` : f.repeats;
  const addRow = () => setRows(l => { const { city, country, region, lat, lng } = l[l.length - 1] || f; return [...l, { id: Date.now(), date: '', time: (l[l.length - 1] || f).time, venue: '', city, country, region, lat, lng }]; });
  const setRow = (id: number, p: Partial<Row>) => { setRows(l => l.map(r => (r.id === id ? { ...r, ...p } : r))); setError(''); };

  const prefill = async () => {
    setBusy('fill'); setError(''); setFilled('');
    try {
      const { page: p } = await api<{ page: { title?: string; local?: string; ends?: string; venue?: string } }>('prefill', { url: f.url, tz: tzOf(f) });
      // Alleen lege velden vullen; wat iemand zelf typte blijft staan
      setF(v => ({ ...v, title: v.title || p.title || '', venue: v.venue || (dated && p.venue) || '', ...(dated && p.local && !v.date ? { date: p.local.slice(0, 10), time: p.local.endsWith('00:00') ? '' : p.local.slice(11), ends_on: v.kind === 'cruise' ? p.ends || '' : v.ends_on } : {}) }));
      setFilled(p.local ? 'Filled in. Please check it.' : p.title ? 'We found the name. Please add the rest.' : 'We found nothing to fill in. Please add it yourself.');
    } catch (e) { setFilled(''); setError((e as ApiError).code === 'social' ? "We can't read social media, but you can still send this link. Please fill in the rest yourself." : (e as ApiError).code === 'url' ? say(e) : "We couldn't read this page. Please fill it in yourself."); }
    setBusy('');
  };
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const bad = !f.title.trim() && (organiser || !f.url.trim()) ? (organiser ? 'title' : 'none') : organiser && kind === 'other' && !f.kind_other.trim() ? 'other' : organiser && mustDate && !f.date ? 'date' : dated && f.date && f.date < today() ? 'date' : organiser && !f.city ? 'city' : canRepeat && f.repeats === 'custom' && !/^[1-9]\d?$/.test(f.every) ? 'interval' : many && rows.some(r => !r.date || r.date < today() || !r.city) ? 'dates' : kind === 'cruise' && ((organiser && !f.ends_on) || (f.ends_on && f.ends_on < f.date)) ? 'ends' : organiser && !me && !contact.contact_email.trim() ? 'no_email' : '';
    if (bad) { setError(bad === 'none' ? 'Add a name or a link.' : say(new ApiError(bad))); return; }
    setBusy('send'); setError('');
    try {
      const d = await api<{ live?: boolean }>('submit', { role: organiser ? 'organiser' : 'fan', ...f, repeats, dates: many ? rows.map(r => ({ ...r, tz: tzOf(r) })) : undefined, tz: tzOf(f), ...contact, change_of: edit?.id });
      track('party_submitted', { role: organiser ? 'organiser' : 'fan', kind });
      onDone(!!d.live);
    } catch (err) { setError(say(err)); setBusy(''); }
  };

  return (
    <form onSubmit={send} noValidate className="space-y-4">
      {!edit && <div>
        <div role="group" aria-label="What is it?" className="flex flex-wrap gap-2">{KINDS.map(([k, l]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => set({ kind: k })} className={`h-11 px-4 rounded-full border text-[15px] font-semibold ${kind === k ? 'bg-ink text-cream border-ink' : 'border-sand-strong hover:bg-paper-hover'}`}>{l}</button>)}</div>
        {organiser && (kind === 'club' || kind === 'spa') && <p className="text-[13px] text-muted mt-2">This adds the place itself. Is there a party there? Then choose Party.</p>}
      </div>}
      {kind === 'other' && <Field label="What is it?" optional={!organiser}><input maxLength={40} placeholder="Workshop, festival, bar…" className={field} value={f.kind_other} onChange={e => set({ kind_other: e.target.value })} /></Field>}
      <Field label={dated && kind !== 'other' ? `Link to the ${noun}` : 'Website'} optional hint={filled || undefined}>
        <span className="flex gap-2">
          <input type="url" inputMode="url" maxLength={500} placeholder="https://" className={field} value={f.url} onChange={e => { set({ url: e.target.value }); setFilled(''); }} />
          {!edit && <Btn type="button" className="!h-12 shrink-0" disabled={!f.url.trim() || !!busy} onClick={prefill}>{busy === 'fill' ? 'Reading…' : 'Fill in for me'}</Btn>}
        </span>
      </Field>
      <Field label={kind === 'other' ? 'Name' : `Name of the ${noun}`}><input maxLength={200} className={field} value={f.title} onChange={e => set({ title: e.target.value })} /></Field>
      {dated && (
        <div className="grid grid-cols-2 gap-3">
          <Field label={kind === 'cruise' ? 'First day' : many ? 'Date 1' : 'Date'} optional={!organiser || !mustDate} hint={kind === 'other' ? 'Always open? Leave it empty.' : undefined}><input type="date" min={today()} className={`${field} date-field`} value={f.date} onChange={e => set({ date: e.target.value })} /></Field>
          {kind === 'cruise'
            ? <Field label="Last day" optional={!organiser}><input type="date" min={f.date || today()} className={`${field} date-field`} value={f.ends_on} onChange={e => set({ ends_on: e.target.value })} /></Field>
            : <Field label="Starts at" optional><input type="time" className={`${field} date-field`} value={f.time} onChange={e => set({ time: e.target.value })} /></Field>}
        </div>
      )}
      {canRepeat && f.date && (
        <div>
          <Field label="How often?"><select className={field} value={f.repeats} onChange={e => { set({ repeats: e.target.value }); if (e.target.value === 'dates' && !rows.length) addRow(); }}>{REPEAT.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
          {f.repeats === 'custom' && <div className="flex items-center gap-2 mt-2"><span className="text-[15px]">Every</span>
            <input aria-label="Number" inputMode="numeric" maxLength={2} className={`${field} !w-16 text-center`} value={f.every} onChange={e => set({ every: e.target.value.replace(/\D/g, '') })} />
            <select aria-label="Weeks, months or years" className={field} value={f.unit} onChange={e => set({ unit: e.target.value as Form['unit'] })}><option value="w">weeks</option><option value="m">months</option><option value="y">years</option></select></div>}
          {/[wmy]$/.test(repeats) && /^\d/.test(repeats) && <p className="text-[13px] text-muted mt-1">{repeats.endsWith('w') ? `On ${weekday(f.date)}s. We add the dates for the next 6 months.` : `Always on the ${['1st', '2nd', '3rd', '4th', 'last'][Math.ceil(+f.date.slice(8) / 7) - 1]} ${weekday(f.date)} of the month. ${repeats.endsWith('y') ? 'We add the next date too.' : 'We add the dates for the next 12 months.'}`} Does a date change? Choose different dates instead.</p>}
        </div>
      )}
      <CitySearch label={`${kind === 'cruise' ? 'Leaves from (city)' : many ? 'City for date 1' : 'City'}${organiser ? '' : ' · optional'}`} value={f} onChange={w => set(w)} />
      {dated && <Field label={kind === 'cruise' ? 'Ship' : 'Club or location'} optional hint={kind !== 'cruise' && organiser ? 'Secret location? Leave this empty.' : undefined}><input maxLength={120} className={field} value={f.venue} onChange={e => set({ venue: e.target.value })} /></Field>}
      {many && <div className="space-y-3">
        {rows.map((r, i) => (
          <fieldset key={r.id} className="rounded-card border border-sand p-4 pt-2 space-y-3">
            <legend className="sr-only">Date {i + 2}</legend>
            <div className="flex items-center justify-between"><b className="font-semibold">Date {i + 2}</b><button type="button" aria-label={`Remove date ${i + 2}`} className="w-11 h-11 -mr-3 grid place-items-center text-muted hover:text-ink" onClick={() => setRows(l => l.filter(x => x.id !== r.id))}><X size={18} /></button></div>
            <div className="grid grid-cols-2 gap-3 !mt-0">
              <Field label="Date"><input type="date" min={today()} className={`${field} date-field`} value={r.date} onChange={e => setRow(r.id, { date: e.target.value })} /></Field>
              <Field label="Starts at" optional><input type="time" className={`${field} date-field`} value={r.time} onChange={e => setRow(r.id, { time: e.target.value })} /></Field>
            </div>
            <CitySearch value={r} onChange={w => setRow(r.id, w)} />
            <Field label="Club or location" optional><input maxLength={120} className={field} value={r.venue} onChange={e => setRow(r.id, { venue: e.target.value })} /></Field>
          </fieldset>
        ))}
        {rows.length < 60 && <Btn type="button" full onClick={addRow}>+ Add a date</Btn>}
      </div>}
      {organiser && dated && kind !== 'cruise' && (
        <fieldset>
          <legend className="text-[14px] font-semibold mb-1">What kind of night is it?<span className="font-normal text-muted"> · optional</span></legend>
          <div className="space-y-2">{MOODS.map(([n, name, text]) => (
            <button key={n} type="button" aria-pressed={f.spice_level === n} onClick={() => set({ spice_level: f.spice_level === n ? 0 : n })} className={`w-full flex items-center gap-3 text-left px-3.5 py-2.5 rounded-field border ${f.spice_level === n ? 'border-2 border-focus bg-blush text-on-soft' : 'bg-paper border-sand-strong hover:bg-paper-hover'}`}>
              <span className="flex-1"><b className="block font-semibold text-[15px]">{name}</b><span className={`block text-[14px] ${f.spice_level === n ? '' : 'text-muted'}`}>{text}</span></span>
              {f.spice_level === n && <Check size={18} className="shrink-0" />}
            </button>))}</div>
        </fieldset>
      )}
      <Field label={organiser ? 'Short description' : `Why do you like this ${noun}?`} optional><textarea rows={3} maxLength={600} className={`${field} h-auto py-3`} value={f.description} onChange={e => set({ description: e.target.value })} /></Field>
      <ContactFields v={contact} set={setContact} required={organiser} me={me} />
      {error && <Problem>{error}</Problem>}
      <Btn variant="primary" full type="submit" disabled={!!busy}>{busy === 'send' ? 'Sending…' : edit ? 'Send the change' : organiser ? 'Send in' : 'Send my tip'}</Btn>
      <p className="text-[13px] text-muted text-center">Free. We check everything before it goes online.</p>
    </form>
  );
};

/* ---------- Agendalink ---------- */
const FeedForm: React.FC<{ me: Me | null; contact: Contact; setContact: (c: Contact) => void; onForm: () => void; onDone: () => void }> = ({ me, contact, setContact, onForm, onDone }) => {
  const [url, setUrl] = useState('');
  const [where, setWhere] = useState<Where>(NOWHERE);
  const [multi, setMulti] = useState(false);
  const [venue, setVenue] = useState('');
  const [found, setFound] = useState<{ count: number; noPlace: number; first: { title: string; local: string; place: string }[]; venue: string | null } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const result = useRef<HTMLDivElement>(null);
  const tz = multi ? Intl.DateTimeFormat().resolvedOptions().timeZone : tzOf(where);
  const reset = () => { setFound(null); setError(''); };
  const test = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!multi && !where.city) { setError(say(new ApiError('city'))); return; }
    setBusy(true); setError(''); setFound(null);
    try {
      const d = await api<NonNullable<typeof found>>('check_feed', { url, tz });
      if (multi && d.noPlace === d.count) throw new ApiError('no_place');
      setFound(d); setVenue(v => v || multi ? v : (d.venue || '').split(',')[0]); track('feed_tested', { found: d.count });
      requestAnimationFrame(() => result.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    } catch (err) { setError(say(err)); track('feed_tested', { found: 0, problem: (err as ApiError).code }); }
    setBusy(false);
  };
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!me && !contact.contact_email.trim()) { setError(say(new ApiError('no_email'))); return; }
    setBusy(true); setError('');
    try { await api('submit_feed', { url, ...(multi ? NOWHERE : where), multi, venue, tz, ...contact }); track('feed_submitted', {}); onDone(); } catch (err) { setError(say(err)); setBusy(false); }
  };
  return (
    <div className="space-y-4">
      <div className="rounded-card border border-sand p-4 text-[15px]">
        <h2 className="font-semibold mb-2">What works</h2>
        <ul className="space-y-1.5">
          {['The agenda page on your own website, or a calendar link (iCal, Google Calendar)', 'Open to everyone, without signing in', 'Every party has a name and a full date, as text'].map(t => <li key={t} className="flex gap-2"><Check size={17} className="shrink-0 mt-0.5 text-ok" />{t}</li>)}
          {['Instagram, Facebook or Linktree', 'A flyer, photo or PDF'].map(t => <li key={t} className="flex gap-2 text-muted"><X size={17} className="shrink-0 mt-0.5 text-rouge-text" />{t}</li>)}
        </ul>
        <p className="mt-3">No agenda online? <button type="button" className="min-h-[44px] font-semibold underline underline-offset-4" onClick={onForm}>Use the form</button> and add all your dates and cities at once.</p>
      </div>
      <form onSubmit={test} noValidate className="space-y-4">
        <Field label="Link to your agenda"><input type="url" inputMode="url" maxLength={500} placeholder="https://yourclub.com/agenda" className={field} value={url} onChange={e => { setUrl(e.target.value); setFound(null); setError(''); }} /></Field>
        <div role="group" aria-label="Where are your parties?">
          <span className="block text-[14px] font-semibold mb-1">Where are your parties?</span>
          <Segmented value={multi ? 'multi' : 'one'} onChange={v => { setMulti(v === 'multi'); reset(); }} options={[{ value: 'one', label: 'In one city' }, { value: 'multi', label: 'In different cities' }]} />
        </div>
        {multi ? <p className="text-[14px] text-muted">We read the city from your agenda, so every party needs a city or address there.</p> : <CitySearch value={where} onChange={w => { setWhere(w); reset(); }} />}
        {!found && error && <><Problem>{error}</Problem><Btn type="button" full onClick={onForm}>Use the form instead</Btn></>}
        {!found && <Btn variant="primary" full type="submit" disabled={busy || !url.trim()}>{busy ? 'Reading your agenda…' : 'Test my link'}</Btn>}
      </form>
      {found && (
        <form onSubmit={send} noValidate className="space-y-4">
          <div ref={result} className="rounded-card bg-blush text-on-soft p-4" role="status">
            <p className="font-serif t-display text-[22px] mb-1">It works! {found.count} {found.count === 1 ? 'party' : 'parties'} found</p>
            <ul className="text-[15px] space-y-0.5">{found.first.map((x, i) => <li key={i} className="flex gap-2"><span className="shrink-0 w-[92px]">{nice(x.local.slice(0, 10))}</span><span className="min-w-0 truncate">{x.title}{multi && <span className="opacity-80"> · {x.place || 'no city'}</span>}</span></li>)}</ul>
            {found.count > found.first.length && <p className="text-[14px] mt-1">and {found.count - found.first.length} more</p>}
            {multi && found.noPlace > 0 && <p className="text-[14px] mt-2 font-semibold">{found.noPlace} without a city. We can't add those.</p>}
          </div>
          <Field label="Name of your club or party" optional><input maxLength={120} className={field} value={venue} onChange={e => setVenue(e.target.value)} /></Field>
          <ContactFields v={contact} set={setContact} required me={me} />
          {error && <Problem>{error}</Problem>}
          <Btn variant="primary" full type="submit" disabled={busy}>{busy ? 'Sending…' : 'Looks right, link my agenda'}</Btn>
          <p className="text-[13px] text-muted text-center">We check it once. After that, new parties are added every Monday.</p>
        </form>
      )}
    </div>
  );
};

/* ---------- Inloggen en overzicht ---------- */
const Login: React.FC<{ note?: string; email: string }> = ({ note, email: first }) => {
  const [email, setEmail] = useState(first);
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [error, setError] = useState(note || '');
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); setState('busy'); setError('');
    try { await api('login', { email }); setState('sent'); } catch (err) { setError(say(err)); setState('idle'); }
  };
  if (state === 'sent') return <div className="py-6"><p className="font-serif t-display text-[26px] mb-2">Check your inbox 💌</p><p className="text-muted mb-5">We sent a sign-in link to {email}. It works once, for 30 minutes. Nothing there? Look in your spam folder.</p><Btn onClick={() => setState('idle')}>Use another address</Btn></div>;
  return (
    <form onSubmit={send} noValidate className="space-y-4">
      <p className="text-muted">See your parties and clicks, and change or cancel a party. You don't need a password: we send you a link.</p>
      <Field label="Email"><input type="email" autoComplete="email" maxLength={254} className={field} value={email} onChange={e => setEmail(e.target.value)} /></Field>
      {error && <Problem>{error}</Problem>}
      <Btn variant="primary" full type="submit" disabled={!email.trim() || state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Send me a link'}</Btn>
    </form>
  );
};

const Account: React.FC<{ me: Me; reload: () => Promise<void>; onAdd: () => void; onFeed: () => void; onEdit: (e: MyEvent) => void; onOut: () => void }> = ({ me, reload, onAdd, onFeed, onEdit, onOut }) => {
  const [ask, setAsk] = useState<{ title: string; text: string; yes: string; run: () => Promise<unknown> } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async () => { setBusy(true); try { await ask!.run(); await reload(); setAsk(null); } catch (e) { setError(say(e)); setAsk(null); } setBusy(false); };
  const small = 'min-h-[44px] px-2 text-[14px] font-semibold underline underline-offset-4 hover:text-rouge-text';
  return (
    <div>
      <p className="text-muted text-[14px] mb-4 break-words">{me.email} · <button type="button" className="underline underline-offset-4" onClick={onOut}>Sign out</button></p>
      <div className="grid grid-cols-2 gap-2 mb-6"><Btn variant="primary" onClick={onAdd}>+ Add a party</Btn><Btn onClick={onFeed}>Link an agenda</Btn></div>
      {error && <div className="mb-4"><Problem>{error}</Problem></div>}
      {me.waiting.length > 0 && <section className="mb-6"><h2 className="font-serif t-display text-[22px] mb-1">Sent in</h2><ul>{me.waiting.map(w => (
        <li key={w.id} className="py-2.5 border-b border-sand"><b className="font-semibold">{w.title}</b><span className="block text-[14px] text-muted">{w.status === 'pending' ? (w.change_of ? 'Change: we are checking it' : 'We are checking it') : `Not added${w.reply ? `: ${w.reply}` : ''}`}</span></li>
      ))}</ul></section>}
      {me.feeds.length > 0 && <section className="mb-6"><h2 className="font-serif t-display text-[22px] mb-1">Linked agendas</h2><ul>{me.feeds.map(x => (
        <li key={x.id} className="py-2 border-b border-sand flex items-center gap-2"><span className="flex-1 min-w-0"><span className="block truncate">{x.url.replace(/^https?:\/\/(www\.)?/, '')}</span><span className="block text-[14px] text-muted">{x.status === 'pending' ? 'We are checking it' : x.last_problem ? "We couldn't read it last time" : `${x.last_count ?? 0} parties · checked every Monday`}</span></span>
          <button type="button" className={small} onClick={() => setAsk({ title: 'Stop this link?', text: 'We no longer check this agenda. Parties that are online stay online.', yes: 'Stop', run: () => api('stop_feed', { id: x.id }) })}>Stop</button></li>
      ))}</ul></section>}
      <h2 className="font-serif t-display text-[22px] mb-1">Your parties</h2>
      {!me.events.length && <p className="text-muted py-3">Nothing online yet. Add your first party.</p>}
      <ul>{me.events.map(e => (
        <li key={e.id} className="py-2.5 border-b border-sand flex items-center gap-1 flex-wrap">
          <span className="flex-1 min-w-[180px]"><b className="font-semibold">{e.title}</b><span className="block text-[14px] text-muted">{nice(eventDay(e))}{eventTime(e) && `, ${eventTime(e)}`} · {e.city} · {e.clicks} {e.clicks === 1 ? 'click' : 'clicks'}</span></span>
          <span className="-mx-2 shrink-0">{!e.feed && <button type="button" className={small} aria-label={`Change ${e.title}`} onClick={() => onEdit(e)}>Change</button>}
            <button type="button" className={small} aria-label={`Cancel ${e.title}`} onClick={() => setAsk({ title: 'Cancel this party?', text: `${e.title} on ${nice(eventDay(e))} disappears from the agenda right away.`, yes: 'Cancel the party', run: () => api('cancel', { event: e.id }) })}>Cancel</button></span>
        </li>
      ))}</ul>
      <Sheet open={!!ask} onClose={() => setAsk(null)} title={ask?.title}>
        <p className="text-muted mb-5">{ask?.text}</p>
        <Btn variant="primary" full disabled={busy} onClick={run}>{busy ? 'One moment…' : ask?.yes}</Btn>
        <Btn full className="mt-2" onClick={() => setAsk(null)}>Keep it</Btn>
      </Sheet>
    </div>
  );
};

/* ---------- Stappen ---------- */
const TITLE: Record<Step, string> = { who: 'Add a party or place', how: 'How do you want to add it?', form: 'Tell us about it', feed: 'Link your agenda', login: 'Sign in', account: 'Your agenda', done: 'Thank you 😈' };

const AddParty: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [step, setStep] = useState<Step>(() => (finishLogin() || session() ? 'account' : new URLSearchParams(location.search).get('add') === 'organiser' ? 'how' : 'who'));
  const [organiser, setOrganiser] = useState(step !== 'who');
  const [me, setMe] = useState<Me | null>(null);
  const [edit, setEdit] = useState<MyEvent>();
  const [note, setNote] = useState('');
  const [done, setDone] = useState<'sent' | 'live' | 'feed'>('sent');
  const [contact, setContact] = useState<Contact>({ contact_name: '', contact_email: '', contact_phone: '', website: '' });
  const top = useRef<HTMLHeadingElement>(null);
  const load = async () => {
    try {
      await finishLogin();
      const d = await api<Me>('me');
      setMe(d); setContact(c => ({ ...c, contact_name: d.name || '', contact_phone: d.phone || '', contact_email: d.email }));
    } catch (e) { setMe(null); setNote(say(e)); setStep('login'); }
  };
  useEffect(() => { if (step === 'account' && !me) load() }, []);
  const go = (s: Step) => { setStep(s); setNote(''); requestAnimationFrame(() => { top.current?.focus({ preventScroll: true }); top.current?.closest('.overflow-y-auto')?.scrollTo({ top: 0 }); }); };
  const back = () => {
    if (step === 'who' || step === 'account' || step === 'done') return onClose();
    if (me) return go('account');
    go(step === 'how' || (step === 'form' && !organiser) ? 'who' : step === 'login' && !organiser ? 'who' : 'how');
  };
  const finish = (d: typeof done) => { setDone(d); setEdit(undefined); if (me) load(); go('done'); };

  return (
    <>
      <button type="button" onClick={back} className="flex items-center gap-1 h-11 -ml-1 pr-2 text-muted font-semibold hover:text-ink"><ChevronLeft size={18} strokeWidth={1.5} />{step === 'who' || step === 'account' || step === 'done' ? 'Agenda' : 'Back'}</button>
      <h1 ref={top} tabIndex={-1} className="font-serif text-[30px] leading-[1.15] t-display mb-4 !outline-none">{edit && step === 'form' ? 'Change your party' : step === 'form' && !organiser ? 'What do you recommend?' : TITLE[step]}</h1>
      {step === 'who' && <div className="space-y-3">
        <Option title="I'm the organiser" text="Put your own party, club, spa or cruise in the agenda. Free." onClick={() => { setOrganiser(true); go('how'); }} />
        <Option title="I'm a fan" text="Tell us about a place or party we're missing." onClick={() => { setOrganiser(false); go('form'); }} />
        <p className="pt-2 text-[15px] text-muted">Already have an account? <button type="button" className="min-h-[44px] underline underline-offset-4 font-semibold text-ink" onClick={() => go('login')}>Sign in</button></p>
      </div>}
      {step === 'how' && <div className="space-y-3">
        <Option icon={<PenLine size={24} strokeWidth={1.5} />} title="Fill in a form" text="One party, or a whole list of dates and cities. No website needed." onClick={() => go('form')} />
        <Option icon={<CalendarClock size={24} strokeWidth={1.5} />} title="Link your agenda" text="Is your agenda online? Send the link once. We add new parties every week." onClick={() => go('feed')} />
        <Option icon={<UserRound size={24} strokeWidth={1.5} />} title="Make an account" text="Manage all your parties yourself and see the clicks." onClick={() => go('login')} />
      </div>}
      {step === 'form' && <PartyForm key={edit?.id ?? 'new'} organiser={organiser} me={me} edit={edit} contact={contact} setContact={setContact} onDone={live => finish(live ? 'live' : 'sent')} />}
      {step === 'feed' && <FeedForm me={me} contact={contact} setContact={setContact} onForm={() => go('form')} onDone={() => finish('feed')} />}
      {step === 'login' && <Login key={note} note={note} email={contact.contact_email} />}
      {step === 'account' && (me
        ? <Account me={me} reload={load} onAdd={() => { setEdit(undefined); go('form'); }} onFeed={() => go('feed')} onEdit={e => { setEdit(e); go('form'); }} onOut={async () => { await signOut(); setMe(null); setContact({ contact_name: '', contact_email: '', contact_phone: '', website: '' }); go('who'); }} />
        : <p className="text-muted py-6">One moment…</p>)}
      {step === 'done' && <div className="pb-6">
        <p className="text-[17px] mb-5">{done === 'live' ? "It's in the agenda now." : done === 'feed' ? 'We check your link and then add your parties. After that it runs by itself.' : organiser ? "We check it first. Then it goes into the agenda, and we send you an email." : "Good tip. We'll take a look and add it if it fits."}</p>
        <div className="space-y-2">
          {me ? <Btn variant="primary" full onClick={() => go('account')}>To your parties</Btn> : <Btn variant="primary" full onClick={onClose}>Back to the agenda</Btn>}
          <Btn full onClick={() => go('form')}>Add another one</Btn>
          {organiser && !me && <Btn full onClick={() => go('login')}>Manage my parties</Btn>}
        </div>
      </div>}
    </>
  );
};

export default AddParty;
