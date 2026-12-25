// Feesten aanleveren: formulier, agendalink, inloggen voor organisatoren en goedkeuren door de beheerder.
// Body: { action, ... }. Secret RESEND_API_KEY is nodig om mails te versturen; zonder sleutel werkt de rest gewoon.
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { Fail, addDays, check, compare, occurrences, readFeed, readPage, toLocal, toUtc } from './feed.js';
import { toSpot, tries, zoneOf } from './geo.js';

// deno-lint-ignore no-explicit-any
type Any = any;
const env = (k: string) => Deno.env.get(k) ?? '';
const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));
const SITE = 'https://www.lickorlie.com';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
class Bad extends Error { constructor(public code: string, public status = 400) { super(code); } }
const must = <T>({ data, error }: { data: T; error: { message: string } | null }) => { if (error) throw new Error(error.message); return data as NonNullable<T>; };
const sha = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');

/* ---------- Invoer ---------- */
// deno-lint-ignore no-control-regex
const str = (v: Any, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f<>]/g, ' ').trim().slice(0, max) || null : null);
const num = (v: Any, max: number) => (typeof v === 'number' && Math.abs(v) <= max ? Math.round(v * 100) / 100 : null);
const mailOf = (v: Any) => { const s = str(v, 254)?.toLowerCase(); if (!s) return null; if (!/^[^\s@,;:"()]+@[^\s@,;:"()]+\.[a-z\d-]{2,}$/.test(s)) throw new Bad('email'); return s; };
const oneOf = (v: Any, l: string[], d: string) => (l.includes(v) ? v : d);
const dayOk = (v: Any) => { const s = str(v, 10); return s && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s) ? s : null; };
const zone = (v: Any) => { try { new Intl.DateTimeFormat('en', { timeZone: v }); return String(v); } catch { return 'Europe/Amsterdam'; } };
const link = async (v: Any) => { const s = str(v, 500); if (!s) return null; try { return (await check(s)).href; } catch (e) { if ((e as Fail).code === 'social' && !/adultpartyagenda/i.test(s)) return /^https?:/i.test(s) ? s : 'https://' + s; throw new Bad('url'); } };
const spot = (b: Any) => ({ venue: str(b.venue, 120), city: str(b.city, 80), country: /^[A-Z]{2}$/.test(b.country) ? b.country : null, region: str(b.region, 80), lat: num(b.lat, 90), lng: num(b.lng, 180), tz: zone(b.tz) });
const contact = (b: Any) => ({ contact_name: str(b.contact_name, 100), contact_email: mailOf(b.contact_email), contact_phone: str(b.contact_phone, 40) });
const spice = (v: Any) => ([1, 2, 3].includes(v) ? v : null);
const isPlace = (k: string) => k === 'club' || k === 'spa';
function when(b: Any, tz: string) {
  const d = dayOk(b.date), today = toLocal(Date.now(), tz).slice(0, 10);
  if (!d || d < today || d > addDays(today, 730)) throw new Bad('date');
  return `${d}T${/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time) ? b.time : '00:00'}`;
}
async function details(b: Any) {
  const tz = zone(b.tz), kind = oneOf(b.kind, ['party', 'club', 'spa', 'cruise', 'other'], 'party');
  let local_start: string | null = null, ends_on: string | null = null, repeats = 'once', dates: Any[] | null = null;
  if (!isPlace(kind) && b.date) {
    local_start = when(b, tz);
    const d = local_start.slice(0, 10);
    if (kind !== 'cruise' && /^(dates|[1-9]\d?[wmy])$/.test(b.repeats)) repeats = b.repeats;
    if (repeats === 'dates') {
      dates = (Array.isArray(b.dates) ? b.dates : []).slice(0, 60).map((x: Any) => { const at = spot(x); if (!at.city || !at.country) throw new Bad('city'); return { ...at, local: when({ date: x.date ?? x.local?.slice(0, 10), time: x.time ?? x.local?.slice(11, 16) }, at.tz) }; });
      if (!dates!.length) { repeats = 'once'; dates = null; }
    }
    ends_on = dayOk(b.ends_on);
    if (ends_on && (ends_on < d || ends_on > addDays(d, 60))) throw new Bad('ends');
  }
  return { kind, title: str(b.title, 200), url: await link(b.url), local_start, ends_on, repeats, dates, kind_other: kind === 'other' ? str(b.kind_other, 40) : null, description: str(b.description, 600), spice_level: spice(b.spice_level), ...spot(b) };
}
const complete = (d: Any) => { if (!d.title) throw new Bad('title'); if (!d.city || !d.country) throw new Bad('city'); if (d.kind === 'other' && !d.kind_other) throw new Bad('other'); if ((d.kind === 'party' || d.kind === 'cruise') && !d.local_start) throw new Bad('date'); if (d.kind === 'cruise' && !d.ends_on) throw new Bad('ends'); };

