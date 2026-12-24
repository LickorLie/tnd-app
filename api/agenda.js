// Agenda- en clubpagina's voor bezoekers en Google, live uit de database.
// vercel.json stuurt /adult-party-lifestyle-agenda, /party-agenda/..., /clubs, /nl/... en /sitemap-agenda.xml hierheen.
// Vercel bewaart elke pagina een uur; daarna wordt hij op de achtergrond ververst.
import { SITE, appPage, esc, layout, rows, sitemap, slug } from '../scripts/site.mjs';
import { AGENDA, writeAgendaPages } from '../scripts/agendaPages.mjs';

export default async function handler(req, res) {
  const path = '/' + String(new URL(req.url, SITE).searchParams.get('p') || '').replace(/^\/+|\/+$/g, '');
  const send = (status, type, body, cache = 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400') => {
    res.statusCode = status;
    res.setHeader('Content-Type', `${type}; charset=utf-8`);
    res.setHeader('Cache-Control', cache);
    res.end(body);
  };
  try {
    // De volledige agenda is de app zelf; lukt het ophalen daarvan niet, dan een gewone pagina
    const shell = path === AGENDA ? await fetch(`${req.headers['x-forwarded-proto'] || 'https'}://${req.headers.host}/`).then(r => (r.ok ? r.text() : ''), () => '') : '';
    const isApp = shell.includes('<!--seo-->');
    const [events, places] = await Promise.all([
      rows('events', `select=*&active=eq.true&starts_at=gte.${encodeURIComponent(new Date().toISOString())}&order=starts_at,id`),
      rows('places', 'select=*&active=eq.true&order=name,id'),
    ]);
    const pages = new Map(), indexed = [];
    writeAgendaPages({
      events, places, esc, slug,
      layout: o => (o.app && isApp ? appPage(shell, o) : layout(o)),
      write: (p, html, inSitemap = true) => { pages.set(p, html); if (inSitemap) indexed.push(p); },
    });
    if (path === '/sitemap-agenda.xml') return send(200, 'application/xml', sitemap(indexed));
    if (pages.has(path)) return send(200, 'text/html', pages.get(path), path === AGENDA && !isApp ? 'public, max-age=0, s-maxage=60' : undefined);
    // Een lege stads- of regiopagina kan later terugkomen: gewone 404, kort bewaard.
    const nl = path.startsWith('/nl/');
    send(404, 'text/html', layout({
      path, lang: nl ? 'nl' : 'en', noindex: true, title: nl ? 'Pagina niet gevonden | Lick or Lie' : 'Page not found | Lick or Lie', description: '',
      body: nl ? '<h1>Deze pagina bestaat niet (meer)</h1><p><a href="/nl/party-agenda/">Bekijk de volledige agenda</a></p>' : '<h1>This page no longer exists</h1><p><a href="/adult-party-lifestyle-agenda/">See the full party agenda</a></p>',
    }), 'public, max-age=0, s-maxage=300');
  } catch (e) {
    console.error('agenda', e);
    send(503, 'text/plain', 'Temporarily unavailable, please try again.', 'no-store');
  }
}
