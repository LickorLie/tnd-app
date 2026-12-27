import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, AlertCircle, ExternalLink, Heart, MapPin, ArrowRight } from 'lucide-react';
import { supabase } from '../utils/supabase';
import { track } from '../utils/analytics';
import { dealFor, Deal } from '../utils/deals';
import { Place, PlaceCtl, matchesPlace, itemDistance, formatTrip, countryName } from '../utils/geo';
import { eventDay, eventTime, dayToDate, isCurrent } from '../utils/eventTime';
import { EventRow, eventsNow, loadEvents } from '../utils/events';
import { openAdd, session } from '../utils/organiser';
import AddParty from './AddParty';
import { Btn, Chip, LEVEL_NAME, Pill, Segmented } from '../components/ui';
import PlaceChip from '../components/PlaceChip';

type View = 'agenda' | 'clubs' | 'blog' | 'partners' | 'submit' | 'add';

/* Kleine helper: rijen ophalen uit een tabel; leeg als de tabel (nog) niet bestaat */
function useRows<T>(table: string, query: (q: any) => any): T[] | null {
  const [rows, setRows] = useState<T[] | null>(null);
  useEffect(() => {
    let alive = true;
    query(supabase.from(table).select('*')).then(({ data, error }: { data: T[] | null; error: unknown }) => {
      if (!alive) return;
      if (error) console.warn(table, error);
      setRows(data || []);
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table]);
  return rows;
}

const Empty: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-muted text-[15px] py-8 text-center">{children}</p>
);

/* ---------- Agenda ---------- */
/* Hoe centraal "play" staat op een feest */
const VIBES: Record<number, { label: string; text: string }> = {
  1: { label: 'Flirty', text: 'Sexy outfits, dancing and flirting. No playroom.' },
  2: { label: 'Playful', text: 'Party first. A playroom is there if you want it.' },
  3: { label: 'Wild', text: 'Play is the main event. Playrooms are central.' },
};
const PAGE = 30;
const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const englishName = (code: string) => { try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code; } catch { return code; } };
const toISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => dayToDate(iso).toLocaleDateString('en-GB', o);

/* Aanstaande vrijdag t/m zondag; vanaf vrijdag het lopende weekend */
function weekend(): [string, string] {
  const now = new Date(), dow = (now.getDay() + 6) % 7;
  const day = (n: number) => toISO(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));
  return [day(Math.max(0, 4 - dow)), day(6 - dow)];
}

