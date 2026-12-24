// Agenda- en clubpagina's voor Google, in het Engels (/) en Nederlands (/nl/).
import { readFileSync } from 'node:fs';

const SITE = 'https://www.lickorlie.com';
const MIN_CITY_EVENTS = 5;

// Tijdzones worden gedeeld met de app (src/utils/eventTime.ts).
const ZONES = JSON.parse(readFileSync(new URL('../src/utils/eventZones.json', import.meta.url), 'utf8'));
const tzOf = e => {
  if (e.country !== 'US') return ZONES.countries[e.country] || 'Europe/Amsterdam';
  // Knoxville ligt in Eastern, Sparta (TN) in Central; de rest van de VS valt terug op Eastern.
  if (e.city === 'Sparta') return 'America/Chicago';
  return Object.keys(ZONES.US).find(tz => ZONES.US[tz].includes(e.region)) || 'America/New_York';
};

const T = {
  en: {
    base: '', locale: 'en-GB',
    home: 'Party agenda', clubs: 'Clubs', worldwide: 'worldwide', weekendPath: 'this-weekend',
    country: c => new Intl.DisplayNames('en', { type: 'region' }).of(c),
    inThe: n => (/^(Netherlands|United)/.test(n) ? `the ${n}` : n),
    agendaTitle: 'Swingers & adult party agenda worldwide | Lick or Lie',
    agendaDesc: n => `${n} upcoming swingers parties, couples club nights and kinky events in the Netherlands, Belgium, the United States and beyond.`,
    agendaH1: 'Party agenda 📅', agendaLead: 'Swingers parties, couples club nights and kinky events worldwide, with links to the organisers. Pick your country or region.',
    placeTitle: n => `Swingers parties & clubs in ${n} | Party agenda | Lick or Lie`,
    placeDesc: (n, e, p) => `Swingers parties, couples clubs and adult events in ${n}: ${e} upcoming parties and ${p} clubs and organisers.`,
    placeH1: n => `Swingers parties in ${n}`, placeLead: n => `Upcoming swingers parties, club nights and kinky events in ${n}, with links to the organisers.`,
    weekendTitle: d => `Swingers parties this weekend (${d}) | Lick or Lie`, weekendH1: 'Swingers parties this weekend',
    weekendLead: d => `All parties in the agenda for ${d}, by country.`, weekendLink: 'Parties this weekend',
    clubsTitle: 'Swingers clubs & couples clubs worldwide | Lick or Lie', clubsH1: 'Clubs & saunas',
    clubsDesc: n => `${n} swingers clubs, couples clubs, erotic saunas and party organisers, by country and region.`,
    clubsLead: 'Couples clubs, swingers clubs, erotic saunas and party organisers, by country and region.',
    clubTitle: (n, c) => `${n}${c ? ` ${c}` : ''}: party agenda and info | Lick or Lie`,
    clubDesc: (n, c, e) => `${n}${c ? ` in ${c}` : ''}: ${e ? `${e} upcoming parties with dates and times` : 'location and official website'}.`,
    upcoming: 'Upcoming parties', clubList: 'Clubs and organisers', regions: 'Regions', countries: 'Countries', cities: 'Cities', website: 'Official website',
    none: 'No parties announced yet.', cta: 'See parties near me', all: 'Full party agenda', more: n => `More parties in ${n}`, other: 'Nederlands',
    check: 'Always check date, entry rules and dress code with the organiser.',
  },
  nl: {
    base: '/nl', locale: 'nl-NL',
    home: 'Agenda', clubs: 'Clubs', worldwide: 'wereldwijd', weekendPath: 'dit-weekend',
    country: c => new Intl.DisplayNames('nl', { type: 'region' }).of(c),
    inThe: n => (/^Verenigd/.test(n) ? (n === 'Verenigd Koninkrijk' ? `het ${n}` : `de ${n}`) : n),
    agendaTitle: 'Swingersfeesten en parenclub agenda | Lick or Lie',
    agendaDesc: n => `${n} aankomende swingersfeesten, parenclub-avonden en kinky party's in Nederland, België en daarbuiten.`,
    agendaH1: 'Swingers agenda 📅', agendaLead: 'Swingersfeesten, avonden in parenclubs en kinky party\'s, met links naar de organisatoren. Kies je land of provincie.',
    placeTitle: n => `Parenclubs en swingersfeesten in ${n} | Agenda | Lick or Lie`,
    placeDesc: (n, e, p) => `Parenclubs, swingersfeesten en erotische party's in ${n}: ${e} aankomende feesten en ${p} clubs en organisatoren.`,
    placeH1: n => `Parenclubs en swingersfeesten in ${n}`, placeLead: n => `Aankomende swingersfeesten, clubavonden en kinky party's in ${n}, met links naar de organisatoren.`,
    weekendTitle: d => `Swingersfeesten dit weekend (${d}) | Lick or Lie`, weekendH1: 'Swingersfeesten dit weekend',
    weekendLead: d => `Alle feesten in de agenda voor ${d}, per land.`, weekendLink: 'Feesten dit weekend',
    clubsTitle: 'Parenclubs en swingersclubs in Nederland en België | Lick or Lie', clubsH1: 'Parenclubs, swingersclubs en sauna\'s',
    clubsDesc: n => `${n} parenclubs, swingersclubs, erotische sauna's en organisatoren, per land en provincie.`,
    clubsLead: 'Parenclubs, swingersclubs, erotische sauna\'s en organisatoren, per land en provincie.',
    clubTitle: (n, c) => `${n}${c ? ` ${c}` : ''}: agenda en info | Lick or Lie`,
    clubDesc: (n, c, e) => `${n}${c ? ` in ${c}` : ''}: ${e ? `${e} aankomende feesten met datum en tijd` : 'locatie en officiële website'}.`,
    upcoming: 'Aankomende feesten', clubList: 'Clubs en organisatoren', regions: 'Regio\'s', countries: 'Landen', cities: 'Steden', website: 'Officiële website',
    none: 'Nog geen feesten aangekondigd.', cta: 'Bekijk feesten bij mij in de buurt', all: 'Volledige agenda', more: n => `Meer feesten in ${n}`, other: 'English',
    check: 'Controleer datum, toegangsregels en dresscode altijd bij de organisator.',
  },
};

