// Leest de eigen agendapagina's van clubs en vergelijkt ze met de database.
// Regels:
// - Alleen sites van clubs zelf, met respect voor robots.txt.
// - Er wordt nooit iets verwijderd. Verdwenen feesten met source 'auto' gaan op inactief;
//   met de hand ingevoerde feesten (source 'bron') worden alleen gemeld.
// - Faalt een club of lijkt de uitkomst vreemd, dan blijft die club ongemoeid.
// Lokale tijden zijn teksten als '2027-01-30T21:00'; 00:00 betekent: begintijd onbekend.

export const UA = 'LickOrLieAgenda/1.0 (+https://www.lickorlie.com)';
const HORIZON_DAYS = 180;
// Geen feest voor bezoekers: gesloten, verhuurd, schoonmaak, introductie-avonden.
export const CLOSED = /(?<![\p{L}\d])(closed|gesloten\p{L}*|ferm[ée]e?|cancell?ed|geannuleerd|private (?:event|rental|party)\p{L}*|priv[ée]feest|reservedv?|clean-?up day|orientation|volunteer training)(?![\p{L}\d])|^thank you/iu;
const MONTHS = { jan: 1, feb: 2, mrt: 3, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, dec: 12 };
const AMS = 'Europe/Amsterdam', BRU = 'Europe/Brussels';
const ET = 'America/New_York', CT = 'America/Chicago', MT = 'America/Denver', PT = 'America/Los_Angeles';

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…', bull: '•', middot: '·', euro: '€', eacute: 'é', egrave: 'è', ecirc: 'ê', euml: 'ë', iuml: 'ï', ouml: 'ö', uuml: 'ü', auml: 'ä', aacute: 'á', agrave: 'à', ccedil: 'ç', ocirc: 'ô', oacute: 'ó', iacute: 'í', uacute: 'ú', ntilde: 'ñ', trade: '™', reg: '®', copy: '©' };
export const unescape = s => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (m, h, d, n) => (h ? String.fromCodePoint(parseInt(h, 16)) : d ? String.fromCodePoint(+d) : ENT[n] ?? ENT[n.toLowerCase()] ?? m));
export const text = s => unescape(unescape(s || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const p2 = n => String(n).padStart(2, '0');

async function get(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(25000) });
  if (!r.ok) { const e = new Error(`HTTP ${r.status}`); e.status = r.status; throw e; }
  return r.text();
}

/* robots.txt: groep voor onze naam, anders '*'; de langste passende regel wint. */
export function robotsAllow(txt, path) {
  const groups = []; let cur = null, inAgents = false;
  for (const raw of txt.split(/\r?\n/)) {
    const m = raw.replace(/#.*/, '').match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/);
    if (!m) continue;
    const k = m[1].toLowerCase();
    if (k === 'user-agent') {
      if (!inAgents) groups.push(cur = { agents: [], rules: [] });
      cur.agents.push(m[2].toLowerCase()); inAgents = true;
    } else {
      inAgents = false;
      if (cur && (k === 'allow' || k === 'disallow') && m[2]) cur.rules.push([k === 'allow', m[2]]);
    }
  }
  const mine = groups.filter(g => g.agents.some(a => a !== '*' && 'lickorlieagenda'.includes(a.split('/')[0]) && a));
  const rules = (mine.length ? mine : groups.filter(g => g.agents.includes('*'))).flatMap(g => g.rules);
  let best = [true, ''];
  for (const [ok, p] of rules) {
    const re = new RegExp('^' + p.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\$(?!$)/g, '\\$'));
    if (re.test(path) && (p.length > best[1].length || (p.length === best[1].length && ok))) best = [ok, p];
  }
  return best[0];
}
async function allowed(url) {
  const u = new URL(url);
  try {
    const txt = await get(`${u.origin}/robots.txt`);
    return /<html/i.test(txt) || robotsAllow(txt, u.pathname + u.search);
  } catch (e) {
    if (e.status) return e.status === 404 || e.status === 410;
    throw e;
  }
}