const readSaved = (): string[] => { try { const v = JSON.parse(localStorage.getItem('agenda_saved') || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };

/* Plaatsen met de meeste feesten binnen een lijst */
function topCities(rows: EventRow[]) {
  const n = new Map<string, EventRow[]>();
  rows.forEach(r => { if (r.city && r.lat != null && !/secret/i.test(r.city)) n.set(`${r.city}|${r.country}`, [...(n.get(`${r.city}|${r.country}`) || []), r]); });
  return [...n.values()].sort((a, b) => b.length - a.length).slice(0, 6).map(l => l[0]);
}

/* Dichtstbijzijnde stad met feesten (als er in de buurt niets is) */
function nearestParty(rows: EventRow[], place: Place): { city: string; km: number } | null {
  let best: { city: string; km: number } | null = null;
  for (const r of rows) { const km = itemDistance(r, place); if (r.city && km != null && (!best || km < best.km)) best = { city: r.city, km }; }
  return best;
}

const Party: React.FC<{ e: EventRow; place: Place; saved: boolean; onSave: () => void }> = ({ e, place, saved, onSave }) => {
  const km = itemDistance(e, place), v = e.spice_level || 0;
  const where = [e.venue, e.city, e.region].filter((x, i, a) => x && a.indexOf(x) === i).join(', ');
  return (
    <div className="ag-party">
      <h2>
        {e.url ? <a href={e.url} target="_blank" rel="noopener noreferrer" onClick={() => { track('event_click', { event: e.title, spice_level: v }); supabase.rpc('count_click', { p_event: e.id }).then(() => {}); }}>{e.title}</a> : e.title}
        {e.featured && <Pill className="ml-1">Featured</Pill>}
      </h2>
      <p>{[e.ends_on ? `until ${fmt(e.ends_on, { day: 'numeric', month: 'short' })}` : eventTime(e), where].filter(Boolean).join(' · ')}</p>
      {km !== null && <p className="ag-km">{formatTrip(km)}</p>}
      {VIBES[v] && <p className="ag-vibe">{[1, 2, 3].map(n => <i key={n} className={n <= v ? 'on' : ''} />)} {VIBES[v].label}</p>}
      <button type="button" className="ag-save" aria-pressed={saved} aria-label={`Save ${e.title}`} onClick={onSave}><Heart size={19} strokeWidth={1.7} aria-hidden="true" /></button>
    </div>
  );
};

/* Wisselen tussen feesten en clubs, boven de filters */
const Switch: React.FC<{ on: 'agenda' | 'clubs'; onView: (v: View) => void }> = ({ on, onView }) => (
  <nav className="ag-switch" aria-label="Parties or clubs">
    {([['agenda', 'Parties', '/adult-party-lifestyle-agenda/'], ['clubs', 'Clubs & saunas', '/clubs/']] as const).map(([v, label, href]) => (
      <a key={v} href={href} aria-current={on === v ? 'page' : undefined}
        onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (on !== v) onView(v); }}>{label}</a>
    ))}
  </nav>
);

type When = 'all' | 'weekend' | 'date' | 'saved';

