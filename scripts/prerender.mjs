// SEO: maakt na `vite build` echte HTML-pagina's in dist/ zodat Google ze kan lezen.
// De agenda- en clubpagina's komen live uit api/agenda.js, zodat ze zonder nieuwe build actueel blijven.
// Haalt openbare data uit Supabase (zelfde anon-key als de app; RLS bepaalt wat zichtbaar is).
// Faalt nooit de build: zonder data worden alleen de vaste pagina's gemaakt.
import { mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { SITE, esc, slug, layout, appPage, rows as fetchRows, sitemap } from './site.mjs';

const DIST = 'dist';
const rows = (table, query) => fetchRows(table, query).catch(e => { console.warn('[prerender]', e.message); return []; });
const fmtDate = d => new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Amsterdam' });

const pages = []; // voor sitemap
function write(path, html, inSitemap = true) {
  const file = path === '/' ? join(DIST, 'index.html') : join(DIST, path, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  if (inSitemap) pages.push(path);
}

const playCta = (label = 'Play free now') => `<a class="cta" href="/">${label} →</a>`;

async function main() {
  const [posts, questions] = await Promise.all([
    rows('posts', 'select=*&status=eq.published&order=published_at.desc'),
    rows('questions', 'select=question,theme,level,type&level=eq.Sweet&limit=400'),
  ]);

  /* ---------- Themapagina's ---------- */
  const THEMES = [
    { path: '/truth-or-dare-for-couples', theme: 'lovers', h1: 'Truth or dare for couples',
      title: 'Truth or Dare for Couples · Free naughty game | Lick or Lie',
      desc: 'A free truth or dare game for couples that starts sweet and turns spicy. No app, no account. Play on one phone tonight.',
      intro: 'Turn date night into something you will talk about for weeks. Lick or Lie starts with sweet questions and slowly levels up through Flirty, Sexy and Naughty to Wet & Wild, so you both set the pace. Everything is about the two of you.' },
    { path: '/truth-or-dare-for-friends', theme: 'friends', h1: 'Truth or dare for friends',
      title: 'Truth or Dare for Friends · Free adult party game | Lick or Lie',
      desc: 'Daring truth or dare for adult friends and parties. Bold questions, cheeky dares, free in your browser. 18+.',
      intro: 'Pre-drinks, a bachelorette or a night in: add everyone\'s name and pass the phone around. Truths get personal, dares get bold, and the game levels up the longer you play. Every player gets passes and a joker, because no is always a full answer.' },
    { path: '/truth-or-dare-for-swingers', theme: '🍍', h1: 'Truth or dare for swingers 🍍',
      title: 'Swingers Truth or Dare · Spicy party game | Lick or Lie',
      desc: 'The spicy truth or dare for open-minded couples and swingers parties. Free, private, no account. 18+.',
      intro: 'Made for open-minded couples and lifestyle parties. Cards match players by gender and orientation, missions get people mingling, and the heat rises from Sweet to Wet & Wild. Agree on a safeword and enjoy.' },
  ];
  for (const t of THEMES) {
    const sample = questions.filter(q => q.theme === t.theme).slice(0, 8);
    write(t.path, layout({
      path: t.path, title: t.title, description: t.desc,
      body: `<h1>${esc(t.h1)}</h1><p class="lead">${esc(t.intro)}</p>${playCta()}
<h2>How it works</h2><p>Add 2 or more players, pick a theme and start. Each turn is a truth or a dare. After a while the level goes up: Sweet 🍒 → Flirty 😘 → Sexy 🍑 → Naughty 🥵 → Wet &amp; Wild 💦. Names stay on your phone; nothing is stored.</p>
${sample.length ? `<h2>A taste of the Sweet level</h2>${sample.map(q => `<div class="card">${esc(q.type === 'dare' ? 'Dare' : 'Truth')}: ${esc(String(q.question).replace(/\[partner\]/g, 'your partner'))}</div>`).join('')}` : ''}
${playCta('Start the game')}
<p class="muted">Looking for a party tonight? See the <a href="/adult-party-lifestyle-agenda/">party agenda</a>.</p>`,
      jsonld: [{ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Lick or Lie', url: SITE, applicationCategory: 'GameApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' } }],
    }));
  }

  /* ---------- Agenda + clubs (en + nl) ---------- */

  /* ---------- Blog ---------- */
  write('/blog', layout({
    path: '/blog', title: 'Blog · Tips for spicy nights, parties and couples | Lick or Lie',
    description: 'Stories and tips about truth or dare, swingers parties, first club visits and spicing things up as a couple.',
    body: `<h1>Blog</h1><ul class="list">${posts.map(p => `<li><a href="/blog/${slug(p.title)}/"><span class="t">${esc(p.title)}</span>${p.excerpt ? `<br><span class="muted">${esc(p.excerpt)}</span>` : ''}</a></li>`).join('') || '<li>Stories are coming soon.</li>'}</ul>`,
  }));
  for (const p of posts) {
    const path = `/blog/${slug(p.title)}`;
    write(path, layout({
      path, title: `${p.title} | Lick or Lie`, description: (p.excerpt || String(p.body).slice(0, 150)).replace(/\s+/g, ' '),
      body: `<article><h1>${esc(p.title)}</h1><p class="muted">${esc(fmtDate(p.published_at))}</p>${p.image_url ? `<img src="${esc(p.image_url)}" alt="" style="width:100%;border-radius:16px">` : ''}<p>${esc(p.body)}</p></article>${playCta()}`,
      jsonld: [{ '@context': 'https://schema.org', '@type': 'Article', headline: p.title, datePublished: p.published_at, image: p.image_url || undefined, publisher: { '@type': 'Organization', name: 'Lick or Lie' } }],
    }));
  }

  /* ---------- Onbekende adressen ---------- */
  writeFileSync(join(DIST, '404.html'), layout({
    path: '/404', noindex: true, title: 'Page not found | Lick or Lie', description: '',
    body: `<h1>This page does not exist</h1><p class="lead">Maybe it slipped away for a private dance.</p>${playCta('Play the game')}<p><a href="/adult-party-lifestyle-agenda/">See the party agenda</a></p>`,
  }));

  /* ---------- Startpagina: meta toevoegen aan de app ---------- */
  // Op het agenda-adres haalt de browser deze delen meteen op (zie appPage in site.mjs)
  const preload = readdirSync(join(DIST, 'assets')).filter(f => /^(Agenda|PlaceChip)-.*\.js$/.test(f)).map(f => `<link rel="modulepreload" crossorigin href="/assets/${f}">`).join('');
  const appHtml = readFileSync(join(DIST, 'index.html'), 'utf8').replace('</head>', `<!--agenda ${preload}--><!--seo-->
<meta name="description" content="Lick or Lie is a free truth or dare game for grown-ups: for couples, friends and swingers. Sweet to Wet &amp; Wild, on one phone, no account. 18+.">
<link rel="canonical" href="${SITE}/"><meta name="rating" content="adult">
<meta property="og:type" content="website"><meta property="og:title" content="Lick or Lie · Truth or dare for grown-ups"><meta property="og:description" content="Free truth or dare for couples, friends and swingers. 18+."><meta property="og:url" content="${SITE}/">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Lick or Lie', url: SITE, applicationCategory: 'GameApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' } })}</script><!--/seo-->
</head>`).replace('<div id="root" class="select-none"></div>', `<div id="root" class="select-none"></div>
<!--start--><noscript><h1>Lick or Lie · Truth or dare for grown-ups</h1><p>Free truth or dare for <a href="/truth-or-dare-for-couples/">couples</a>, <a href="/truth-or-dare-for-friends/">friends</a> and <a href="/truth-or-dare-for-swingers/">swingers</a>. See the <a href="/adult-party-lifestyle-agenda/">party agenda</a> or the <a href="/nl/party-agenda/" hreflang="nl">Nederlandse agenda</a>.</p></noscript><!--/start-->`);
  writeFileSync(join(DIST, 'index.html'), appHtml);
  pages.unshift('/');

  /* ---------- Spin the Bottle: de app op een eigen adres, met tekst voor zoekmachines ---------- */
  write('/spin-the-bottle', appPage(appHtml.replace(/<!--agenda [\s\S]*?-->/, ''), {
    path: '/spin-the-bottle', title: 'Spin the Bottle for Adults · Free online game | Lick or Lie',
    description: 'Free online spin the bottle for adults. The bottle picks who and with whom, the cards pick what. From Sweet to Wet & Wild, on one phone, no account. 18+.',
    body: `<div style="max-width:640px;margin:0 auto;padding:24px 20px"><h1>Spin the bottle, for grown-ups</h1><p>Add everyone's name and spin. The bottle picks who gets the next truth or dare, and with whom. It starts Sweet and works its way up to Wet &amp; Wild.</p><p>For <a href="/truth-or-dare-for-couples/">couples</a>, <a href="/truth-or-dare-for-friends/">friends</a> and <a href="/truth-or-dare-for-swingers/">swingers</a>. Free, on one phone, no account. 18+.</p></div>`,
    jsonld: [{ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Spin the Bottle by Lick or Lie', url: `${SITE}/spin-the-bottle/`, applicationCategory: 'GameApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' } }],
  }));

  /* ---------- Sitemap + robots ---------- */
  // sitemap.xml verwijst naar de vaste pagina's en naar de live agendapagina's (api/agenda.js).
  writeFileSync(join(DIST, 'sitemap-pages.xml'), sitemap(pages));
  writeFileSync(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['pages', 'agenda'].map(n => `<sitemap><loc>${SITE}/sitemap-${n}.xml</loc></sitemap>`).join('\n')}\n</sitemapindex>\n`);
  writeFileSync(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${SITE}/sitemap.xml\n`);
  console.log(`[prerender] ${pages.length} pages, ${posts.length} posts`);
}

main().catch(e => { console.warn('[prerender] failed, app still builds:', e); });