/* ---------- Datums ---------- */
const fmts = {};
export function toLocal(iso, tz) {
  fmts[tz] ??= new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const p = Object.fromEntries(fmts[tz].formatToParts(new Date(iso)).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
const ms = local => Date.parse(local + ':00Z');
export function toUtc(local, tz) {
  let t = ms(local);
  for (let i = 0; i < 2; i++) t += ms(local) - ms(toLocal(t, tz));
  return new Date(t).toISOString();
}
const addDays = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
export function month(s) {
  s = s.toLowerCase();
  const m = MONTHS[s.startsWith('maa') ? 'mrt' : s.slice(0, 3)];
  if (!m) throw new Error(`onbekende maand: ${s}`);
  return m;
}
/* Datum zonder jaartal: het jaar dat het dichtst bij vandaag + 4 maanden ligt. */
export function nearDate(day, mon, today = new Date().toISOString().slice(0, 10)) {
  const y = +today.slice(0, 4);
  const dist = d => Math.abs((Date.parse(d) - Date.parse(today)) / 864e5 - 120);
  return [y - 1, y, y + 1].map(j => `${j}-${p2(mon)}-${p2(day)}`)
    .filter(d => { const t = new Date(d + 'T00:00:00Z'); return !isNaN(t) && t.toISOString().startsWith(d); })
    .sort((a, b) => dist(a) - dist(b))[0];
}
/* '8:30 pm', '20.30', '21:00 u' -> 'HH:MM'; null als er geen tijd staat. */
export function clock(s) {
  const m = (s || '').match(/(\d{1,2})(?:[:.](\d\d))?\s*([ap])\.?m\b|(\d{1,2})[:.](\d\d)/i);
  if (!m) return null;
  return m[3] ? `${p2((+m[1] % 12) + (m[3].toLowerCase() === 'p' ? 12 : 0))}:${m[2] || '00'}` : `${p2(m[4])}:${m[5]}`;
}
const ev = (title, day, time, url) => ({ title: text(title), local: `${day}T${time || '00:00'}`, url });
const next3Months = () => { const d = new Date(); return [0, 1, 2].map(i => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + i, 1)).toISOString().slice(0, 7)); };

/* ---------- Lezers per formaat ---------- */
async function tribe(src) {
  const out = [];
  for (let page = 1; page <= 5; page++) {
    const d = JSON.parse(await get(`${src.url}/wp-json/tribe/events/v1/events?per_page=50&page=${page}`));
    for (const e of d.events) {
      const v = e.venue;
      out.push({ ...ev(e.title, e.start_date.slice(0, 10), e.all_day ? null : e.start_date.slice(11, 16), e.url), place: v && !Array.isArray(v) ? v.city : null });
    }
    if (page >= (d.total_pages ?? 1)) break;
  }
  return out;
}

async function wix(src) {
  const h = await get(src.url);
  const m = h.match(/<script type="application\/json" id="wix-warmup-data">([\s\S]*?)<\/script>/);
  if (!m) throw new Error('geen Wix-gegevens op de pagina');
  const found = new Map();
  const walk = o => {
    if (!o || typeof o !== 'object') return;
    if (!Array.isArray(o) && 'title' in o && o.scheduling && typeof o.scheduling === 'object') found.set(o.id || o.slug, o);
    Object.values(o).forEach(walk);
  };
  walk(JSON.parse(m[1]));
  // Het pad verschilt per site (/event-details/, /events/, /details-en-registratie/).
  const host = new URL(src.url).host.replace(/\./g, '\\.');
  const links = new Map();
  for (const l of h.matchAll(new RegExp(`https?://${host}/[\\w-]+/([^"'?&<\\\\/\\s]+)(?=["'?&<\\\\])`, 'g'))) if (!links.has(l[1])) links.set(l[1], l[0]);
  return [...found.values()].filter(o => o.scheduling.config?.startDate && !o.scheduling.config.scheduleTbd).map(o => {
    const s = toLocal(o.scheduling.config.startDate, src.tz);
    return ev(o.title, s.slice(0, 10), s.slice(11), links.get(o.slug) || src.url);
  });
}