const Parties: React.FC<{ place: Place; onPlace: (p: Place) => void; ctl?: PlaceCtl; onView: (v: View, post?: string) => void }> = ({ place, onPlace, ctl, onView }) => {
  const [allRows, setAllRows] = useState<EventRow[] | null>(eventsNow);
  const [failed, setFailed] = useState(false);
  const load = () => { setFailed(false); loadEvents().then(r => { if (r) setAllRows(r); else setFailed(true); }); };
  useEffect(load, []);
  // Op datum ter plaatse sorteren, zodat de dagen kloppen over tijdzones heen
  const rows = useMemo(() => (allRows || []).filter(r => isCurrent(r)).map(r => ({ r, day: eventDay(r) })).sort((a, b) => a.day.localeCompare(b.day) || a.r.starts_at.localeCompare(b.r.starts_at)), [allRows]);
  const [when, setWhen] = useState<When>('all');
  const [date, setDate] = useState('');
  const [vibe, setVibe] = useState(0);
  const [shown, setShown] = useState(PAGE);
  const [saved, setSaved] = useState<string[]>(readSaved);
  const [outfit, setOutfit] = useState<Deal | null>(null);
  const partners = useRows<PartnerRow>('partners', q => q.eq('active', true).order('sort'));
  const cols = useRef<HTMLDivElement>(null), list = useRef<HTMLDivElement>(null);
  useEffect(() => { dealFor('party').then(setOutfit); }, []);
  useEffect(() => { setShown(PAGE); }, [place, when, date, vibe]);

  const [from, to] = weekend();
  const inPlace = rows.filter(x => matchesPlace(x.r, place));
  const savedCount = rows.filter(x => saved.includes(x.r.id)).length;
  const hits = (when === 'saved' ? rows.filter(x => saved.includes(x.r.id)) : inPlace.filter(x => (when === 'weekend' ? x.day >= from && x.day <= to : when === 'date' ? x.day === date : true)))
    .filter(x => !vibe || x.r.spice_level === vibe);
  const page = hits.slice(0, shown);
  const days = [...new Set(page.map(x => x.day))];
  const filtered = when !== 'all' || vibe !== 0;

  // Na een filter staat het begin van de lijst weer in beeld
  const toTop = () => requestAnimationFrame(() => {
    const el = cols.current, box = el?.closest('.ag') as HTMLElement | null;
    if (!el || !box) return;
    const y = el.offsetTop - box.offsetTop - 64;
    if (box.scrollTop > y) box.scrollTo({ top: y });
  });
  const pickWhen = (w: When, d = '') => { setWhen(w); setDate(d); track('agenda_date_filter', { date: d || w }); toTop(); };
  const pickVibe = (n: number) => { const v = vibe === n ? 0 : n; setVibe(v); track('agenda_spice_filter', { level: v }); toTop(); };
  const clear = () => { setWhen('all'); setDate(''); setVibe(0); };
  const toggleSave = (id: string) => {
    const next = saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id];
    setSaved(next);
    try { localStorage.setItem('agenda_saved', JSON.stringify(next)); } catch { /* ignore */ }
  };
  const choosePlace = (p: Place) => { onPlace(p); if (when === 'saved') clear(); };
  const more = () => {
    const n = list.current?.querySelectorAll('.ag-party').length || 0;
    setShown(s => s + PAGE);
    requestAnimationFrame(() => (list.current?.querySelectorAll('.ag-party')[n]?.querySelector('a,button') as HTMLElement | null)?.focus({ preventScroll: true }));
  };

  const chip = (label: string, on: boolean, click: () => void) => <button key={label} type="button" className={`ag-chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={click}>{label}</button>;
  const near = place.lat != null ? nearestParty(rows.map(x => x.r), place) : null;
  const uniq = (l: (string | null)[]) => [...new Set(l.filter(Boolean) as string[])];
  const regions = place.country ? uniq(rows.filter(x => x.r.country === place.country).map(x => x.r.region)).sort() : [];
  const browse = regions.length > 1
    ? regions.map(r => ({ label: r.replace(' (BE)', ''), href: `/party-agenda/${slug(r)}/` }))
    : uniq(rows.map(x => x.r.country)).map(c => ({ label: englishName(c), href: `/party-agenda/${slug(englishName(c))}/` })).sort((a, b) => a.label.localeCompare(b.label));
  const inApp = (v: View, post?: string) => (e: React.MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); onView(v, post); };

  return (
    <>
      <header className="ag-top"><div className="ag-wrap">
        <h1>Adult Party Lifestyle Agenda</h1>
        <p className="ag-lead">Swingers parties, clubs and kinky nights near you. {rows.length ? `${rows.length} upcoming parties, refreshed` : 'Refreshed'} every Monday.</p>
        <div className="ag-where flex items-start flex-wrap gap-x-2"><PlaceChip place={place} onChange={choosePlace} ctl={ctl} onResetExtra={clear} /><button type="button" className="ag-chip ag-add" onClick={() => onView('add')}>{session() ? 'Your parties' : '+ Add a party'}</button></div>
        <Switch on="agenda" onView={onView} />
      </div></header>
      <div className="ag-bar" role="group" aria-label="Filters"><div className="ag-wrap">
        {chip('All dates', when === 'all', () => pickWhen('all'))}
        {chip('This weekend', when === 'weekend', () => pickWhen('weekend'))}
        <span className={`ag-chip ${when === 'date' ? 'on' : ''}`}>
          {when === 'date' ? fmt(date, { day: 'numeric', month: 'short' }) : 'Pick a date'}
          <input type="date" aria-label="Pick a date" min={toISO(new Date())} value={date}
            onClick={e => { try { e.currentTarget.showPicker(); } catch { /* opent dan vanzelf */ } }}
            onChange={e => pickWhen(e.target.value ? 'date' : 'all', e.target.value)} />
        </span>
        {chip(savedCount ? `Saved ${savedCount}` : 'Saved', when === 'saved', () => pickWhen('saved'))}
        <span className="ag-sep" />
        {[1, 2, 3].map(n => chip(VIBES[n].label, vibe === n, () => pickVibe(n)))}
      </div></div>
      <div className="ag-wrap ag-cols" ref={cols}>
        <section aria-label="Parties">
          <div className="ag-sum">
            <span role="status">{allRows ? <>{hits.length} {hits.length === 1 ? 'party' : 'parties'}{when === 'saved' && ' saved'}{vibe > 0 && <> · {VIBES[vibe].text} Our estimate.</>}</> : failed ? '' : 'Loading…'}</span>
            {filtered && <button type="button" className="ag-txt" onClick={clear}>Clear filters</button>}
          </div>
          {failed && <div className="py-6"><p className="text-muted mb-3">Couldn't load the parties. Check your connection.</p><Btn onClick={load}>Try again</Btn></div>}
          <div ref={list}>
            {days.map(d => (
              <div className="ag-day" key={d}>
                <div className="ag-date"><small>{fmt(d, { weekday: 'short' })}</small><b>{fmt(d, { day: 'numeric' })}</b><small>{fmt(d, { month: 'short' })}</small></div>
                <div>{page.filter(x => x.day === d).map(({ r }) => <Party key={r.id} e={r} place={place} saved={saved.includes(r.id)} onSave={() => toggleSave(r.id)} />)}</div>
              </div>
            ))}
          </div>
          {allRows && !hits.length && (
            <div className="py-6">
              <p className="text-muted mb-3">{when === 'saved' ? 'Nothing saved yet. Tap a heart to keep a party here.' : filtered ? 'No parties match this. Clear the filters or choose another place.' : 'No parties here yet.'}</p>
              {when !== 'saved' && !filtered && <>
                {near && <p className="mb-3">Nearest parties: <b>{near.city}</b> · {formatTrip(near.km)}</p>}
                <Btn onClick={() => onPlace({ country: '', region: '' })}>Show all {rows.length} parties</Btn>
              </>}
            </div>
          )}
          {allRows && when !== 'saved' && hits.length <= shown && <p className="pt-5 text-muted">Missing a party or place? <button type="button" className="min-h-[44px] font-semibold text-ink underline underline-offset-4" onClick={() => onView('add')}>Tell us</button></p>}
          {hits.length > shown && <button type="button" className="ag-more" onClick={more}>Show more parties</button>}
          {outfit && hits.length > 0 && (
            <a href={outfit.link} target="_blank" rel="noopener noreferrer sponsored"
              onClick={() => track('sponsor_click', { placement: 'agenda_outfit', sponsor: String(outfit.brand || outfit.title) })}
              className="mt-4 flex items-center gap-3 p-3 rounded-card bg-paper border border-sand hover:bg-paper-hover">
              {outfit.image && !/logo/i.test(outfit.image) && <img src={outfit.image} alt="" className="w-14 h-14 rounded-btn object-cover shrink-0" />}
              <span className="flex-1 min-w-0 text-[14px]"><span className="text-[12px] font-semibold text-muted">Ad{outfit.brand ? ` · ${outfit.brand}` : ''}</span><br /><b>Need an outfit for the party?</b> {outfit.perk && <span className="text-muted">{outfit.perk}</span>}</span>
              <ArrowRight size={16} className="text-muted shrink-0" />
            </a>
          )}
        </section>
        <aside className="ag-side" aria-label="More for your night out">
          {rows.length > 0 && <div className="ag-box"><h2>Popular places</h2><div className="ag-links">
            {topCities((place.country ? rows.filter(x => x.r.country === place.country) : rows).map(x => x.r)).map(c => (
              <button key={c.city} type="button" className="ag-chip" onClick={() => { clear(); onPlace({ country: c.country || '', region: '', city: c.city!, lat: c.lat!, lng: c.lng!, radius: 25 }); cols.current?.closest('.ag')?.scrollTo({ top: 0 }); }}>{c.city}</button>
            ))}
          </div></div>}
          <div className="ag-box"><h2>Do you host parties?</h2><p>Put them in the agenda. It's free.</p><button type="button" className="ag-link" onClick={() => onView('add')}>Add your party</button></div>
          <div className="ag-box"><h2>First time?</h2><p>Your first swingers party: 7 things to know.</p><div className="ag-links"><a className="ag-link" href="/blog/your-first-swingers-party-7-things-to-know/" onClick={inApp('blog', 'first swingers party')}>Read the guide</a><a className="ag-link" href="/blog/" onClick={inApp('blog')}>All stories</a></div></div>
          <Poll />
          <div className="ag-box"><h2>Got a good dare?</h2><p>Send in your own card for the game.</p><button type="button" className="ag-link" onClick={() => onView('submit')}>Write a card</button></div>
          {!!partners?.some(p => matchesPlace(p, place)) && <div className="ag-box"><h2>Partners</h2><p>Apps and communities we like.</p><button type="button" className="ag-link" onClick={() => onView('partners')}>See partners</button></div>}
          {browse.length > 0 && <nav className="ag-box" aria-label="Browse the agenda"><h2>{regions.length > 1 ? 'By region' : 'By country'}</h2><div className="ag-links">
            {browse.map(b => <a key={b.href} className="ag-link" href={b.href}>{b.label}</a>)}
          </div></nav>}
        </aside>
      </div>
      <p className="ag-wrap ag-foot pb-8">18+ only. Details come from the organisers. Always check date, entry rules and dress code with them before you go.</p>
    </>
  );
};

/* ---------- Vraag van de week ---------- */
type PollRow = { id: string; question: string; options: string[] };

const Poll: React.FC = () => {
  const rows = useRows<PollRow>('polls', q => q.eq('active', true).lte('starts_at', new Date().toISOString()).order('starts_at', { ascending: false }).limit(1));
  const poll = rows?.[0];
  const key = poll ? `poll_${poll.id}` : '';
  const [voted, setVoted] = useState<number | null>(null);
  const [results, setResults] = useState<number[] | null>(null);

  useEffect(() => {
    if (!poll) return;
    try { const v = localStorage.getItem(key); if (v !== null) setVoted(Number(v)); } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poll?.id]);

  const loadResults = async (p: PollRow) => {
    const { data } = await supabase.rpc('poll_results', { p_poll: p.id });
    setResults(p.options.map((_, i) => Number((data || []).find((r: { option_index: number; votes: number }) => r.option_index === i)?.votes || 0)));
  };

  // Uitslag laden als je al eerder had gestemd
  useEffect(() => {
    if (poll && voted !== null && results === null) loadResults(poll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poll?.id, voted]);

  if (!poll) return null;

  const vote = async (i: number) => {
    setVoted(i);
    try { localStorage.setItem(key, String(i)); } catch { /* ignore */ }
    track('poll_vote', { poll: poll.question });
    // Eerst de stem opslaan, dan pas de uitslag ophalen (anders telt je eigen stem niet mee)
    await supabase.from('poll_votes').insert({ poll_id: poll.id, option_index: i });
    await loadResults(poll);
  };
  const total = results?.reduce((a, b) => a + b, 0) || 0;

  return (
    <div className="ag-box">
      <h2>{poll.question}</h2>
      <p>Question of the week</p>
      <div className="grid gap-2">
        {poll.options.map((o, i) => {
          const pct = total ? Math.round(((results?.[i] || 0) / total) * 100) : 0;
          return voted === null ? (
            <button key={i} type="button" className="ag-link" onClick={() => vote(i)}>{o}</button>
          ) : (
            <div key={i} className={`ag-link relative overflow-hidden ${voted === i ? '!border-rouge-text' : ''}`}>
              <span className="absolute inset-y-0 left-0 bg-blush transition-all duration-700" style={{ width: `${pct}%` }} />
              <span className="relative flex-1">{o}{voted === i && <span className="text-ok"> ✓</span>}</span>
              <span className="relative text-[13px]">{results ? `${pct}%` : ''}</span>
            </div>
          );
        })}
      </div>
      <p role="status" className="!mb-0 mt-2 empty:hidden">{voted !== null && 'Thanks! Votes are anonymous.'}</p>
    </div>
  );
};

/* ---------- Clubs & plekken ---------- */
type PlaceRow = { id: string; name: string; city: string | null; country: string | null; region: string | null; category: string | null; url: string | null; description: string | null; featured: boolean; lat: number | null; lng: number | null };

const Clubs: React.FC<{ place: Place }> = ({ place }) => {
  const rows = useRows<PlaceRow>('places', q => q.eq('active', true).order('featured', { ascending: false }).order('name'));
  if (!rows) return <Empty>Loading…</Empty>;
  const near = place.lat != null;
  const list = rows.filter(r => matchesPlace(r, place));
  if (!list.length) return <Empty>{near ? 'No clubs within this distance yet. Try a bigger radius 📍' : 'Clubs and places in your region are coming soon 📍'}</Empty>;
  // Met plaats: dichtstbijzijnde eerst. Zonder plaats: per land en regio gegroepeerd.
  const sorted = near
    ? [...list].sort((a, b) => (itemDistance(a, place) ?? 1e9) - (itemDistance(b, place) ?? 1e9))
    : [...list].sort((a, b) => (a.country || '').localeCompare(b.country || '') || (a.region || '').localeCompare(b.region || '') || a.name.localeCompare(b.name));
  return (
    <ul className="space-y-3">
      {sorted.map((p, i) => (
        <li key={p.id}>
          {!near && (i === 0 || sorted[i - 1].region !== p.region || sorted[i - 1].country !== p.country) && (
            <p className="text-[12px] font-bold tracking-[0.12em] uppercase text-rouge-text mt-5 mb-2 first:mt-0">{[p.region, (!place.country || !p.region) && p.country && countryName(p.country)].filter(Boolean).join(' · ') || 'Other'}</p>
          )}
          <a href={p.url || undefined} target="_blank" rel="noopener noreferrer" onClick={() => track('place_click', { place: p.name })}
            className="block bg-paper border border-sand rounded-card p-4 hover:bg-paper-hover hover:border-sand-strong active:scale-[0.99] transition duration-[120ms]">
            <div className="flex items-start justify-between gap-2">
              <span className="font-serif text-[20px] font-[550] leading-[1.2]">{p.name}</span>
              {p.featured && <Pill tone="sand">Partner</Pill>}
            </div>
            <div className="text-[13px] text-muted flex items-center gap-1 mt-0.5"><MapPin size={13} strokeWidth={1.5} />{[p.city, p.category].filter(Boolean).join(' · ')}</div>
            {itemDistance(p, place) !== null && <div className="text-[13px] font-semibold text-rouge-text mt-0.5">{formatTrip(itemDistance(p, place)!)}</div>}
            {p.description && <p className="text-[15px] mt-2">{p.description}</p>}
          </a>
        </li>
      ))}
    </ul>
  );
};

/* ---------- Blog ---------- */
type PostRow = { id: string; title: string; excerpt: string | null; body: string; image_url: string | null; published_at: string; country: string | null };

const Blog: React.FC<{ place: Place; post?: string }> = ({ place, post }) => {
  const rows = useRows<PostRow>('posts', q => q.eq('status', 'published').order('published_at', { ascending: false }));
  const [open, setOpen] = useState<PostRow | null>(null);
  useEffect(() => { if (post && rows) setOpen(rows.find(r => r.title.toLowerCase().includes(post)) || null); }, [post, rows]);
  if (!rows) return <Empty>Loading…</Empty>;
  if (open) {
    return (
      <article>
        <button onClick={() => setOpen(null)} className="flex items-center gap-1 text-muted text-[15px] mb-3 hover:text-ink"><ChevronLeft size={18} strokeWidth={1.5} />Blog</button>
        {open.image_url && <img src={open.image_url} alt="" className="w-full rounded-card mb-4 aspect-[16/9] object-cover" />}
        <h2 className="font-serif text-[30px] leading-[1.15] t-display mb-2">{open.title}</h2>
        <p className="text-[13px] text-muted mb-5">{new Date(open.published_at).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <div className="text-[17px] leading-[1.6] whitespace-pre-line">{open.body}</div>
      </article>
    );
  }
  const list = rows.filter(r => matchesPlace(r, place));
  if (!list.length) return <Empty>Stories and tips are coming soon 🧠</Empty>;
  return (
    <ul className="space-y-3">
      {list.map(p => (
        <li key={p.id}>
          <button onClick={() => { setOpen(p); track('post_open', { post: p.title }); }} className="w-full text-left bg-paper border border-sand rounded-card overflow-hidden hover:bg-paper-hover hover:border-sand-strong active:scale-[0.99] transition duration-[120ms]">
            {p.image_url && <img src={p.image_url} alt="" className="w-full aspect-[16/9] object-cover bg-blush" />}
            <div className="p-4">
              <span className="font-serif text-[20px] font-[550] leading-[1.2] block">{p.title}</span>
              {p.excerpt && <span className="text-[15px] text-muted block mt-1">{p.excerpt}</span>}
            </div>
          </button>
        </li>
      ))}
    </ul>
  );
};

/* ---------- Partners (affiliate) ---------- */
type PartnerRow = { id: string; name: string; description: string | null; url: string; category: string | null; country: string | null; region: string | null; label: string | null; image_url: string | null };

const Partners: React.FC<{ place: Place }> = ({ place }) => {
  const rows = useRows<PartnerRow>('partners', q => q.eq('active', true).order('sort'));
  if (!rows) return <Empty>Loading…</Empty>;
  const list = rows.filter(r => matchesPlace(r, place));
  if (!list.length) return <Empty>Partner apps and communities are coming soon 🦄</Empty>;
  return (
    <ul className="space-y-3">
      {list.map(p => (
        <li key={p.id}>
          <a href={p.url} target="_blank" rel="noopener noreferrer sponsored" onClick={() => track('partner_click', { partner: p.name })}
            className="flex gap-4 items-center bg-paper border border-sand rounded-card p-4 hover:bg-paper-hover hover:border-sand-strong active:scale-[0.99] transition duration-[120ms]">
            {p.image_url ? <img src={p.image_url} alt="" className="w-14 h-14 rounded-btn object-cover shrink-0" /> : <span className="w-14 h-14 rounded-btn bg-blush shrink-0" />}
            <div className="flex-1 min-w-0">
              <Pill className="mb-1">{p.label === 'partner' ? 'Partner' : 'Affiliate'}</Pill>
              <div className="font-semibold">{p.name}</div>
              {p.description && <div className="text-[13px] text-muted">{p.description}</div>}
            </div>
            <ExternalLink size={16} strokeWidth={1.5} className="text-muted shrink-0" />
          </a>
        </li>
      ))}
    </ul>
  );
};

/* ---------- Kaart insturen ---------- */
const SubmitCard: React.FC = () => {
  const [type, setType] = useState<'truth' | 'dare'>('dare');
  const [level, setLevel] = useState<'Sweet' | 'Hot' | 'Sexy' | 'Spicy' | 'WetnWild'>('Sexy');
  const [text, setText] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim().length < 10) return;
    setState('sending');
    const { error } = await supabase.from('card_submissions').insert({ theme: '🍍', type, level, question: text.trim() });
    if (error) { setState('error'); return; }
    track('card_submitted', { type, level });
    setState('done');
    setText('');
  };

  if (state === 'done') {
    return (
      <div className="text-center py-8">
        <p className="font-serif t-display text-[28px] mb-2">Thank you <span className="text-ok">😈</span></p>
        <p className="text-muted mb-5">We check every card before it goes into the game.</p>
        <Btn onClick={() => setState('idle')}>Send another one</Btn>
      </div>
    );
  }
  return (
    <form onSubmit={send} className="space-y-3">
      <h2 className="font-serif text-[28px] leading-tight t-display">Send in your own card ✍️</h2>
      <Segmented value={type} onChange={setType} options={[{ value: 'truth', label: 'Truth' }, { value: 'dare', label: 'Dare' }]} />
      <div className="flex flex-wrap gap-2">
        {(['Sweet', 'Hot', 'Sexy', 'Spicy', 'WetnWild'] as const).map(l => (
          <Chip key={l} active={level === l} onClick={() => setLevel(l)}>
            {LEVEL_NAME[l === 'WetnWild' ? 'Wet & Wild' : l]}
          </Chip>
        ))}
      </div>
      <textarea value={text} onChange={e => setText(e.target.value)} maxLength={300} rows={4} aria-label="Your question or dare" placeholder="Your question or dare… use [partner] for another player"
        className="w-full p-3.5 rounded-field bg-paper border border-sand-strong placeholder:text-muted outline-none hover:border-muted focus:border-2 focus:border-focus" />
      <p className="text-[13px] text-muted">We check every card before it goes into the game 🫣 Don't include names or personal details.</p>
      {state === 'error' && <p className="flex items-center gap-1 text-[13px] text-rouge-text"><AlertCircle size={14} />Something went wrong. Please try again later.</p>}
      <Btn variant="primary" full type="submit" disabled={text.trim().length < 10 || state === 'sending'}>Send in</Btn>
    </form>
  );
};

/* ---------- Scherm ---------- */
const TITLES: Record<Exclude<View, 'agenda' | 'add' | 'clubs'>, string> = { blog: 'Stories and tips', partners: 'Partners', submit: 'Your card' };

const Agenda: React.FC<{ place: Place; onPlace: (p: Place) => void; ctl?: PlaceCtl }> = ({ place, onPlace, ctl }) => {
  const [view, setView] = useState<View>(openAdd ? 'add' : 'agenda');
  const [post, setPost] = useState<string>();
  if (view === 'agenda') return <div className="ag h-full overflow-y-auto"><Parties place={place} onPlace={onPlace} ctl={ctl} onView={(v, p) => { setPost(p); setView(v); track('agenda_view', { view: v }); }} /></div>;
  if (view === 'clubs') return (
    <div key="clubs" className="ag h-full overflow-y-auto">
      <header className="ag-top"><div className="ag-wrap">
        <h1>Clubs & saunas</h1>
        <p className="ag-lead">See what each club is like and where to find it.</p>
        <div className="ag-where"><PlaceChip place={place} onChange={onPlace} ctl={ctl} cta="Show results" /></div>
        <Switch on="clubs" onView={v => { setView(v); track('agenda_view', { view: v }); }} />
      </div></header>
      <div className="ag-wrap pt-4 pb-8">
        <Clubs place={place} />
        <p className="mt-6 text-center text-muted">Missing a club? <button type="button" className="min-h-[44px] font-semibold text-ink underline underline-offset-4" onClick={() => setView('add')}>Tell us</button></p>
      </div>
    </div>
  );
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-2xl px-5 sm:px-6 pt-4 pb-8">
        {view === 'add' ? <AddParty onClose={() => setView('agenda')} /> : <>
        <button type="button" onClick={() => setView('agenda')} className="flex items-center gap-1 h-11 -ml-1 pr-2 text-muted font-semibold hover:text-ink"><ChevronLeft size={18} strokeWidth={1.5} />Agenda</button>
        <h1 className="font-serif text-[30px] leading-[1.15] t-display mb-4">{TITLES[view]}</h1>
        {view !== 'submit' && <PlaceChip place={place} onChange={onPlace} ctl={ctl} cta="Show results" />}
        {view === 'blog' && <Blog place={place} post={post} />}
        {view === 'partners' && <Partners place={place} />}
        {view === 'submit' && <SubmitCard />}
        </>}
      </div>
    </div>
  );
};

export default Agenda;
