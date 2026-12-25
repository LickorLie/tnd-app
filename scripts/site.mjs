// Gedeeld door de build (prerender.mjs) en de live agendapagina's (api/agenda.js).
import { readFileSync } from 'node:fs';

export const SITE = 'https://www.lickorlie.com';
const src = readFileSync(new URL('../src/utils/supabase.ts', import.meta.url), 'utf8');
const SB_URL = src.match(/https:\/\/[a-z0-9]+\.supabase\.co/)?.[0];
const SB_KEY = src.match(/eyJ[\w-]+\.[\w-]+\.[\w-]+/)?.[0];

export async function rows(table, query) {
  const r = await fetch(`${SB_URL}/rest/v1/${table}?${query}`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } });
  if (!r.ok) throw new Error(`${table}: ${r.status}`);
  return r.json();
}

export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const CSS = `
:root{color-scheme:dark;--bg:#130A10;--surface:#2A0F1F;--line:rgba(246,235,221,.14);--line-strong:rgba(246,235,221,.28);--text:#F6EBDD;--muted:#A89795;--accent:#D01A45;--on-accent:#F6EBDD;--display:#E11D48;--accent-text:#FF6B8A;--soft:#401124;--on-soft:#F7C6C0;--focus:#F7C6C0;--r-card:18px;--r-btn:12px}
*{box-sizing:border-box}body{margin:0;background:var(--bg) radial-gradient(70% 45% at 50% 0%,rgba(225,29,72,.14),transparent 70%) no-repeat;color:var(--text);font:16px/1.6 Manrope,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
main{max-width:720px;margin:0 auto;padding:24px 20px 64px}
header{display:flex;justify-content:space-between;align-items:center;max-width:720px;margin:0 auto;padding:16px 20px}
.logo{font:550 22px Fraunces,Georgia,serif;color:var(--text);text-decoration:none}.logo i{color:var(--display);font-weight:500}
nav a{color:var(--muted);text-decoration:none;font-size:14px;margin-left:14px}nav a:hover{color:var(--text)}
h1{font:450 40px/1.1 Fraunces,Georgia,serif;margin:16px 0 12px}h2{font:450 28px/1.2 Fraunces,Georgia,serif;margin:36px 0 12px}
.lead{color:var(--muted);font-size:18px}.muted{color:var(--muted);font-size:14px}
.cta{display:inline-block;background:var(--accent);color:var(--on-accent);font-weight:600;padding:14px 22px;border-radius:var(--r-btn);text-decoration:none;margin:12px 0}
ul.list{list-style:none;padding:0;margin:0}ul.list li{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-card);padding:14px 16px;margin:10px 0}
ul.list a{color:var(--text);text-decoration:none}.t{font-weight:600}.chips a{display:inline-block;background:var(--surface);border:1px solid var(--line-strong);border-radius:999px;padding:6px 12px;margin:4px 4px 0 0;color:var(--text);text-decoration:none;font-size:14px}
a{color:var(--accent-text)}
.card{background:var(--soft);color:var(--on-soft);border-radius:var(--r-card);padding:14px 16px;margin:10px 0}footer{max-width:720px;margin:0 auto;padding:24px 20px;color:var(--muted);font-size:13px}
article p{white-space:pre-line}`;

const NAV = [['/adult-party-lifestyle-agenda', 'Agenda'], ['/clubs', 'Clubs'], ['/blog', 'Blog']];
const FOOTER = {
  en: "18+ only. Lick or Lie is a free truth or dare game for adults. Event details come from the organisers' own websites; always check with the organiser before you go.",
  nl: 'Alleen voor 18+. Lick or Lie is een gratis truth or dare-spel voor volwassenen. De gegevens komen van de websites van de organisatoren; controleer ze altijd voor je gaat.',
};

const meta = ({ path, title, description, jsonld = [], alternates, noindex = false }) => {
  const url = SITE + (path === '/' ? '/' : path + '/');
  return `<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}"><meta name="rating" content="adult">${noindex ? '<meta name="robots" content="noindex,follow">' : ''}
${alternates ? `<link rel="alternate" hreflang="en" href="${SITE}${alternates.en}/"><link rel="alternate" hreflang="nl" href="${SITE}${alternates.nl}/"><link rel="alternate" hreflang="x-default" href="${SITE}${alternates.en}/">` : ''}
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${url}"><meta property="og:site_name" content="Lick or Lie">
${jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('')}`;
};

/* De app zelf (dist/index.html), met eigen titel en alvast de inhoud erin; de app neemt die over na het laden */
export function appPage(shell, page) {
  return shell
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, () => meta(page))
    .replace(/<!--agenda ([\s\S]*?)-->/, '$1')
    .replace(/<!--start-->[\s\S]*?<!--\/start-->/, '')
    .replace(/(<div id="root"[^>]*>)<\/div>/, (_, open) => `${open}${page.body}</div>`);
}

export function layout({ path, title, description, body, jsonld = [], lang = 'en', alternates, noindex = false, nav = NAV }) {
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${meta({ path, title, description, jsonld, alternates, noindex })}
<meta name="theme-color" content="#130A10"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta property="og:image" content="${SITE}/og-image.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..600;1,9..144,400..600&family=Manrope:wght@400;600&display=swap" media="print" onload="this.media='all'"><noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..600;1,9..144,400..600&family=Manrope:wght@400;600&display=swap"></noscript>
<style>${CSS}</style>
</head><body>
<header><a class="logo" href="/">Lick <i>or</i> Lie 👅</a><nav>${nav.map(([href, label]) => `<a href="${href}/">${esc(label)}</a>`).join('')}</nav></header>
<main>${body}</main>
<footer>${FOOTER[lang]}</footer>
</body></html>`;
}

export const sitemap = (paths, lastmod = new Date().toISOString().slice(0, 10)) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...new Set(paths)].map(p => `<url><loc>${SITE}${p === '/' ? '/' : p + '/'}</loc><lastmod>${lastmod}</lastmod></url>`).join('\n')}\n</urlset>\n`;
