import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, AlertCircle, ExternalLink, MapPin, ArrowRight } from 'lucide-react';
import { supabase } from '../utils/supabase';
import { track } from '../utils/analytics';
import { dealFor, Deal } from '../utils/deals';
import { Place, PlaceCtl, matchesPlace, itemDistance, formatTrip, countryName } from '../utils/geo';
import { eventDay, eventTime, dayToDate, isCurrent } from '../utils/eventTime';
import { Btn, Chip, Pill, Segmented, ScreenTitle } from '../components/ui';
import PlaceChip from '../components/PlaceChip';

type Section = 'agenda' | 'poll' | 'clubs' | 'blog' | 'partners' | 'submit';
const SECTIONS: { id: Section; label: string }[] = [
  { id: 'agenda', label: 'Agenda' },
  { id: 'poll', label: 'Poll' },
  { id: 'clubs', label: 'Clubs' },
  { id: 'blog', label: 'Blog' },
  { id: 'partners', label: 'Partners' },
  { id: 'submit', label: 'Your card' },
];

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
type EventRow = { id: string; title: string; starts_at: string; city: string | null; country: string | null; region: string | null; venue: string | null; category: string | null; url: string | null; featured: boolean; lat: number | null; lng: number | null; spice_level?: number | null; description?: string | null; image_url?: string | null };

/* Spice-schaal: hoe centraal "play" staat op een feest */
const SPICE: Record<1 | 2 | 3, { label: string; text: string }> = {
  1: { label: 'Flirty', text: 'Sexy outfits, dancing and flirting. No playroom.' },
  2: { label: 'Playful', text: 'Party first. A playroom is there if you want it.' },
  3: { label: 'Wild', text: 'Play is the main event. Playrooms are central.' },
};
const chillies = (n: number) => '🌶️'.repeat(n);
const spiceOf = (e: EventRow): 1 | 2 | 3 | null => (e.spice_level === 1 || e.spice_level === 2 || e.spice_level === 3 ? e.spice_level : null);

