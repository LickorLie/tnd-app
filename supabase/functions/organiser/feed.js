// Leest een agenda die een organisator zelf aanlevert: iCal, Google Agenda, WordPress (The Events Calendar),
// Wix of schema.org-gegevens op de pagina. Adressen komen van buiten, dus elk adres en elke doorverwijzing wordt gecontroleerd.
const UA = 'LickOrLieAgenda/1.0 (+https://www.lickorlie.com)';
export const HORIZON = 183, MAX = 200;
const CLOSED = /(?<![\p{L}\d])(closed|gesloten\p{L}*|ferm[ée]e?|cancell?ed|geannuleerd|private (?:event|rental|party)|priv[ée]feest|orientation)(?![\p{L}\d])/iu;
const SOCIAL = /(^|\.)(instagram\.com|facebook\.com|fb\.(com|me)|tiktok\.com|x\.com|twitter\.com|t\.me|wa\.me|whatsapp\.com|linktr\.ee|fetlife\.com|youtube\.com|adultpartyagenda\.com)$/i;
export class Fail extends Error { constructor(code) { super(code); this.code = code; } }

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', eacute: 'é', euml: 'ë', euro: '€' };
const unesc = s => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (m, h, d, n) => { try { return h ? String.fromCodePoint(parseInt(h, 16)) : d ? String.fromCodePoint(+d) : ENT[n] ?? m; } catch { return ''; } });
export const text = s => unesc(unesc(String(s ?? '')).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

/* ---------- Veilig ophalen ---------- */
const privateIp = ip => /^(0|10|127)\.|^169\.254\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|^(22[4-9]|2[3-5]\d)\.|^::|^f[cde]|^::ffff:/i.test(ip);
export async function check(raw) {
  let u;
  try { u = new URL(String(raw).trim().replace(/^webcal:/i, 'https:').replace(/^(?![a-z][a-z\d+.-]*:)/i, 'https://')); } catch { throw new Fail('url'); }
  const h = u.hostname.toLowerCase();
  if (!/^https?:$/.test(u.protocol) || u.username || u.port || !/^[a-z\d.-]+\.[a-z][a-z\d-]+$/.test(h) || /\.(local|internal|localhost|test|example|invalid|lan|home|arpa)$/.test(h)) throw new Fail('url');
  if (SOCIAL.test(h)) throw new Fail('social');
  if (globalThis.Deno?.resolveDns) {
    const ips = (await Promise.all(['A', 'AAAA'].map(t => Deno.resolveDns(h, t).catch(() => [])))).flat();
    if (ips.some(privateIp)) throw new Fail('url');
  }
  return u;
}
async function get(raw, size = 4e6) {
  let u = await check(raw);
  for (let hop = 0; hop < 5; hop++) {
    let r;
    try { r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'text/html,text/calendar,application/json;q=0.9,*/*;q=0.5' }, redirect: 'manual', signal: AbortSignal.timeout(12000) }); } catch { throw new Fail('unreachable'); }
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { await r.body?.cancel(); u = await check(new URL(r.headers.get('location'), u).href); continue; }
    if (!r.ok) { await r.body?.cancel(); const e = new Fail('unreachable'); e.status = r.status; throw e; }
    const type = r.headers.get('content-type') || '';
    if (/^(image|video|audio)\/|pdf/i.test(type)) { await r.body?.cancel(); throw new Fail('file'); }
    const parts = []; let n = 0;
    try { for await (const c of r.body) { n += c.length; if (n > size) break; parts.push(c); } } catch { throw new Fail('unreachable'); }
    const all = new Uint8Array(parts.reduce((a, c) => a + c.length, 0)); let at = 0;
    for (const c of parts) { all.set(c, at); at += c.length; }
    return { url: u.href, type, body: new TextDecoder().decode(all) };
  }
  throw new Fail('unreachable');
}
export function robotsAllow(txt, path) {
  const groups = []; let cur = null, agents = false;
  for (const raw of txt.split(/\r?\n/)) {
    const m = raw.replace(/#.*/, '').match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/);
    if (!m) continue;
    const k = m[1].toLowerCase();
    if (k === 'user-agent') { if (!agents) groups.push(cur = { a: [], r: [] }); cur.a.push(m[2].toLowerCase()); agents = true; }
    else { agents = false; if (cur && /^(dis)?allow$/.test(k) && m[2]) cur.r.push([k === 'allow', m[2]]); }
  }
  const mine = groups.filter(g => g.a.some(a => a && a !== '*' && 'lickorlieagenda'.includes(a.split('/')[0])));
  let best = [true, ''];
  for (const [ok, p] of (mine.length ? mine : groups.filter(g => g.a.includes('*'))).flatMap(g => g.r)) {
    const re = new RegExp('^' + p.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*+/g, '.*').replace(/\$(?!$)/g, '\\$'));
    if (re.test(path) && (p.length > best[1].length || (p.length === best[1].length && ok))) best = [ok, p];
  }
  return best[0];
}
async function polite(u) {
  if (u.hostname === 'calendar.google.com') return; // openbare agenda die juist bedoeld is om op te halen
  let txt = '';
  try { txt = (await get(`${u.origin}/robots.txt`, 5e5)).body; } catch (e) { if (e.status === 404 || e.status === 410) return; if (e.code === 'unreachable' && !e.status) throw e; throw new Fail('blocked'); }
  if (!/<html/i.test(txt) && !robotsAllow(txt, u.pathname + u.search)) throw new Fail('blocked');
}