/* ---------- Mail ---------- */
const esc = (s: Any) => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
async function mail(to: string | null, subject: string, lines: string[], button?: [string, string]) {
  const key = env('RESEND_API_KEY');
  if (!key || !to) return false;
  const html = `<div style="font-family:Georgia,serif;max-width:480px;margin:auto;padding:24px;color:#2a0f1f"><p style="font-size:24px;margin:0 0 20px">Lick <i style="color:#c1121f">or</i> Lie</p>${lines.map(l => `<p style="font:16px/1.5 Arial,sans-serif">${esc(l)}</p>`).join('')}${button ? `<p style="margin:24px 0"><a href="${esc(button[1])}" style="background:#c1121f;color:#fff;padding:14px 22px;border-radius:12px;text-decoration:none;font:bold 16px Arial,sans-serif">${esc(button[0])}</a></p>` : ''}<p style="font:13px Arial,sans-serif;color:#776">Adult Party Lifestyle Agenda · lickorlie.com · 18+</p></div>`;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: 'Lick or Lie <agenda@lickorlie.com>', to: [to], ...(env('REPLY_TO') ? { reply_to: env('REPLY_TO') } : {}), subject: subject.replace(/\s+/g, ' ').slice(0, 150), html, text: [...lines, button?.[1]].filter(Boolean).join('\n\n') }),
  }).catch(() => null);
  if (!r?.ok) console.error('resend', r?.status, (await r?.text().catch(() => ''))?.slice(0, 200));
  return !!r?.ok;
}

/* Seintje aan de beheerder; alleen als het secret ADMIN_EMAIL is ingevuld */
const notify = (what: string) => mail(env('ADMIN_EMAIL') || null, 'Nieuw aangeleverd voor de agenda', [what, 'Bekijk het in het beheerpaneel onder Aangeleverd.']);

/* ---------- Wie ---------- */
async function limit(who: string, action: string, max: number) {
  const since = new Date(Date.now() - 36e5).toISOString();
  const { count } = await db.from('intake_log').select('id', { count: 'exact', head: true }).eq('who', who).eq('action', action).gte('at', since);
  if ((count ?? 0) >= max) throw new Bad('limit', 429);
  await db.from('intake_log').insert({ who, action });
  if (Math.random() < 0.05) await db.from('intake_log').delete().lt('at', new Date(Date.now() - 864e5).toISOString());
}
async function newToken(organiser_id: string, kind: string, minutes: number) {
  const token = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
  must(await db.from('organiser_tokens').insert({ hash: await sha(token), organiser_id, kind, expires_at: new Date(Date.now() + minutes * 6e4).toISOString() }));
  return token;
}
async function organiser(session: Any) {
  if (typeof session !== 'string' || !/^[\da-f]{64}$/.test(session)) return null;
  const { data } = await db.from('organiser_tokens').select('organisers(*)').eq('hash', await sha(session)).eq('kind', 'session').gt('expires_at', new Date().toISOString()).maybeSingle();
  return (data?.organisers as Any) ?? null;
}
const need = async (s: Any) => { const o = await organiser(s); if (!o) throw new Bad('session', 401); return o; };
const eventsOf = async (o: Any, cols: string) => must(await db.from('event_owners').select(`feed_id, events!inner(${cols})`).eq('email', o.email).limit(500)).map((r: Any) => ({ ...r.events, feed: !!r.feed_id })) as Any[];
async function admin(req: Request) {
  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer /i, '');
  const { data } = await db.auth.getUser(jwt);
  if (!data?.user) throw new Bad('admin', 403);
  const me = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), { global: { headers: { Authorization: `Bearer ${jwt}` } } });
  if ((await me.rpc('is_admin')).data !== true) throw new Bad('admin', 403);
}