async function ics(src) {
  const raw = (await get(src.url)).replace(/\r?\n[ \t]/g, '');
  const out = [];
  for (const b of raw.split('BEGIN:VEVENT').slice(1)) {
    const f = {};
    for (const line of b.split(/\r?\n/)) { const i = line.indexOf(':'); if (i > 0) f[line.slice(0, i).split(';')[0]] ??= line.slice(i + 1); }
    if (f.RRULE) throw new Error('herhalende afspraken (RRULE) worden niet ondersteund');
    const m = (f.DTSTART || '').match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)(Z?))?/);
    if (!m || f.STATUS === 'CANCELLED') continue;
    let s = `${m[1]}-${m[2]}-${m[3]}T${m[4] || '00'}:${m[5] || '00'}`;
    if (m[7]) s = toLocal(s + ':00Z', src.tz);
    out.push(ev((f.SUMMARY || '').replace(/\\(.)/g, '$1'), s.slice(0, 10), m[4] ? s.slice(11) : null, f.URL || src.url));
  }
  return out;
}

async function secrets(src) {
  const out = [];
  for (const b of (await get(src.url)).split('data-date-start="').slice(1)) {
    const link = b.match(/href="([^"]+\.event)"/), title = b.match(/card__title">([\s\S]*?)<\/h3>/);
    if (link && title) out.push(ev(title[1], b.slice(0, 10), clock(text(title[1])), new URL(link[1], src.url).href));
  }
  return out;
}