/* ---------- Tijd ---------- */
const fmts = {};
export function toLocal(t, tz) {
  fmts[tz] ??= new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const p = Object.fromEntries(fmts[tz].formatToParts(new Date(t)).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
const ms = l => Date.parse(l + ':00Z');
export function toUtc(local, tz) { let t = ms(local); for (let i = 0; i < 2; i++) t += ms(local) - ms(toLocal(t, tz)); return new Date(t).toISOString(); }
const validTz = z => { try { new Intl.DateTimeFormat('en', { timeZone: z }); return true; } catch { return false; } };
export const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const nth = d => Math.ceil(+d.slice(8) / 7), wd = d => new Date(d).getUTCDay();
const isLast = d => addDays(d, 7).slice(5, 7) !== d.slice(5, 7);
/* Interval als '2w', '3m' of '1y'. Maanden en jaren vallen op dezelfde weekdag (2e vrijdag); de 5e telt als laatste.
   Weken zetten we een half jaar vooruit, maanden een jaar, jaren tot en met de volgende keer. */
export function occurrences(local, repeats) {
  const d0 = local.slice(0, 10), t = local.slice(10), out = [local], m = /^(\d+)([wmy])$/.exec(repeats);
  if (!m) return out;
  const step = m[2] === 'y' ? m[1] * 12 : +m[1], days = m[2] === 'w' ? HORIZON : Math.max(366, step * 31 + 7);
  for (let i = 7; i <= days; i += 7) {
    const d = addDays(d0, i), months = (+d.slice(0, 4) - +d0.slice(0, 4)) * 12 + +d.slice(5, 7) - +d0.slice(5, 7);
    if (m[2] === 'w' ? (i / 7) % step === 0 : months > 0 && months % step === 0 && (nth(d0) === 5 ? isLast(d) : nth(d) === nth(d0))) out.push(d + t);
  }
  return out;
}

/* ---------- Lezers ---------- */
const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
function stamp(v, zone, tz) {
  const m = String(v || '').match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d\d(Z?))?/);
  if (!m) return null;
  const l = `${m[1]}-${m[2]}-${m[3]}T${m[4] || '00'}:${m[5] || '00'}`;
  if (isNaN(ms(l))) return null;
  if (!m[4]) return l;
  return m[6] ? toLocal(ms(l), tz) : zone && zone !== tz && validTz(zone) ? toLocal(toUtc(l, zone), tz) : l;
}
export function readIcs(raw, tz, base, today) {
  const items = [], moved = new Set();
  for (const b of raw.replace(/\r?\n[ \t]/g, '').split('BEGIN:VEVENT').slice(1)) {
    const f = {}, z = {}, ex = [];
    for (const line of b.split('END:VEVENT')[0].split(/\r?\n/)) {
      const m = line.match(/^([\w-]+)((?:;[^:"]*(?:"[^"]*")?)*):(.*)$/);
      if (!m) continue;
      const zone = m[2].match(/TZID="?([^";:]+)/)?.[1];
      if (m[1] === 'EXDATE') ex.push(...m[3].split(',').map(x => stamp(x, zone, tz)?.slice(0, 10)));
      else if (!(m[1] in f)) { f[m[1]] = m[3]; z[m[1]] = zone; }
    }
    const s = stamp(f.DTSTART, z.DTSTART, tz);
    if (!s) continue;
    if (f['RECURRENCE-ID']) moved.add(`${f.UID}|${stamp(f['RECURRENCE-ID'], z['RECURRENCE-ID'], tz)?.slice(0, 10)}`);
    if (f.STATUS !== 'CANCELLED') items.push({ f, s, ex, zoned: !!z.DTSTART && f.DTSTART.includes('T') });
  }
  const out = [], un = v => text((v || '').replace(/\\n/gi, ' ').replace(/\\(.)/g, '$1')), last = addDays(today, HORIZON);
  for (const { f, s, ex, zoned } of items) {
    const base1 = { title: un(f.SUMMARY), url: /^https?:/.test(f.URL || '') ? f.URL : base, venue: un(f.LOCATION), place: un(f.LOCATION), float: !/Z$/.test(f.DTSTART) && !zoned };
    if (!f.RRULE || f['RECURRENCE-ID']) { out.push({ ...base1, local: s }); continue; }
    const r = Object.fromEntries(f.RRULE.split(';').map(x => x.split('='))), d0 = s.slice(0, 10), step = Math.max(1, +r.INTERVAL || 1);
    const until = r.UNTIL ? stamp(r.UNTIL, null, tz)?.slice(0, 10) : null, by = (r.BYDAY || '').split(',').filter(Boolean);
    let n = 0;
    for (let i = 0, d = d0; d <= last && i < 5500; i++, d = addDays(d0, i)) {
      if (until && d > until) break;
      const months = (+d.slice(0, 4) - +d0.slice(0, 4)) * 12 + +d.slice(5, 7) - +d0.slice(5, 7);
      const weeks = Math.floor((i + (wd(d0) + 6) % 7) / 7), day = DAYS[wd(d)];
      const hit = r.FREQ === 'DAILY' ? i % step === 0
        : r.FREQ === 'WEEKLY' ? weeks % step === 0 && (by.length ? by.includes(day) : wd(d) === wd(d0))
        : r.FREQ === 'MONTHLY' ? months % step === 0 && (by.length ? by.some(x => x.slice(-2) === day && (x.length === 2 || (x[0] === '-' ? isLast(d) : +x.slice(0, -2) === nth(d)))) : (r.BYMONTHDAY || String(+d0.slice(8))).split(',').includes(String(+d.slice(8))))
        : i === 0;
      if (!hit) continue;
      if (r.COUNT && ++n > +r.COUNT) break;
      if (!ex.includes(d) && !moved.has(`${f.UID}|${d}`)) out.push({ ...base1, local: d + s.slice(10) });
    }
  }
  return out;
}
const iso = (v, tz) => {
  const m = String(v || '').match(/^(\d{4}-\d\d-\d\d)(?:[T ](\d\d:\d\d)(?::\d\d(?:\.\d+)?)?\s*(Z|[+-]\d\d:?\d\d)?)?/);
  if (!m || isNaN(Date.parse(m[1]))) return null;
  return !m[2] ? m[1] + 'T00:00' : m[3] ? toLocal(Date.parse(`${m[1]}T${m[2]}:00${m[3].replace(/^([+-]\d\d)(\d\d)$/, '$1:$2')}`), tz) : `${m[1]}T${m[2]}`;
};
const abs = (u, base) => { try { const x = new URL(u, base); return /^https?:$/.test(x.protocol) ? x.href : base; } catch { return base; } };
export function readJsonLd(html, tz, base) {
  const out = [];
  const walk = (o, n = 0) => {
    if (!o || typeof o !== 'object' || n > 12) return;
    if ([o['@type']].flat().some(t => /Event$|^Festival$/.test(t)) && o.name && o.startDate) {
      const l = [o.location].flat()[0] || {}, a = l.address || {}, s = iso(o.startDate, tz), e = iso(o.endDate, tz);
      if (s && !/Cancelled|Postponed/.test(o.eventStatus || '')) out.push({ title: text(o.name), local: s, ends: e?.slice(0, 10), url: abs(o.url || base, base), venue: text(l.name), city: text(typeof a === 'object' ? a.addressLocality : ''), float: !/T.*(Z|[+-]\d\d:?\d\d)$/.test(o.startDate),
        place: text(typeof a === 'object' ? [a.addressLocality || a.addressRegion, a.addressCountry?.name || a.addressCountry].filter(Boolean).join(', ') : a) });
    }
    for (const v of Object.values(o)) walk(v, n + 1);
  };
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) { try { walk(JSON.parse(m[1].trim())); } catch { /* kapotte gegevens overslaan */ } }
  return out;
}
function readWix(html, tz, base) {
  const m = html.match(/<script type="application\/json" id="wix-warmup-data">([\s\S]*?)<\/script>/), found = new Map();
  if (!m) return [];
  const walk = o => { if (!o || typeof o !== 'object') return; if (!Array.isArray(o) && o.title && o.scheduling?.config?.startDate) found.set(o.id || o.slug, o); Object.values(o).forEach(walk); };
  try { walk(JSON.parse(m[1])); } catch { return []; }
  const host = new URL(base).host.replace(/\./g, '\\.');
  const links = new Map([...html.matchAll(new RegExp(`https?://${host}/[\\w-]+/([^"'?&<\\\\/\\s]+)(?=["'?&<\\\\])`, 'g'))].reverse().map(l => [l[1], l[0]]));
  return [...found.values()].filter(o => !o.scheduling.config.scheduleTbd).map(o => ({ title: text(o.title), local: toLocal(o.scheduling.config.startDate, tz), url: links.get(o.slug) || base, place: text(o.location?.address || o.location?.name) }));
}
async function readTribe(origin, tz) {
  const out = [];
  for (let p = 1; p <= 4; p++) {
    const d = JSON.parse((await get(`${origin}/wp-json/tribe/events/v1/events?per_page=50&page=${p}`)).body);
    for (const e of d.events || []) out.push({ title: text(e.title), local: e.all_day ? e.start_date.slice(0, 10) + 'T00:00' : e.start_date.slice(0, 16).replace(' ', 'T'), url: e.url, venue: text(e.venue?.venue), float: true, place: text([e.venue?.city, e.venue?.country].filter(Boolean).join(', ')) });
    if (p >= (d.total_pages ?? 1)) break;
  }
  return out;
}
/* 'Zaterdag, 02 januari 2027 – Gemengde dag' → 'Gemengde dag': de datum staat er al bij */
const PREFIX = /^(?:(?:maan|dins|woens|donder|vrij|zater|zon)dag|(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:lun|mar|mercre|jeu|vendre|same)di|dimanche|(?:mon|diens|donners|frei|sams|sonn)tag|mittwoch)?[\s,.]*\d{1,2}(?:st|nd|rd|th|er)?[\s./-]*(?:(?:jan|f[eé][bv]|mar|mrt|maa|mär|a[pv]r|may|mai|mei|jun|jui|jul|aug|ao[uû]|sep|o[ck]t|nov|d[eé][cz])\p{L}*\.?(?:[\s,]*20\d\d)?|\d{1,2}[\s./-]+20\d\d)\s*[–—:|-]\s*(?=\p{L}.{2})/iu;
export const plainTitle = t => t.replace(PREFIX, '');
export function tidy(list, tz, now = Date.now()) {
  const today = toLocal(now, tz).slice(0, 10), last = addDays(today, HORIZON), seen = new Set();
  return list.map(e => ({ ...e, title: plainTitle(e.title) })).filter(e => {
    const k = `${e.local}|${e.title.toLowerCase()}`, d = e.local.slice(0, 10);
    if (!e.title || CLOSED.test(e.title) || d < today || d > last || seen.has(k)) return false;
    seen.add(k); return true;
  }).map(e => ({ ...e, title: e.title.slice(0, 200) })).sort((a, b) => a.local.localeCompare(b.local)).slice(0, MAX);
}
export async function readFeed(raw, tz) {
  let u = await check(raw);
  if (u.hostname === 'calendar.google.com' && u.searchParams.get('src')) u = new URL(`https://calendar.google.com/calendar/ical/${encodeURIComponent(u.searchParams.get('src'))}/public/basic.ics`);
  await polite(u);
  const p = await get(u.href), today = toLocal(Date.now(), tz).slice(0, 10);
  const home = new URL(p.url);
  if (/BEGIN:VCALENDAR/.test(p.body.slice(0, 500))) return tidy(readIcs(p.body, tz, u.hostname === 'calendar.google.com' ? '' : home.origin, today), tz);
  const best = [readJsonLd(p.body, tz, p.url), readWix(p.body, tz, p.url)].map(l => tidy(l, tz)).sort((a, b) => b.length - a.length)[0];
  if (/wp-content|wp-json/i.test(p.body)) {
    try { await polite(new URL('/wp-json/tribe/events/v1/events', home.origin)); const l = tidy(await readTribe(home.origin, tz), tz); if (l.length > best.length) return l; } catch { /* dan de pagina zelf */ }
  }
  if (!best.length) {
    const link = p.body.match(/href=["']((?:https?|webcal):[^"']+\.ics[^"']*|\/[^"']+\.ics[^"']*)["']/i)?.[1];
    if (link) { const x = await check(abs(unesc(link).replace(/^webcal:/i, 'https:'), p.url)); await polite(x); return tidy(readIcs((await get(x.href)).body, tz, home.origin, today), tz); }
  }
  return best;
}
/* Gegevens van één feestpagina, om het formulier alvast in te vullen */
export async function readPage(raw, tz) {
  const u = await check(raw); await polite(u);
  const p = await get(u.href), now = toLocal(Date.now(), tz).slice(0, 10);
  const e = readJsonLd(p.body, tz, p.url).filter(x => x.local.slice(0, 10) >= now).sort((a, b) => a.local.localeCompare(b.local))[0];
  if (e) return { title: plainTitle(e.title), local: e.local, ends: e.ends, venue: e.venue, city: e.city };
  const og = p.body.match(/<meta[^>]+og:title["'][^>]*content=["']([^"']+)/i)?.[1] || p.body.match(/<title[^>]*>([^<]+)/i)?.[1];
  return { title: text(og).split(/\s+[|–—]\s+/)[0].slice(0, 200) };
}
/* Vergelijkt gevonden feesten met wat we al hebben van dezelfde link */
export function compare(found, known, tz) {
  const left = known.map(k => ({ ...k, local: toLocal(k.starts_at, tz) })), pairs = [], fresh = [];
  const day = x => x.local.slice(0, 10), low = x => x.title.toLowerCase();
  const urls = new Map(); for (const f of found) urls.set(f.url, (urls.get(f.url) || 0) + 1);
  for (const f of found) {
    const i = [k => day(k) === day(f) && low(k) === low(f), k => f.url && urls.get(f.url) === 1 && k.url === f.url].map(t => left.findIndex(t)).find(n => n >= 0);
    if (i === undefined) fresh.push(f); else pairs.push([f, left.splice(i, 1)[0]]);
  }
  const last = found.reduce((m, f) => (day(f) > m ? day(f) : m), '');
  const live = known.filter(k => k.active && toLocal(k.starts_at, tz).slice(0, 10) <= last);
  if (live.length >= 3 && found.length < live.length / 2) return { problem: `Maar ${found.length} feesten gevonden, ${live.length} bekend. Niets veranderd.` };
  return { pairs, fresh, gone: left.filter(k => k.active && day(k) <= last) };
}
