// Werkt de agenda van één club bij. Wordt elke maandagochtend door pg_cron aangeroepen,
// één verzoek per club (zie supabase/2026-12-24_agenda_automatisch.sql).
// Body: { source: nummer, apply: boolean }. Zonder apply: proefronde, schrijft alleen het logboek.
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { SOURCES, load, plan, toUtc } from './agenda.js';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const must = <T>({ data, error }: { data: T; error: { message: string } | null }) => { if (error) throw new Error(error.message); return data; };

// deno-lint-ignore no-explicit-any
type Row = any;
const common = (rows: Row[], field: string) => {
  const n = new Map<unknown, number>();
  for (const r of rows) if (r[field]) n.set(r[field], (n.get(r[field]) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
};

async function run(src: Row, apply: boolean) {
  const report: Row[] = [];
  const venues = await load(src) as Record<string, Row[]>;
  const names = Object.keys(venues);
  const places = must(await db.from('places').select('name,city,country,region,category,description,lat,lng').eq('active', true).in('name', names)) as Row[];
  const since = new Date(Date.now() - 864e5).toISOString();
  const events = must(await db.from('events').select('id,title,starts_at,venue,url,source,spice_level,image_url,description').eq('active', true).gte('starts_at', since).in('venue', names).limit(1000)) as Row[];
  for (const [venue, found] of Object.entries(venues)) {
    const place = places.find(p => p.name === venue), all = events.filter(e => e.venue === venue);
    if (!place) { report.push({ venue, problem: 'staat niet (meer) in de lijst met clubs' }); continue; }
    const p: Row = plan(found, all, src.tz);
    if (p.problem) { report.push({ venue, problem: p.problem }); continue; }
    if (apply) {
      if (p.fresh.length) {
        const { city, country, region, category, lat, lng } = place;
        must(await db.from('events').insert(p.fresh.map((f: Row) => ({
          title: f.title.slice(0, 200), starts_at: toUtc(f.local, src.tz), venue, url: f.url, source: 'auto', city, country, region, category, lat, lng,
          description: common(all, 'description') || place.description, spice_level: common(all, 'spice_level') || 2, image_url: common(all, 'image_url'),
        }))));
      }
      for (const [f, k] of p.moved) must(await db.from('events').update({ starts_at: toUtc(f.local, src.tz) }).eq('id', k.id));
      if (p.stale.length) must(await db.from('events').update({ active: false }).in('id', p.stale.map((k: Row) => k.id)));
    }
    const line = (e: Row) => `${e.local} ${e.title}`;
    report.push({
      venue, found: found.length, same: p.same, new: p.fresh.map(line), stale: p.stale.map(line), missing: p.report.map(line),
      moved: p.moved.map(([f, k]: Row[]) => `${k.local} -> ${f.local} ${k.title}`),
    });
  }
  return report;
}

Deno.serve(async req => {
  const { data: ok } = await db.rpc('agenda_key_ok', { p_key: req.headers.get('x-agenda-key') ?? '' });
  if (ok !== true) return json({ error: 'geen toegang' }, 401);
  const { source, apply = false } = await req.json().catch(() => ({}));
  const src = SOURCES[source];
  if (!src) return json({ error: 'onbekende bron' }, 400);
  let report: Row[];
  try { report = await run(src, apply === true); }
  catch (e) { report = [{ venue: src.venue, problem: (e as Error).message }]; }
  const problem = report.filter(r => r.problem).map(r => `${r.venue}: ${r.problem}`).join('; ') || null;
  const { error } = await db.from('agenda_log').insert({ source: src.venue, apply: apply === true, problem, report });
  if (error) console.error('agenda_log', error.message);
  return json({ problem, report });
});