/* ---------- Plaatsen ---------- */
const CATEGORY: Record<string, string> = { party: 'Party', cruise: 'Cruise', club: 'Club', spa: 'Spa & wellness' };
async function publish(s: Any) {
  const at = { venue: s.venue, city: s.city, country: s.country, region: s.region, lat: s.lat, lng: s.lng };
  const category = s.kind === 'other' ? s.kind_other : CATEGORY[s.kind];
  if (!s.local_start) {
    const { venue: _v, ...where } = at;
    must(await db.from('places').insert({ name: s.title, ...where, category, url: s.url, description: s.description, source: 'inzending' }));
    return 1;
  }
  const row = { title: s.title, url: s.url, description: s.description, spice_level: s.spice_level, ends_on: s.ends_on, ...at };
  if (s.change_of) { must(await db.from('events').update({ ...row, starts_at: toUtc(s.local_start, s.tz) }).eq('id', s.change_of).select('id').single()); return 1; }
  const made = must(await db.from('events').insert([...occurrences(s.local_start, s.repeats).map((l: string) => ({ ...row, starts_at: toUtc(l, s.tz) })),
    ...(s.dates ?? []).map(({ local, tz, ...x }: Any) => ({ ...row, ...x, starts_at: toUtc(local, tz) }))].map(x => ({ ...x, category, source: 'inzending' }))).select('id')) as Any[];
  if (s.contact_email && s.role === 'organiser') must(await db.from('event_owners').insert(made.map(e => ({ event_id: e.id, email: s.contact_email }))));
  return made.length;
}
async function approve(id: string, patch: Any = {}) {
  const s = { ...must(await db.from('submissions').select('*').eq('id', id).single()) as Any, ...patch };
  complete(s);
  const { data: mine } = await db.from('submissions').update({ ...patch, status: 'approved' }).eq('id', id).eq('status', 'pending').select('id');
  if (!mine?.length) throw new Bad('done');
  let n = 0;
  try { n = await publish(s); } catch (e) { await db.from('submissions').update({ status: 'pending' }).eq('id', id); throw e; }
  const mailed = await mail(s.contact_email, `${s.title} is in the agenda`, [`Good news: "${s.title}" is now in our agenda${n > 1 ? `, with ${n} dates` : ''}.`, s.role === 'organiser' ? 'Sign in with this email address to change or cancel it.' : 'Thank you for the tip!'], ['See the agenda', `${SITE}/adult-party-lifestyle-agenda/`]);
  return { ok: true, added: n, mailed };
}
/* Stad per feest opzoeken, hooguit één vraag per seconde; de antwoorden bewaren we */
async function locate(texts: string[]) {
  const out = new Map<string, Any>(); let asked = 0;
  for (const q of new Set(texts.filter(Boolean).map(t => t.slice(0, 200)))) {
    const { data } = await db.from('geo_cache').select('q,hit').eq('q', q).maybeSingle();
    if (data) { out.set(q, data.hit); continue; }
    if (asked >= 40) continue; // de rest komt de volgende keer
    let hit = null;
    for (const t of tries(q)) {
      if (asked++) await new Promise(r => setTimeout(r, 1100));
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&accept-language=en&q=${encodeURIComponent(t)}`, { headers: { 'User-Agent': 'LickOrLieAgenda/1.0 (+https://www.lickorlie.com)' }, signal: AbortSignal.timeout(10000) }).catch(() => null);
      if (!r?.ok) throw new Fail('steden opzoeken');
      if ((hit = toSpot((await r.json())[0]))) break;
    }
    must(await db.from('geo_cache').insert({ q, hit }).select('q'));
    out.set(q, hit);
  }
  return out;
}
async function runFeed(id: string) {
  const f = must(await db.from('agenda_feeds').select('*').eq('id', id).eq('status', 'approved').single()) as Any;
  const done = async (last_problem: string | null, last_count: number | null, extra = {}) => { await db.from('agenda_feeds').update({ last_run: new Date().toISOString(), last_problem, last_count }).eq('id', id); return { problem: last_problem, found: last_count, ...extra }; };
  const fixed = { city: f.city, country: f.country, region: f.region, lat: f.lat, lng: f.lng };
  let found: Any[], lost = 0;
  try {
    found = await readFeed(f.url, f.tz);
    const spots = f.multi ? await locate(found.map(x => x.place)) : null, all = found.length;
    // 'float' = tijd zonder tijdzone: die geldt in de stad van het feest zelf
    found = found.map(x => { const s = spots ? spots.get((x.place ?? '').slice(0, 200)) : fixed; return s && { ...x, spot: s, noTime: x.local.endsWith('00:00'), at: toUtc(x.local, spots && x.float ? zoneOf(s.country, s.region, s.city) : f.tz) }; }).filter(Boolean).map(x => ({ ...x, local: toLocal(x.at, f.tz) }));
    lost = all - found.length;
  } catch (e) { return done(`Ophalen mislukt (${(e as Fail).code ?? 'fout'})`, null); }
  if (!found.length) return done(lost ? `Bij ${lost} feesten geen stad gevonden` : 'Geen feesten gevonden', 0);
  const now = new Date(Date.now() - 864e5).toISOString(), cols = 'id,title,starts_at,url,active,source';
  const known = must(await db.from('event_owners').select(`event_id, events!inner(${cols})`).eq('feed_id', id).gte('events.starts_at', now).limit(1000)).map((r: Any) => r.events) as Any[];
  const p: Any = compare(found, known, f.tz);
  if (p.problem) return done(p.problem, found.length);
  // Staat het feest al via een andere weg in de agenda, dan niet dubbel plaatsen
  const other = must(await db.from('events').select('title,starts_at,url,venue').eq('active', true).gte('starts_at', now).or([...new Set(found.map(x => x.spot.city))].slice(0, 60).map(c => `city.eq."${String(c ?? '').replace(/["\\]/g, '')}"`).concat(`venue.eq."${(f.venue ?? '').replace(/["\\]/g, '')}"`).join(',')).limit(1000)) as Any[];
  const twin = (x: Any) => other.some(o => toLocal(o.starts_at, f.tz).slice(0, 10) === x.local.slice(0, 10) && (o.title.toLowerCase() === x.title.toLowerCase() || (o.url && o.url === x.url)));
  const fresh = p.fresh.filter((x: Any) => !twin(x));
  if (fresh.length) {
    const made = must(await db.from('events').insert(fresh.map((x: Any) => ({ title: x.title, starts_at: x.at, url: x.url || (/\.ics|calendar\.google/.test(f.url) ? null : f.url), venue: (f.multi ? x.venue?.split(',')[0] || f.venue : f.venue || x.venue) || null, ...x.spot, spice_level: f.spice_level, category: 'Party', source: 'agendalink' }))).select('id')) as Any[];
    must(await db.from('event_owners').insert(made.map(e => ({ event_id: e.id, email: f.contact_email, feed_id: id }))));
  }
  let changed = 0;
  for (const [x, k] of p.pairs) {
    const patch: Any = {}, t = x.noTime ? null : x.at;
    if (x.title !== k.title) patch.title = x.title;
    if (t && Date.parse(t) !== Date.parse(k.starts_at)) patch.starts_at = t;
    if (!k.active && k.source === 'verdwenen') Object.assign(patch, { active: true, source: 'agendalink' });
    if (Object.keys(patch).length) { must(await db.from('events').update(patch).eq('id', k.id)); changed++; }
  }
  if (p.gone.length) must(await db.from('events').update({ active: false, source: 'verdwenen' }).in('id', p.gone.map((k: Any) => k.id)));
  return done(null, found.length, { new: fresh.length, changed, gone: p.gone.length, double: p.fresh.length - fresh.length, lost });
}

/* ---------- Acties ---------- */
async function act(req: Request, b: Any) {
  if (b.action === 'run_feed') {
    if ((await db.rpc('agenda_key_ok', { p_key: req.headers.get('x-agenda-key') ?? '' })).data !== true) throw new Bad('admin', 403);
    return runFeed(b.id);
  }
  if (String(b.action).startsWith('admin_')) {
    await admin(req);
    if (b.action === 'admin_approve') {
      return approve(b.id, await details(b.patch));
    }
    if (b.action === 'admin_reject') {
      const table = b.feed ? 'agenda_feeds' : 'submissions', reply = str(b.reply, 1000);
      const row = must(await db.from(table).update({ status: 'rejected', ...(b.feed ? {} : { reply }) }).eq('id', b.id).select('*').single()) as Any;
      return { ok: true, mailed: reply ? await mail(row.contact_email, 'About your party in our agenda', [`Thanks for sending in "${row.title ?? row.url}". We can't add it as it is.`, reply]) : false };
    }
    if (b.action === 'admin_feed') {
      const { tz, ...where } = spot(b.patch), multi = b.patch.multi === true;
      if (!multi && (!where.city || !where.country)) throw new Bad('city');
      const before = must(await db.from('agenda_feeds').select('status').eq('id', b.id).single()) as Any;
      const f = must(await db.from('agenda_feeds').update({ ...where, tz, multi, spice_level: spice(b.patch.spice_level), status: 'approved' }).eq('id', b.id).select('*').single()) as Any;
      const r = await runFeed(b.id) as Any;
      if (before.status === 'pending' && !r.problem) await mail(f.contact_email, 'Your calendar is linked', [`We linked your calendar and found ${r.found} parties. We check it every Monday, so you don't have to do anything.`, 'Sign in with this email address to see your parties.'], ['See the agenda', `${SITE}/adult-party-lifestyle-agenda/`]);
      return r;
    }
    throw new Bad('action');
  }

  const ip = await sha((req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() + env('SUPABASE_SERVICE_ROLE_KEY').slice(-20));
  if (b.website) return { ok: true }; // verborgen veld: alleen robots vullen dit in
  switch (b.action) {
    case 'prefill': await limit(ip, 'read', 40); return { page: await readPage(b.url, zone(b.tz)) };
    case 'check_feed': {
      await limit(ip, 'read', 40);
      const l = await readFeed(b.url, zone(b.tz)) as Any[];
      if (!l.length) throw new Fail('empty');
      return { count: l.length, noPlace: l.filter(e => !e.place).length, first: l.slice(0, 5).map(e => ({ title: e.title, local: e.local, place: e.place?.slice(0, 80) ?? '' })), venue: l[0].venue ?? null };
    }
    case 'submit': {
      const me = await organiser(b.session), role = me ? 'organiser' : oneOf(b.role, ['organiser', 'fan'], 'fan');
      const row: Any = { role, ...await details(b), ...contact(b) };
      if (me) Object.assign(row, { organiser_id: me.id, contact_email: me.email });
      if (role === 'organiser') { complete(row); if (!row.contact_email) throw new Bad('email'); } else if (!row.title && !row.url) throw new Bad('title');
      if (b.change_of) {
        if (!me || !row.local_start || !(await eventsOf(me, 'id')).some(e => e.id === b.change_of)) throw new Bad('owner', 403);
        Object.assign(row, { change_of: b.change_of, repeats: 'once', dates: null });
        await db.from('submissions').update({ status: 'rejected', reply: 'Vervangen door een nieuwere wijziging' }).eq('change_of', b.change_of).eq('status', 'pending');
      }
      await limit(ip, 'submit', 15);
      const { id } = must(await db.from('submissions').insert(row).select('id').single()) as Any;
      if (me) { await db.from('organisers').update({ name: row.contact_name ?? me.name, phone: row.contact_phone ?? me.phone }).eq('id', me.id); if (me.trusted) { await approve(id); return { ok: true, live: true }; } }
      else if (role === 'organiser') await mail(row.contact_email, 'We got your party', ["Thanks for sending in your party. We check everything before it goes into the agenda, and let you know when it's there.", "Didn't send us anything? Then you can ignore this email."]); // bewust zonder ingevulde tekst: anders kan iemand via ons mails sturen
      await notify(`${row.title ?? row.url} (${role === 'fan' ? 'tip van een gebruiker' : 'organisator'})`);
      return { ok: true };
    }
    case 'submit_feed': {
      const me = await organiser(b.session), row: Any = { multi: b.multi === true, url: (await check(b.url)).href, spice_level: spice(b.spice_level), ...spot(b), ...contact(b) };
      if (me) Object.assign(row, { organiser_id: me.id, contact_email: me.email });
      if (!row.contact_email) throw new Bad('email');
      if (!row.multi && (!row.city || !row.country)) throw new Bad('city');
      await limit(ip, 'submit', 15);
      const { data: same } = await db.from('agenda_feeds').select('id').eq('url', row.url).neq('status', 'rejected').limit(1);
      if (!same?.length) { must(await db.from('agenda_feeds').insert(row)); await notify(`Agendalink: ${row.url}`); }
      return { ok: true };
    }
    case 'login': {
      const email = mailOf(b.email);
      if (!email) throw new Bad('email');
      if (!env('RESEND_API_KEY')) throw new Bad('mail_off', 503);
      await limit(ip, 'login', 10); await limit(await sha(email), 'login', 4);
      await db.from('organisers').upsert({ email }, { onConflict: 'email', ignoreDuplicates: true });
      const { id } = must(await db.from('organisers').select('id').eq('email', email).single()) as Any;
      if (!await mail(email, 'Your sign-in link for the agenda', ['Tap the button to sign in and manage your parties. The link works once, for 30 minutes.', "Didn't ask for this? Then you can ignore this email."], ['Sign in', `${SITE}/#org=${await newToken(id, 'login', 30)}`])) throw new Bad('mail_off', 503);
      return { ok: true };
    }
    case 'verify': {
      await limit(ip, 'verify', 30);
      const now = new Date().toISOString();
      const { data } = await db.from('organiser_tokens').update({ used_at: now }).eq('hash', await sha(String(b.token))).eq('kind', 'login').is('used_at', null).gt('expires_at', now).select('organiser_id');
      if (!data?.length) throw new Bad('token');
      await db.from('organisers').update({ last_login: now }).eq('id', data[0].organiser_id);
      await db.from('organiser_tokens').delete().lt('expires_at', now);
      return { session: await newToken(data[0].organiser_id, 'session', 60 * 24 * 60) };
    }
    case 'logout': await db.from('organiser_tokens').delete().eq('hash', await sha(String(b.session))).eq('kind', 'session'); return { ok: true };
    case 'me': {
      const o = await need(b.session), since = new Date(Date.now() - 864e5).toISOString();
      const events = (await eventsOf(o, 'id,title,starts_at,ends_on,venue,city,country,region,lat,lng,url,description,spice_level,category,active')).filter(e => e.active && e.starts_at > since).sort((x, y) => x.starts_at.localeCompare(y.starts_at));
      const clicks: Record<string, number> = {};
      for (let i = 0; i < events.length; i += 100) for (const c of must(await db.from('event_clicks').select('event_id,n').in('event_id', events.slice(i, i + 100).map(e => e.id))) as Any[]) clicks[c.event_id] = (clicks[c.event_id] ?? 0) + c.n;
      const [subs, feeds] = await Promise.all([
        db.from('submissions').select('id,title,kind,local_start,status,reply,change_of').eq('contact_email', o.email).eq('role', 'organiser').neq('status', 'approved').order('created_at', { ascending: false }).limit(20),
        db.from('agenda_feeds').select('id,url,status,last_run,last_count,last_problem').eq('contact_email', o.email).neq('status', 'rejected'),
      ]);
      return { email: o.email, name: o.name, phone: o.phone, events: events.map(e => ({ ...e, clicks: clicks[e.id] ?? 0 })), waiting: must(subs), feeds: must(feeds) };
    }
    case 'cancel': {
      const o = await need(b.session);
      if (!(await eventsOf(o, 'id')).some(e => e.id === b.event)) throw new Bad('owner', 403);
      must(await db.from('events').update({ active: false, source: 'afgezegd' }).eq('id', b.event).select('id').single());
      return { ok: true };
    }
    case 'stop_feed': { const o = await need(b.session); must(await db.from('agenda_feeds').update({ status: 'rejected' }).eq('id', b.id).eq('contact_email', o.email).select('id').single()); return { ok: true }; }
  }
  throw new Bad('action');
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const raw = await req.text();
    if (raw.length > 20000) throw new Bad('size', 413);
    return json(await act(req, JSON.parse(raw || '{}')));
  } catch (e) {
    if (e instanceof Bad) return json({ error: e.code }, e.status);
    if (e instanceof Fail) return json({ error: (e as Any).code }, 422);
    console.error('organiser', (e as Error).message);
    return json({ error: 'server' }, 500);
  }
});