/* Aanstaande vrijdag t/m zondag; op vrijdag, zaterdag en zondag het lopende weekend. */
export function weekendDays(now = new Date()) {
  const local = new Date(now.toLocaleDateString('en-CA', { timeZone: 'Europe/Amsterdam' }) + 'T12:00:00Z');
  const day = local.getUTCDay();
  const toFriday = day === 0 ? -2 : 5 - day;
  return [0, 1, 2].map(i => new Date(local.getTime() + (toFriday + i) * 864e5).toISOString().slice(0, 10));
}

export function writeAgendaPages({ events, places, write, layout, esc, slug }) {
  // Dezelfde club kan twee keer in de database staan: één pagina per naam + land.
  const clubs = [];
  const byKey = new Map();
  for (const p of places) {
    const key = `${slug(p.name)}|${p.country}`;
    if (!byKey.has(key)) { byKey.set(key, p); clubs.push(p); }
  }
  const usedSlugs = new Set();
  const clubSlug = new Map();
  for (const c of clubs) {
    let s = slug(c.name);
    if (usedSlugs.has(s)) s = slug(`${c.name} ${c.city || c.country}`);
    usedSlugs.add(s);
    clubSlug.set(c, s);
  }
  const clubOf = e => byKey.get(`${slug(e.venue || '')}|${e.country}`);
  const localDay = e => new Date(e.starts_at).toLocaleDateString('en-CA', { timeZone: tzOf(e) });
  const count = (list, f) => list.filter(f).length;
  const uniq = list => [...new Set(list.filter(Boolean))];

  const countries = uniq([...events, ...clubs].map(x => x.country))
    .sort((a, b) => count(events, e => e.country === b) - count(events, e => e.country === a) || count(clubs, c => c.country === b) - count(clubs, c => c.country === a));
  const regionsOf = c => uniq([...events, ...clubs].filter(x => x.country === c).map(x => x.region)).sort();
  const taken = new Set([...countries.map(c => slug(T.en.country(c))), ...countries.flatMap(regionsOf).map(slug)]);
  const cities = uniq(events.map(e => e.city && !/secret/i.test(e.city) && `${e.city}|${e.country}`)).map(k => {
    const [city, country] = k.split('|');
    const ev = events.filter(e => e.city === city && e.country === country);
    return { city, country, ev };
  }).filter(c => c.ev.length >= MIN_CITY_EVENTS && uniq(c.ev.map(e => e.venue)).length >= 2 && !taken.has(slug(c.city)));
  const weekend = weekendDays();

  for (const lang of ['en', 'nl']) {
    const t = T[lang], o = T[lang === 'en' ? 'nl' : 'en'];
    const agenda = `${t.base}/party-agenda`;
    const clubPath = c => `${t.base}/clubs/${clubSlug.get(c)}`;
    const countryPath = c => `${agenda}/${slug(T.en.country(c))}`;
    const name = c => t.country(c);

    const when = e => {
      const tz = tzOf(e), d = new Date(e.starts_at);
      const date = d.toLocaleDateString(t.locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: tz });
      const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz });
      // 00:00 betekent in de bron: begintijd onbekend.
      return time === '00:00' ? date : `${date} · ${time}`;
    };
    const eventLi = (e, withVenue = true) => {
      const c = clubOf(e);
      const venue = withVenue ? ` · ${c ? `<a href="${clubPath(c)}/" style="text-decoration:underline">${esc(e.venue)}</a>` : esc(e.venue)}${e.city ? `, ${esc(e.city)}` : ''}` : '';
      return `<li><a href="${esc(e.url || '#')}" rel="nofollow noopener" target="_blank"><span class="t">${esc(e.title)}</span></a><br><span class="muted">${esc(when(e))}${venue}</span></li>`;
    };
    const eventList = (list, withVenue) => `<ul class="list">${list.map(e => eventLi(e, withVenue)).join('') || `<li>${t.none}</li>`}</ul>`;
    const clubLi = c => `<li><a href="${clubPath(c)}/"><span class="t">${esc(c.name)}</span></a><br><span class="muted">${esc([c.city, c.category].filter(Boolean).join(' · '))}</span></li>`;
    const clubList = list => `<ul class="list">${list.map(clubLi).join('')}</ul>`;
    const chips = links => `<p class="chips">${links.map(([href, label]) => `<a href="${href}/">${esc(label)}</a>`).join('')}</p>`;
    const cta = `<a class="cta" href="/">${t.cta} →</a>`;
    const crumbs = items => ({
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: items.map(([href, label], i) => ({ '@type': 'ListItem', position: i + 1, name: label, item: `${SITE}${href}/` })),
    });

    const page = (rel, { index = true, relOther = rel, ...rest }) => {
      const path = t.base + rel, other = o.base + relOther;
      const alt = lang === 'en' ? { en: path, nl: other } : { en: other, nl: path };
      write(path, layout({
        path, lang, alternates: alt, noindex: !index, ...rest,
        nav: [[agenda, t.home], [`${t.base}/clubs`, t.clubs], [other, t.other]],
      }), index);
    };

    const countryChips = chips(countries.map(c => [countryPath(c), name(c)]));
    page('/party-agenda', {
      title: t.agendaTitle, description: t.agendaDesc(events.length),
      body: `<h1>${t.agendaH1}</h1><p class="lead">${t.agendaLead}</p>${cta}
<p><a href="${agenda}/${t.weekendPath}/">${t.weekendLink}</a></p>
<h2>${t.countries}</h2>${countryChips}
${cities.length ? `<h2>${t.cities}</h2>${chips(cities.map(c => [`${agenda}/${slug(c.city)}`, c.city]))}` : ''}
<h2>${t.upcoming}</h2>${eventList(events.slice(0, 60))}`,
    });

    const placePage = (rel, label, ev, cl, trail, extra = '') => page(rel, {
      index: ev.length + cl.length > 1,
      title: t.placeTitle(label), description: t.placeDesc(label, ev.length, cl.length),
      body: `<h1>${esc(t.placeH1(label))}</h1><p class="lead">${esc(t.placeLead(label))}</p>${cta}${extra}
<h2>${t.upcoming}</h2>${eventList(ev)}
${cl.length ? `<h2>${t.clubList}</h2>${clubList(cl)}` : ''}
<p><a href="${agenda}/">${t.all}</a></p>`,
      jsonld: [crumbs([[agenda, t.home], ...trail])],
    });

    for (const c of countries) {
      const label = t.inThe(name(c)), regions = regionsOf(c);
      const regionChips = regions.length > 1 ? `<h2>${t.regions}</h2>${chips(regions.map(r => [`${agenda}/${slug(r)}`, r]))}` : '';
      placePage(`/party-agenda/${slug(T.en.country(c))}`, label, events.filter(e => e.country === c), clubs.filter(p => p.country === c), [[countryPath(c), name(c)]], regionChips);
      for (const r of regions) {
        const inRegion = x => x.region === r && x.country === c;
        placePage(`/party-agenda/${slug(r)}`, r.replace(' (BE)', lang === 'nl' ? ' (België)' : ' (Belgium)'), events.filter(inRegion), clubs.filter(inRegion),
          [[countryPath(c), name(c)], [`${agenda}/${slug(r)}`, r]], `<p><a href="${countryPath(c)}/">${esc(t.more(label))}</a></p>`);
      }
    }
    for (const { city, country, ev } of cities) {
      placePage(`/party-agenda/${slug(city)}`, city, ev, clubs.filter(p => p.city === city && p.country === country),
        [[countryPath(country), name(country)], [`${agenda}/${slug(city)}`, city]]);
    }

    const we = events.filter(e => weekend.includes(localDay(e)));
    const fmt = d => new Date(`${d}T12:00:00Z`).toLocaleDateString(t.locale, { day: 'numeric', month: 'long', timeZone: 'UTC' });
    const range = `${fmt(weekend[0])} – ${fmt(weekend[2])}`;
    page(`/party-agenda/${t.weekendPath}`, {
      relOther: `/party-agenda/${o.weekendPath}`, index: we.length > 0,
      title: t.weekendTitle(range), description: `${t.weekendH1}: ${we.length}. ${t.weekendLead(range)}`,
      body: `<h1>${t.weekendH1}</h1><p class="lead">${esc(t.weekendLead(range))}</p>${cta}
${countries.filter(c => we.some(e => e.country === c)).map(c => `<h2>${esc(name(c))}</h2>${eventList(we.filter(e => e.country === c))}`).join('') || `<p>${t.none}</p>`}
<p><a href="${agenda}/">${t.all}</a></p>`,
    });

    page('/clubs', {
      title: t.clubsTitle, description: t.clubsDesc(clubs.length),
      body: `<h1>${esc(t.clubsH1)}</h1><p class="lead">${esc(t.clubsLead)}</p>${cta}
${[...countries].sort((a, b) => (lang === 'nl' ? ['NL', 'BE'].includes(b) - ['NL', 'BE'].includes(a) : 0)).map(c => {
  const inCountry = clubs.filter(p => p.country === c);
  if (!inCountry.length) return '';
  const groups = [...regionsOf(c), null].map(r => [r, inCountry.filter(p => (p.region || null) === r)]).filter(([, l]) => l.length);
  return `<h2><a href="${countryPath(c)}/">${esc(name(c))}</a></h2>${groups.map(([r, l]) => `${r ? `<h3><a href="${agenda}/${slug(r)}/">${esc(r)}</a></h3>` : ''}${clubList(l)}`).join('')}`;
}).join('')}`,
    });

    for (const c of clubs) {
      const ev = events.filter(e => clubOf(e) === c);
      const city = c.city && !/secret/i.test(c.city) && slug(c.city) !== slug(T.en.country(c.country)) ? c.city : '';
      const shownCity = city && !slug(c.name).includes(slug(city)) ? city : '';
      const url = `${SITE}${clubPath(c)}/`;
      page(`/clubs/${clubSlug.get(c)}`, {
        // Zonder feesten staat er te weinig op de pagina voor Google; bezoekers kunnen hem wel openen.
        index: ev.length > 0,
        title: t.clubTitle(c.name, shownCity), description: t.clubDesc(c.name, city, ev.length),
        body: `<h1>${esc(c.name)}</h1><p class="muted">${esc([city, c.region, name(c.country), c.category].filter(Boolean).join(' · '))}</p>
${c.description ? `<p class="lead">${esc(c.description)}</p>` : ''}
${c.url ? `<p><a href="${esc(c.url)}" rel="nofollow noopener" target="_blank">${t.website} ↗</a></p>` : ''}
<h2>${t.upcoming}</h2>${eventList(ev, false)}<p class="muted">${t.check}</p>
<p><a href="${countryPath(c.country)}/">${esc(t.more(t.inThe(name(c.country))))}</a></p>${cta}`,
        jsonld: [
          crumbs([[`${t.base}/clubs`, t.clubs], [clubPath(c), c.name]]),
          ...ev.filter(() => city).slice(0, 40).map(e => ({
            '@context': 'https://schema.org', '@type': 'Event', name: e.title, startDate: startDate(e),
            eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', eventStatus: 'https://schema.org/EventScheduled',
            location: { '@type': 'Place', name: c.name, address: { '@type': 'PostalAddress', addressLocality: city, addressRegion: c.region || undefined, addressCountry: c.country } },
            organizer: { '@type': 'Organization', name: c.name, url: c.url || undefined }, url, typicalAgeRange: '18-',
          })),
        ],
      });
    }
  }
}

/* Lokale datum bij onbekende begintijd, anders het exacte moment. */
function startDate(e) {
  const tz = tzOf(e), d = new Date(e.starts_at);
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz });
  return time === '00:00' ? d.toLocaleDateString('en-CA', { timeZone: tz }) : e.starts_at;
}