/* Lokale ISO-datum (geen tijdzone-verschuiving zoals toISOString) */
const toISODate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* Klein kalender-popover om op een specifieke dag te filteren */
const DatePicker: React.FC<{ eventDates: Set<string>; selected: string | null; onSelect: (iso: string | null) => void }> = ({ eventDates, selected, onSelect }) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btnRef = React.useRef<HTMLDivElement>(null);
  const [month, setMonth] = useState(() => { const d = selected ? dayToDate(selected) : new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const startOffset = (first.getDay() + 6) % 7; // maandag = 0
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [...Array(startOffset).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))];
  const label = selected ? dayToDate(selected).toLocaleDateString('en', { day: 'numeric', month: 'short' }) : null;
  const toggle = () => {
    if (!open && btnRef.current) { const r = btnRef.current.getBoundingClientRect(); setPos({ top: r.bottom + 6, left: r.left }); }
    setOpen(o => !o);
  };
  return (
    <div className="relative shrink-0" ref={btnRef}>
      <Chip active={!!selected} onClick={toggle} className="whitespace-nowrap">📅 {label || 'Pick a date'}</Chip>
      {selected && <button aria-label="Clear date" onClick={() => onSelect(null)} className="ml-1 text-muted hover:text-ink">✕</button>}
      {open && pos && createPortal(
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="fixed z-40 bg-paper border border-sand rounded-card shadow-lg p-3 w-[260px]" style={{ top: pos.top, left: pos.left }}>
            <div className="flex items-center justify-between mb-2">
              <button onClick={() => setMonth(m => new Date(m.getFullYear(), m.getMonth() - 1, 1))} className="px-2 py-1 text-muted hover:text-ink">‹</button>
              <b className="text-[13px]">{month.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</b>
              <button onClick={() => setMonth(m => new Date(m.getFullYear(), m.getMonth() + 1, 1))} className="px-2 py-1 text-muted hover:text-ink">›</button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-muted mb-1">
              {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => <span key={d}>{d}</span>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {cells.map((d, i) => {
                if (!d) return <span key={i} />;
                const iso = toISODate(d);
                const has = eventDates.has(iso);
                const isSelected = selected === iso;
                return (
                  <button
                    key={i}
                    disabled={!has}
                    onClick={() => { onSelect(iso); setOpen(false); }}
                    className={`relative aspect-square rounded-full text-[12px] flex items-center justify-center ${isSelected ? 'bg-ink text-cream' : has ? 'hover:bg-paper-hover text-ink font-semibold' : 'text-muted/40 cursor-default'}`}
                  >
                    {d.getDate()}
                    {has && !isSelected && <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-rouge-text" />}
                  </button>
                );
              })}
            </div>
          </div>
        </>,
        document.body
      )}
    </div>
  );
};

/* Dichtstbijzijnde stad met feesten (als er in de buurt niets is) */
function nearestParty(rows: EventRow[], place: Place): { city: string; km: number | null } | null {
  const withCity = rows.filter(r => r.city);
  if (!withCity.length) return null;
  if (place.lat != null && place.lng != null) {
    let best: { city: string; km: number } | null = null;
    for (const r of withCity) { const km = itemDistance(r, place); if (km != null && (!best || km < best.km)) best = { city: r.city as string, km }; }
    return best;
  }
  const same = withCity.find(r => r.country === place.country);
  return same ? { city: same.city as string, km: null } : null;
}

const Agenda: React.FC<{ place: Place; onPlace: (p: Place) => void; ctl?: PlaceCtl }> = ({ place, onPlace, ctl }) => {
  const allRows = useRows<EventRow>('events', q => q.eq('active', true).gte('starts_at', new Date(Date.now() - 26 * 36e5).toISOString()).order('starts_at'));
  // Op datum ter plaatse sorteren, zodat de maandkoppen kloppen over tijdzones heen
  const rows = useMemo(() => allRows && allRows.filter(r => isCurrent(r)).sort((a, b) => eventDay(a).localeCompare(eventDay(b)) || a.starts_at.localeCompare(b.starts_at)), [allRows]);
  const [spice, setSpice] = useState<0 | 1 | 2 | 3>(0);
  const [dateFilter, setDateFilter] = useState<string | null>(null);
  const [outfit, setOutfit] = useState<Deal | null>(null);
  useEffect(() => { dealFor('party').then(setOutfit); }, []);
  if (!rows) return <><PlaceChip place={place} onChange={onPlace} ctl={ctl} /><Empty>Loading…</Empty></>;
  const inPlace = rows.filter(r => matchesPlace(r, place));
  const hasSpice = inPlace.some(r => spiceOf(r) !== null);
  const bySpice = spice ? inPlace.filter(r => spiceOf(r) === spice) : inPlace;
  const eventDates = new Set(bySpice.map(r => eventDay(r)));
  const list = dateFilter ? bySpice.filter(r => eventDay(r) === dateFilter) : bySpice;
  const near = place.lat != null;
  const pick = (n: 0 | 1 | 2 | 3) => { setSpice(n); track('agenda_spice_filter', { level: n }); };
  const pickDate = (iso: string | null) => { setDateFilter(iso); track('agenda_date_filter', { date: iso ?? '' }); };
  return (
    <>
      <PlaceChip place={place} onChange={onPlace} ctl={ctl} count={list.length} extraActive={spice !== 0 || !!dateFilter} onResetExtra={() => { setSpice(0); setDateFilter(null); }} />
      <div className="sticky top-0 z-20 bg-paper/95 backdrop-blur-sm flex items-center gap-2 overflow-x-auto -mx-5 px-5 pt-1 pb-1 [scrollbar-width:none]" role="group" aria-label="Filters">
        <DatePicker eventDates={eventDates} selected={dateFilter} onSelect={pickDate} />
        {hasSpice && (
          <>
            <Chip active={spice === 0} onClick={() => pick(0)} className="whitespace-nowrap">All</Chip>
            {([1, 2, 3] as const).map(n => (
              <Chip key={n} active={spice === n} onClick={() => pick(n)} className="whitespace-nowrap">{chillies(n)} {SPICE[n].label}</Chip>
            ))}
          </>
        )}
      </div>
      {hasSpice && (
        /* Uitleg verschijnt vanzelf bij de gekozen stand */
        <p className="text-[13px] text-muted mt-1.5 mb-3 min-h-[1.25rem]">
          {spice ? <><b className="text-ink">{chillies(spice)} {SPICE[spice].label}:</b> {SPICE[spice].text} <span className="opacity-80">Our estimate, check the house rules.</span></> : 'How wild? Tap a 🌶️ level to filter and see what it means.'}
        </p>
      )}
      {!list.length ? (
        <>
          <Empty>{dateFilter ? 'No parties on this date here yet 📅' : spice ? 'No parties at this spice level here yet 🌶️' : near ? 'No parties near you yet. Try a bigger radius 📍' : 'No parties in your region yet. Check back soon 📅'}</Empty>
          {!spice && !dateFilter && (() => {
            const n = nearestParty(rows, place);
            return (
              <div className="text-center text-[14px] -mt-4 pb-6">
                {n && <p className="mb-3">Nearest parties: <b>{n.city}</b>{n.km != null && ` · ${formatTrip(n.km)}`}</p>}
                <Btn onClick={() => onPlace({ country: '', region: '' })}>🌍 Show all {rows.length} parties</Btn>
              </div>
            );
          })()}
        </>
      ) : (
        <ul className="divide-y divide-sand">
          {list.map((e, i) => {
            const km = itemDistance(e, place);
            const d = dayToDate(eventDay(e));
            const time = eventTime(e);
            const lvl = spiceOf(e);
            const monthLabel = d.toLocaleDateString('en', { month: 'long', year: 'numeric' });
            const prevMonthLabel = i > 0 ? dayToDate(eventDay(list[i - 1])).toLocaleDateString('en', { month: 'long', year: 'numeric' }) : null;
            const showMonth = monthLabel !== prevMonthLabel;
            return (
              <React.Fragment key={e.id}>
                {showMonth && (
                  <li className="sticky top-14 z-10 -mx-2 px-2 py-1.5 bg-paper/95 backdrop-blur-sm text-[12px] font-semibold uppercase tracking-wide text-rouge-text">
                    {monthLabel}
                  </li>
                )}
                <li>
                <a
                  href={e.url || undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => track('event_click', { event: e.title, spice_level: lvl ?? 0 })}
                  className="flex gap-4 py-3.5 -mx-2 px-2 rounded-field hover:bg-paper-hover transition duration-[120ms]"
                >
                  <div className="w-12 text-center font-serif leading-none shrink-0">
                    <small className="block text-[11px] uppercase text-muted font-sans mb-0.5">{d.toLocaleDateString('en', { weekday: 'short' })}</small>
                    <b className="block text-[26px] text-rouge-display font-[550] tnum">{d.getDate()}</b>
                    <small className="text-[11px] uppercase text-muted font-sans">{d.toLocaleDateString('en', { month: 'short' })}</small>
                  </div>
                  {e.image_url ? (
                    <img src={e.image_url} alt="" className="w-14 h-14 rounded-btn object-cover shrink-0" />
                  ) : (
                    <span className="w-14 h-14 rounded-btn bg-blush shrink-0" />
                  )}
                  <div className="flex-1">
                    <div className="font-semibold text-[16px]">{e.title} {e.featured && <Pill className="ml-1">Featured</Pill>}</div>
                    <div className="text-[13px] text-muted">
                      {time && <span className="tnum">{time}</span>}
                      {lvl && <span title={`${SPICE[lvl].label}: ${SPICE[lvl].text}`}>{time && ' · '}{chillies(lvl)} {SPICE[lvl].label}</span>}
                    </div>
                    <div className="text-[13px] text-muted">{[e.venue, e.city, !near && e.region, e.category].filter(Boolean).join(' · ')}</div>
                    {e.description && <div className="text-[13px] mt-0.5">{e.description}</div>}
                    {km !== null && <div className="text-[13px] font-semibold text-rouge-text mt-0.5">{formatTrip(km)}</div>}
                  </div>
                  {e.url && <ExternalLink size={16} strokeWidth={1.5} className="text-muted mt-1" />}
                </a>
                </li>
              </React.Fragment>
            );
          })}
        </ul>
      )}
      {outfit && list.length > 0 && (
        <a href={outfit.link} target="_blank" rel="noopener noreferrer sponsored"
          onClick={() => track('sponsor_click', { placement: 'agenda_outfit', sponsor: String(outfit.brand || outfit.title) })}
          className="mt-4 flex items-center gap-3 p-3 rounded-card bg-paper border border-sand hover:bg-paper-hover">
          {outfit.image && !/logo/i.test(outfit.image) && <img src={outfit.image} alt="" className="w-14 h-14 rounded-btn object-cover shrink-0" />}
          <span className="flex-1 min-w-0 text-[14px]"><span className="text-[11px] font-semibold text-muted">Ad{outfit.brand ? ` · ${outfit.brand}` : ''}</span><br /><b>Need an outfit for the party?</b> {outfit.perk && <span className="text-muted">{outfit.perk}</span>}</span>
          <ArrowRight size={16} className="text-muted shrink-0" />
        </a>
      )}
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

  if (!rows) return <Empty>Loading…</Empty>;
  if (!poll) return <Empty>A new question of the week is coming soon 🤭</Empty>;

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
    <div>
      <p className="text-[12px] font-bold tracking-[0.12em] uppercase text-rouge-text mb-2">Question of the week</p>
      <h2 className="font-serif text-[28px] leading-tight t-display mb-5">{poll.question}</h2>
      <div className="space-y-2.5">
        {poll.options.map((o, i) => {
          const pct = total ? Math.round(((results?.[i] || 0) / total) * 100) : 0;
          return voted === null ? (
            <Btn key={i} full onClick={() => vote(i)} className="justify-start">{o}</Btn>
          ) : (
            <div key={i} className={`relative h-[52px] rounded-btn bg-paper overflow-hidden flex items-center px-4 ${voted === i ? 'border-[1.5px] border-rouge-display' : 'border border-sand'}`}>
              <div className="absolute inset-y-0 left-0 bg-blush transition-all duration-700 ease-[cubic-bezier(.2,.7,.2,1)]" style={{ width: `${pct}%` }} />
              <span className={`relative flex-1 ${voted === i ? 'font-semibold' : 'font-medium'}`}>{o} {voted === i && <span className="text-ok">✓</span>}</span>
              <span className="relative text-[13px] font-semibold">{results ? `${pct}%` : ''}</span>
            </div>
          );
        })}
      </div>
      {voted !== null && <p className="text-[13px] text-muted mt-3">Anonymous</p>}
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

const Blog: React.FC<{ place: Place }> = ({ place }) => {
  const rows = useRows<PostRow>('posts', q => q.eq('status', 'published').order('published_at', { ascending: false }));
  const [open, setOpen] = useState<PostRow | null>(null);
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
            {l === 'WetnWild' ? 'Wet & Wild' : l}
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

/* ---------- Social-pagina ---------- */
const Social: React.FC<{ place: Place; onPlace: (p: Place) => void; ctl?: PlaceCtl }> = ({ place, onPlace, ctl }) => {
  const [section, setSection] = useState<Section>('agenda');
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-2xl px-5 sm:px-6 pt-4 pb-8">
        <ScreenTitle sub="Events, stories and more from the spicy world">Social 🦄</ScreenTitle>
        <div className="flex gap-2 overflow-x-auto -mx-5 px-5 pb-1 mb-4 [scrollbar-width:none]">
          {SECTIONS.map(s => (
            <Chip key={s.id} active={section === s.id} onClick={() => setSection(s.id)}>
              {s.label}
            </Chip>
          ))}
        </div>
        {['clubs', 'blog', 'partners'].includes(section) && <PlaceChip place={place} onChange={onPlace} ctl={ctl} cta="Show results" />}
        {section === 'agenda' && <Agenda place={place} onPlace={onPlace} ctl={ctl} />}
        {section === 'poll' && <Poll />}
        {section === 'clubs' && <Clubs place={place} />}
        {section === 'blog' && <Blog place={place} />}
        {section === 'partners' && <Partners place={place} />}
        {section === 'submit' && <SubmitCard />}
      </div>
    </div>
  );
};

export default Social;