async function tabu(src) {
  const out = [];
  for (const b of (await get(src.url)).split('itemtype="http://schema.org/Event"').slice(1)) {
    const t = b.match(/itemprop="url" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    const d = b.match(/(?:From|On)\s*<b>(\w+) (\d+), (\d{4})([^<]*)<\/b>/);
    if (t && d) out.push(ev(t[2], `${d[3]}-${p2(month(d[1]))}-${p2(d[2])}`, clock(d[4]), new URL(t[1], src.url).href));
  }
  return out;
}

async function p2g(src) {
  const out = [];
  for (const ym of next3Months()) {
    const url = `${src.url}?month=${+ym.slice(5)}&year=${ym.slice(0, 4)}`;
    for (const b of (await get(url)).split(/<div class="event (?=closed|p-)/).slice(1)) {
      const d = b.match(/class="num">(\d+)<\/span>/), t = b.match(/<h3[^>]*>([\s\S]*?)<\/h3>/), i = b.match(/data-bs-target="(#event-\d+)"/);
      if (!d || !t || !i || b.startsWith('closed')) continue;
      const tm = b.match(/class="time">([\s\S]*?)<\/span>/);
      let title = text(t[1]);
      if (title === title.toUpperCase()) title = title.charAt(0) + title.slice(1).toLowerCase();
      out.push(ev(title, `${ym}-${p2(d[1])}`, tm && clock(text(tm[1])), url + i[1]));
    }
  }
  return out;
}

async function amai(src) {
  const out = [];
  for (const b of (await get(src.url)).split('<article class="event__item').slice(1)) {
    const d = b.match(/event__date">\s*\p{L}+\s+(\d+)\s+(\p{L}+)/u), t = b.match(/event__title">([\s\S]*?)<\/span>/), u = b.match(/href="([^"]+\/evenement\/[^"]+)"/);
    if (!d || !t || !u || b.startsWith(' event__item--closed')) continue;
    out.push(ev(t[1], nearDate(+d[1], month(d[2])), clock(b.match(/event__time[^>]*>([^<]*\d[^<]*)</)?.[1]), u[1]));
  }
  return out;
}

async function eroxx(src) {
  const out = [];
  for (const b of (await get(src.url)).split('class="grid-content fig-p"').slice(1)) {
    const t = b.match(/href="([^"]+\/pages\/events\/\d+)">([\s\S]*?)<\/a>/), d = b.match(/DATUM\s*<\/div>\s*<div[^>]*>\s*\p{L}+\s+(\d+)\s+(\p{L}+)/u);
    if (t && d) out.push(ev(t[2], nearDate(+d[1], month(d[2])), clock(b.match(/TIJDSTIP\s*<\/div>\s*<div[^>]*>([^<]*)</)?.[1]), t[1]));
  }
  return out;
}

async function shadows(src) {
  const out = new Map();
  for (const ym of next3Months()) {
    for (const b of (await get(`${src.url}?month=${ym}`)).split('<div class="ecal__day ').slice(1)) {
      const d = b.match(/data-date="([\d-]+)"/);
      for (const [, u, inner] of b.matchAll(/class="ecal__ev[^"]*"\s+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
        const t = inner.match(/<b>([\s\S]*?)<\/b>/), tm = inner.match(/<i>([\s\S]*?)<\/i>/);
        if (d && t) out.set(`${d[1]} ${u}`, ev(t[1], d[1], clock(tm?.[1]), new URL(u, src.url).href));
      }
    }
  }
  return [...out.values()];
}

// Naam = exact zoals in de tabel places. Eden heeft één feed voor drie vestigingen.
const EDEN = { Euless: 'Eden (DFW)', 'San Antonio': 'Club Eden (San Antonio)', 'Oklahoma City': 'Club Eden (Oklahoma City)' };
export const SOURCES = [
  { read: tribe, url: 'https://edenclubs.com', tz: CT, venue: 'Eden Clubs', byCity: EDEN },
  { read: tribe, url: 'https://www.bornedries.be', tz: BRU, venue: 'Bornedries' },
  { read: tribe, url: 'https://www.cluborganza.nl', tz: AMS, venue: 'Club Organza' },
  { read: tribe, url: 'https://www.saunajavali.nl', tz: AMS, venue: 'Sauna Javali' },
  { read: tribe, url: 'https://caligulany.com', tz: ET, venue: 'Caligula NY' },
  { read: wix, url: 'https://www.thewoodshedorlando.com/events-1', tz: ET, venue: 'The Woodshed' },
  { read: wix, url: 'https://www.twist-sf.com/upcoming-events', tz: PT, venue: 'Twist' },
  { read: wix, url: 'https://www.thelux.net/upcoming-events-1', tz: CT, venue: 'The Lux' },
  { read: wix, url: 'https://www.thechicagoroseclub.org/calendar', tz: CT, venue: 'The Chicago Rose Club' },
  { read: wix, url: 'https://www.electricitysocialclub.com/', tz: ET, venue: 'Electricity Social Club' },
  { read: wix, url: 'https://www.mmparties.com/event-list', tz: ET, venue: 'M&M Parties' },
  { read: wix, url: 'https://www.erosauna-euphoria.be/', tz: BRU, venue: 'Euphoria' },
  { read: ics, url: 'https://voodooleatherworks.com/events.ics', tz: MT, venue: 'Voodoo Leatherworks' },
  { read: secrets, url: 'https://www.secretsfl.com/events', tz: ET, venue: 'Secrets Hideaway Resort' },
  { read: tabu, url: 'https://www.tabulife.com/lifestyle-swingers-events/all-lifestyle-events.html', tz: ET, venue: 'Tabu Social Club' },
  { read: p2g, url: 'https://www.pleasure2gether.nl/kalender.php', tz: AMS, venue: 'Pleasure2gether' },
  { read: amai, url: 'https://www.clubamai.be/agenda', tz: BRU, venue: 'Club Amai' },
  { read: eroxx, url: 'https://www.eroxx.be/pages/events', tz: BRU, venue: 'Club Eroxx' },
  { read: shadows, url: 'https://www.shadowslifestyle.com/events', tz: ET, venue: 'Shadows Private Club' },
];

/* -> { club: [feesten] } */
export async function load(src) {
  if (!(await allowed(src.url))) throw new Error('robots.txt staat ophalen niet toe');
  const raw = await src.read(src);
  if (!raw.length) throw new Error('geen enkel feest gevonden');
  const today = toLocal(Date.now(), src.tz).slice(0, 10), last = addDays(today, HORIZON_DAYS);
  const venues = Object.fromEntries((src.byCity ? Object.values(src.byCity) : [src.venue]).map(v => [v, []]));
  const seen = new Set();
  for (const { place, ...e } of raw) {
    const v = src.byCity ? src.byCity[place] : src.venue;
    const key = `${v}|${e.local}|${e.title.toLowerCase()}`, day = e.local.slice(0, 10);
    if (!v || !e.title || CLOSED.test(e.title) || seen.has(key) || day < today || day > last) continue;
    seen.add(key); venues[v].push(e);
  }
  return venues;
}

/* ---------- Vergelijken ---------- */
/* Zelfde maat als difflib.SequenceMatcher.ratio() in Python. */
export function similar(a, b) {
  const n = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ');
  a = n(a); b = n(b);
  const same = (x, y) => {
    let best = 0, bi = 0, bj = 0, prev = [];
    for (let i = 0; i < x.length; i++) {
      const row = [];
      for (let j = 0; j < y.length; j++) if (x[i] === y[j]) { row[j] = (prev[j - 1] || 0) + 1; if (row[j] > best) { best = row[j]; bi = i - best + 1; bj = j - best + 1; } }
      prev = row;
    }
    return best ? best + same(x.slice(0, bi), y.slice(0, bj)) + same(x.slice(bi + best), y.slice(bj + best)) : 0;
  };
  return a.length + b.length ? 2 * same(a, b) / (a.length + b.length) : 1;
}

/* Koppelt per dag: eerst op tijd plus titel of adres, dan op één daarvan, dan wat er overblijft op volgorde van tijd. */
export function match(found, known, tz) {
  const pairs = [], fresh = [], gone = [], days = {};
  const at = d => (days[d.slice(0, 10)] ??= [[], []]);
  for (const f of found) at(f.local)[0].push(f);
  for (const k of known) { k.local = toLocal(k.starts_at, tz); at(k.local)[1].push(k); }
  const path = u => (u || '').replace(/^https?:\/\/(www\.)?|\/$/g, '');
  const sameTime = (f, k) => f.local === k.local, alike = (f, k) => similar(f.title, k.title) > 0.6;
  const samePath = (f, k) => path(f.url) === path(k.url);
  const byTime = (x, y) => (x.local < y.local ? -1 : x.local > y.local ? 1 : 0);
  for (let [fs, ks] of Object.values(days)) {
    for (const test of [(f, k) => sameTime(f, k) && (alike(f, k) || samePath(f, k)), (f, k) => path(f.url).includes('/') && samePath(f, k), sameTime, alike]) {
      for (const f of [...fs]) {
        const k = ks.find(k => test(f, k));
        if (k) { pairs.push([f, k]); fs = fs.filter(x => x !== f); ks = ks.filter(x => x !== k); }
      }
    }
    fs.sort(byTime); ks.sort(byTime);
    const n = Math.min(fs.length, ks.length);
    for (let i = 0; i < n; i++) pairs.push([fs[i], ks[i]]);
    fresh.push(...fs.slice(n)); gone.push(...ks.slice(n));
  }
  return { pairs, fresh, gone };
}

/* Bepaalt wat er voor één club moet veranderen; { problem } als de uitkomst niet te vertrouwen is. */
export function plan(found, all, tz) {
  const today = toLocal(Date.now(), tz).slice(0, 10);
  const day = k => toLocal(k.starts_at, tz).slice(0, 10);
  const known = all.filter(k => day(k) >= today);
  // Alleen vergelijken tot de laatste datum die de club zelf toont.
  const last = found.reduce((m, e) => (e.local.slice(0, 10) > m ? e.local.slice(0, 10) : m), today);
  const within = known.filter(k => day(k) <= last);
  if ((known.length >= 3 && found.length < within.length / 2) || (known.length && !found.length)) {
    return { problem: `maar ${found.length} feesten gevonden, ${known.length} bekend; overgeslagen` };
  }
  const { pairs, fresh, gone } = match(found, within, tz);
  const moved = pairs.filter(([f, k]) => f.local !== k.local && !f.local.endsWith('00:00'));
  const shifts = {};
  for (const [f, k] of moved) { const s = (ms(f.local) - ms(k.local)) / 6e4; shifts[s] = (shifts[s] || 0) + 1; }
  const [top, times] = Object.entries(shifts).sort((a, b) => b[1] - a[1])[0] || [0, 0];
  if (times >= 3 && Math.abs(top) > 60) return { problem: `${times} tijden schuiven evenveel op (${top} minuten); overgeslagen` };
  return { fresh, moved, same: pairs.length - moved.length, stale: gone.filter(k => k.source === 'auto'), report: gone.filter(k => k.source !== 'auto') };
}
