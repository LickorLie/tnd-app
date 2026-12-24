#!/usr/bin/env python3
"""Werkt de agenda bij vanaf de eigen agendapagina's van de clubs.

  python3 scripts/update_agenda.py           proefronde: toont verschillen, schrijft niets
  python3 scripts/update_agenda.py --apply   schrijft naar Supabase (SUPABASE_SERVICE_ROLE_KEY nodig)

Regels:
- Alleen sites van clubs zelf, met respect voor robots.txt.
- Er wordt nooit iets verwijderd. Verdwenen feesten met source 'auto' gaan op inactief;
  met de hand ingevoerde feesten (source 'bron') worden alleen gemeld.
- Faalt een club of lijkt de uitkomst vreemd, dan blijft die club ongemoeid en eindigt het
  script met code 1, zodat GitHub een mail stuurt.
"""
import difflib, html, json, os, re, sys, urllib.error, urllib.parse, urllib.request, urllib.robotparser
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

UA = 'LickOrLieAgenda/1.0 (+https://www.lickorlie.com)'
HORIZON_DAYS = 180
# Geen feest voor bezoekers: gesloten, verhuurd, schoonmaak, introductie-avonden.
CLOSED = re.compile(r'\b(closed|gesloten\w*|ferm[ée]e?|cancell?ed|geannuleerd|private (?:event|rental|party)\w*|priv[ée]feest|reservedv?|clean-?up day|orientation|volunteer training)\b|^thank you', re.I)
MONTHS = {m: i % 12 + 1 for i, m in enumerate(
    'jan feb mrt apr mei jun jul aug sep okt nov dec jan feb mar apr may jun jul aug sep oct nov dec'.split())}
AMS, BRU = 'Europe/Amsterdam', 'Europe/Brussels'
ET, CT, MT, PT = 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles'


def fetch(url, data=None, headers=None, method=None):
    req = urllib.request.Request(url, data=data, headers={'User-Agent': UA, **(headers or {})}, method=method)
    with urllib.request.urlopen(req, timeout=25) as r:
        return r.read().decode('utf-8', 'replace')


def allowed(url):
    p = urllib.parse.urlparse(url)
    try:
        txt = fetch(f'{p.scheme}://{p.netloc}/robots.txt')
    except urllib.error.HTTPError as e:
        return e.code in (404, 410)
    rp = urllib.robotparser.RobotFileParser()
    rp.parse([] if '<html' in txt.lower() else txt.splitlines())
    return rp.can_fetch(UA, url)


def text(s):
    return ' '.join(html.unescape(re.sub(r'<[^>]+>', ' ', html.unescape(s or ''))).split())


def month(s):
    s = s.lower()
    return MONTHS['mrt' if s.startswith('maa') else s[:3]]


def near_date(day, mon, today=None):
    """Datum zonder jaartal: het jaar dat het dichtst bij vandaag + 4 maanden ligt."""
    today = today or date.today()
    options = []
    for y in (today.year - 1, today.year, today.year + 1):
        try:
            options.append(date(y, mon, day))
        except ValueError:
            pass
    return min(options, key=lambda d: abs((d - today).days - 120))


def clock(s):
    """'8:30 pm', '20.30', '21:00 u' -> (uur, minuut); None als er geen tijd staat."""
    m = re.search(r'(\d{1,2})(?:[:.](\d\d))?\s*([ap])\.?m\b|(\d{1,2})[:.](\d\d)', s or '', re.I)
    if not m:
        return None
    if m[3]:
        return int(m[1]) % 12 + (12 if m[3].lower() == 'p' else 0), int(m[2] or 0)
    return int(m[4]), int(m[5])


def ev(title, day, time, url):
    """Lokale begintijd; 00:00 betekent in de app: begintijd onbekend."""
    h, m = time or (0, 0)
    return {'title': text(title), 'local': datetime(day.year, day.month, day.day, h, m), 'url': url}


# ---------- Lezers per formaat ----------
def tribe(src):
    base = src['url'].rstrip('/') + '/wp-json/tribe/events/v1/events?per_page=50'
    out, page = [], 1
    while page <= 5:
        d = json.loads(fetch(f'{base}&page={page}'))
        for e in d['events']:
            s = datetime.fromisoformat(e['start_date'])
            item = ev(e['title'], s, None if e['all_day'] else (s.hour, s.minute), e['url'])
            v = e.get('venue')
            item['place'] = v.get('city') if isinstance(v, dict) else None
            out.append(item)
        if page >= d.get('total_pages', 1):
            break
        page += 1
    return out


def wix(src):
    h = fetch(src['url'])
    m = re.search(r'<script type="application/json" id="wix-warmup-data">(.*?)</script>', h, re.S)
    if not m:
        raise ValueError('geen Wix-gegevens op de pagina')
    found = {}

    def walk(o):
        if isinstance(o, dict):
            if 'title' in o and isinstance(o.get('scheduling'), dict):
                found[o.get('id') or o['slug']] = o
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    walk(json.loads(m[1]))
    p = urllib.parse.urlparse(src['url'])
    out = []
    for o in found.values():
        c = o['scheduling'].get('config') or {}
        if c.get('scheduleTbd') or not c.get('startDate'):
            continue
        s = datetime.fromisoformat(c['startDate'].replace('Z', '+00:00')).astimezone(ZoneInfo(src['tz']))
        # Het pad verschilt per site (/event-details/, /events/, /details-en-registratie/).
        link = re.search(rf"https?://{re.escape(p.netloc)}/[\w-]+/{re.escape(o['slug'])}(?=[\"'?&<\\\\])", h)
        out.append(ev(o['title'], s, (s.hour, s.minute), link[0] if link else src['url']))
    return out


def ics(src):
    raw = re.sub(r'\r?\n[ \t]', '', fetch(src['url']))
    out = []
    for b in raw.split('BEGIN:VEVENT')[1:]:
        f = {}
        for line in b.splitlines():
            k, _, v = line.partition(':')
            f.setdefault(k.split(';')[0], v)
        if 'RRULE' in f:
            raise ValueError('herhalende afspraken (RRULE) worden niet ondersteund')
        m = re.match(r'(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d\d(Z?))?', f.get('DTSTART', ''))
        if not m or f.get('STATUS') == 'CANCELLED':
            continue
        s = datetime(*map(int, m.group(1, 2, 3)), int(m[4] or 0), int(m[5] or 0))
        if m[6]:
            s = s.replace(tzinfo=timezone.utc).astimezone(ZoneInfo(src['tz']))
        out.append(ev(re.sub(r'\\(.)', r'\1', f.get('SUMMARY', '')), s, (s.hour, s.minute) if m[4] else None, f.get('URL') or src['url']))
    return out


def secrets(src):
    out = []
    for b in fetch(src['url']).split('data-date-start="')[1:]:
        link, title = re.search(r'href="([^"]+\.event)"', b), re.search(r'card__title">(.*?)</h3>', b, re.S)
        if link and title:
            out.append(ev(title[1], date.fromisoformat(b[:10]), clock(text(title[1])), urllib.parse.urljoin(src['url'], link[1])))
    return out


def tabu(src):
    out = []
    for b in fetch(src['url']).split('itemtype="http://schema.org/Event"')[1:]:
        t = re.search(r'itemprop="url" href="([^"]+)"[^>]*>(.*?)</a>', b, re.S)
        d = re.search(r'(?:From|On)\s*<b>(\w+) (\d+), (\d{4})([^<]*)</b>', b)
        if t and d:
            out.append(ev(t[2], date(int(d[3]), month(d[1]), int(d[2])), clock(d[4]), urllib.parse.urljoin(src['url'], t[1])))
    return out


def p2g(src):
    out, first = [], date.today().replace(day=1)
    for _ in range(3):
        page = fetch(f"{src['url']}?month={first.month}&year={first.year}")
        for b in re.split(r'<div class="event (?=closed|p-)', page)[1:]:
            d = re.search(r'class="num">(\d+)</span>', b)
            t = re.search(r'<h3[^>]*>(.*?)</h3>', b, re.S)
            i = re.search(r'data-bs-target="(#event-\d+)"', b)
            if d and t and i and not b.startswith('closed'):
                tm = re.search(r'class="time">(.*?)</span>', b, re.S)
                title = text(t[1])
                out.append(ev(title.capitalize() if title.isupper() else title, first.replace(day=int(d[1])), clock(text(tm[1])) if tm else None,
                              f"{src['url']}?month={first.month}&year={first.year}{i[1]}"))
        first = (first + timedelta(days=32)).replace(day=1)
    return out


def amai(src):
    out = []
    for b in fetch(src['url']).split('<article class="event__item')[1:]:
        d = re.search(r'event__date">\s*\w+\s+(\d+)\s+(\w+)', b)
        t = re.search(r'event__title">(.*?)</span>', b, re.S)
        u = re.search(r'href="([^"]+/evenement/[^"]+)"', b)
        if d and t and u and not b.startswith(' event__item--closed'):
            tm = re.search(r'event__time[^>]*>([^<]*\d[^<]*)<', b)
            out.append(ev(t[1], near_date(int(d[1]), month(d[2])), clock(tm[1]) if tm else None, u[1]))
    return out


def eroxx(src):
    out = []
    for b in re.split(r'class="grid-content fig-p"', fetch(src['url']))[1:]:
        t = re.search(r'href="([^"]+/pages/events/\d+)">(.*?)</a>', b, re.S)
        d = re.search(r'DATUM\s*</div>\s*<div[^>]*>\s*\w+\s+(\d+)\s+(\w+)', b)
        tm = re.search(r'TIJDSTIP\s*</div>\s*<div[^>]*>([^<]*)<', b)
        if t and d:
            out.append(ev(t[2], near_date(int(d[1]), month(d[2])), clock(tm[1]) if tm else None, t[1]))
    return out


def shadows(src):
    out, first = {}, date.today().replace(day=1)
    for _ in range(3):
        for b in re.split(r'<div class="ecal__day ', fetch(f"{src['url']}?month={first:%Y-%m}"))[1:]:
            d = re.search(r'data-date="([\d-]+)"', b)
            for u, inner in re.findall(r'class="ecal__ev[^"]*"\s+href="([^"]+)"[^>]*>(.*?)</a>', b, re.S):
                t, tm = re.search(r'<b>(.*?)</b>', inner, re.S), re.search(r'<i>(.*?)</i>', inner, re.S)
                if d and t:
                    out[d[1], u] = ev(t[1], date.fromisoformat(d[1]), clock(tm[1]) if tm else None, urllib.parse.urljoin(src['url'], u))
        first = (first + timedelta(days=32)).replace(day=1)
    return list(out.values())


# Naam = exact zoals in de tabel places. Eden heeft één feed voor drie vestigingen.
EDEN = {'Euless': 'Eden (DFW)', 'San Antonio': 'Club Eden (San Antonio)', 'Oklahoma City': 'Club Eden (Oklahoma City)'}
SOURCES = [
    dict(read=tribe, url='https://edenclubs.com', tz=CT, by_city=EDEN),
    dict(read=tribe, url='https://www.bornedries.be', tz=BRU, venue='Bornedries'),
    dict(read=tribe, url='https://www.cluborganza.nl', tz=AMS, venue='Club Organza'),
    dict(read=tribe, url='https://www.saunajavali.nl', tz=AMS, venue='Sauna Javali'),
    dict(read=tribe, url='https://caligulany.com', tz=ET, venue='Caligula NY'),
    dict(read=wix, url='https://www.thewoodshedorlando.com/events-1', tz=ET, venue='The Woodshed'),
    dict(read=wix, url='https://www.twist-sf.com/upcoming-events', tz=PT, venue='Twist'),
    dict(read=wix, url='https://www.thelux.net/upcoming-events-1', tz=CT, venue='The Lux'),
    dict(read=wix, url='https://www.thechicagoroseclub.org/calendar', tz=CT, venue='The Chicago Rose Club'),
    dict(read=wix, url='https://www.electricitysocialclub.com/', tz=ET, venue='Electricity Social Club'),
    dict(read=wix, url='https://www.mmparties.com/event-list', tz=ET, venue='M&M Parties'),
    dict(read=wix, url='https://www.erosauna-euphoria.be/', tz=BRU, venue='Euphoria'),
    dict(read=ics, url='https://voodooleatherworks.com/events.ics', tz=MT, venue='Voodoo Leatherworks'),
    dict(read=secrets, url='https://www.secretsfl.com/events', tz=ET, venue='Secrets Hideaway Resort'),
    dict(read=tabu, url='https://www.tabulife.com/lifestyle-swingers-events/all-lifestyle-events.html', tz=ET, venue='Tabu Social Club'),
    dict(read=p2g, url='https://www.pleasure2gether.nl/kalender.php', tz=AMS, venue='Pleasure2gether'),
    dict(read=amai, url='https://www.clubamai.be/agenda', tz=BRU, venue='Club Amai'),
    dict(read=eroxx, url='https://www.eroxx.be/pages/events', tz=BRU, venue='Club Eroxx'),
    dict(read=shadows, url='https://www.shadowslifestyle.com/events', tz=ET, venue='Shadows Private Club'),
]


def load(src):
    """-> (bron, {club: [feesten]}, foutmelding)"""
    try:
        if not allowed(src['url']):
            return src, {}, 'robots.txt staat ophalen niet toe'
        raw = src['read'](src)
        if not raw:
            return src, {}, 'geen enkel feest gevonden'
        today = datetime.now(ZoneInfo(src['tz'])).date()
        venues, seen = defaultdict(list), set()
        for v in src.get('by_city', {}).values() or [src['venue']]:
            venues[v] = []
        for e in raw:
            v = src['by_city'].get(e.pop('place', None)) if 'by_city' in src else src['venue']
            key = (v, e['local'], e['title'].lower())
            if not v or not e['title'] or CLOSED.search(e['title']) or key in seen:
                continue
            if today <= e['local'].date() <= today + timedelta(days=HORIZON_DAYS):
                seen.add(key)
                venues[v].append(e)
        return src, dict(venues), None
    except Exception as e:  # één kapotte site mag de rest niet tegenhouden
        return src, {}, f'{type(e).__name__}: {e}'


def similar(a, b):
    n = lambda s: re.sub(r'[^a-z0-9]+', ' ', s.lower())
    return difflib.SequenceMatcher(None, n(a), n(b)).ratio()


def match(found, known, tz):
    """Koppelt per dag: eerst op tijd plus titel of adres, dan op één daarvan, dan wat er per dag overblijft op volgorde van tijd."""
    pairs, new, gone = [], [], []
    days = defaultdict(lambda: ([], []))
    for e in found:
        days[e['local'].date()][0].append(e)
    for k in known:
        k['local'] = datetime.fromisoformat(k['starts_at']).astimezone(ZoneInfo(tz)).replace(tzinfo=None)
        days[k['local'].date()][1].append(k)
    path = lambda u: re.sub(r'^https?://(www\.)?|/$', '', u or '')
    for fs, ks in days.values():
        same_time = lambda f, k: f['local'] == k['local']
        alike = lambda f, k: similar(f['title'], k['title']) > .6
        for test in (lambda f, k: same_time(f, k) and (alike(f, k) or path(f['url']) == path(k['url'])),
                     lambda f, k: '/' in path(f['url']) and path(f['url']) == path(k['url']), same_time, alike):
            for f in fs[:]:
                k = next((k for k in ks if test(f, k)), None)
                if k:
                    pairs.append((f, k)); fs.remove(f); ks.remove(k)
        fs.sort(key=lambda f: f['local']); ks.sort(key=lambda k: k['local'])
        n = min(len(fs), len(ks))
        pairs += zip(fs[:n], ks[:n])
        new += fs[n:]; gone += ks[n:]
    return pairs, new, gone


def main():
    apply = '--apply' in sys.argv
    app = (Path(__file__).parent.parent / 'src/utils/supabase.ts').read_text()
    base = re.search(r'https://[a-z0-9]+\.supabase\.co', app)[0] + '/rest/v1/'
    key = os.environ.get('SUPABASE_SERVICE_ROLE_KEY') if apply else re.search(r'eyJ[\w-]+\.[\w-]+\.[\w-]+', app)[0]
    if not key:
        sys.exit('SUPABASE_SERVICE_ROLE_KEY ontbreekt; er is niets gewijzigd.')
    auth = {'apikey': key, 'Content-Type': 'application/json', 'Prefer': 'return=minimal'}
    if key.startswith('eyJ'):
        auth['Authorization'] = f'Bearer {key}'

    def db(path, body=None, method=None):
        r = fetch(base + path, json.dumps(body).encode() if body is not None else None, auth, method)
        return json.loads(r) if r else None

    places = {p['name']: p for p in db('places?select=name,city,country,region,category,description,lat,lng')}
    since = (datetime.now(timezone.utc) - timedelta(days=1)).strftime('%Y-%m-%dT%H:%M:%SZ')
    events = defaultdict(list)
    for e in db(f'events?select=id,title,starts_at,venue,url,source,spice_level,image_url,description&active=eq.true&starts_at=gte.{since}&limit=5000'):
        events[e['venue']].append(e)

    with ThreadPoolExecutor(6) as pool:
        results = list(pool.map(load, SOURCES))

    problems, totals = [], Counter()
    for src, venues, error in results:
        if error:
            problems.append(f"{src.get('venue', src['url'])}: {error}")
        for venue, found in venues.items():
            tz, place = src['tz'], places.get(venue)
            today = datetime.now(ZoneInfo(tz)).date()
            known = [k for k in events[venue] if datetime.fromisoformat(k['starts_at']).astimezone(ZoneInfo(tz)).date() >= today]
            if not place:
                problems.append(f'{venue}: staat niet (meer) in de lijst met clubs'); continue
            # Alleen vergelijken tot de laatste datum die de club zelf toont.
            last = max((e['local'].date() for e in found), default=today)
            within = [k for k in known if datetime.fromisoformat(k['starts_at']).astimezone(ZoneInfo(tz)).date() <= last]
            if len(known) >= 3 and len(found) < len(within) / 2 or known and not found:
                problems.append(f'{venue}: maar {len(found)} feesten gevonden, {len(known)} bekend; overgeslagen'); continue
            pairs, new, gone = match(found, within, tz)
            moved = [(f, k) for f, k in pairs if f['local'] != k['local'] and (f['local'].hour or f['local'].minute)]
            shifts = Counter(f['local'] - k['local'] for f, k in moved)
            if shifts and shifts.most_common(1)[0][1] >= 3 and abs(shifts.most_common(1)[0][0]) > timedelta(hours=1):
                problems.append(f'{venue}: {len(moved)} tijden schuiven evenveel op ({shifts.most_common(1)[0][0]}); eerst nakijken, overgeslagen'); continue
            stale = [k for k in gone if k['source'] == 'auto']
            totals.update(new=len(new), moved=len(moved), same=len(pairs) - len(moved), stale=len(stale), report=len(gone) - len(stale))
            print(f'\n{venue}: {len(found)} op de site | {len(new)} nieuw | {len(moved)} andere tijd | {len(gone)} niet meer op de site')
            for f in sorted(new, key=lambda f: f['local']):
                print(f"  + {f['local']:%Y-%m-%d %H:%M}  {f['title']}")
            for f, k in moved:
                print(f"  ~ {k['local']:%Y-%m-%d %H:%M} -> {f['local']:%H:%M}  {k['title']}")
            for k in gone:
                print(f"  ? {k['local']:%Y-%m-%d %H:%M}  {k['title']}{'' if k['source'] == 'auto' else ' (handmatig, blijft staan)'}")
            if not apply:
                continue
            iso = lambda f: f['local'].replace(tzinfo=ZoneInfo(tz)).isoformat()
            common = lambda field: next(iter(Counter(k[field] for k in events[venue] if k[field]).most_common(1)), (None,))[0]
            try:
                if new:
                    db('events', [{
                        'title': f['title'][:200], 'starts_at': iso(f), 'venue': venue, 'url': f['url'], 'source': 'auto',
                        **{c: place[c] for c in ('city', 'country', 'region', 'category', 'lat', 'lng')},
                        'description': common('description') or place['description'], 'spice_level': common('spice_level') or 2, 'image_url': common('image_url'),
                    } for f in new])
                for f, k in moved:
                    db(f"events?id=eq.{k['id']}", {'starts_at': iso(f)}, 'PATCH')
                for k in stale:
                    db(f"events?id=eq.{k['id']}", {'active': False}, 'PATCH')
            except urllib.error.URLError as e:
                problems.append(f'{venue}: opslaan mislukt ({e})')

    print(f"\n{'BIJGEWERKT' if apply else 'PROEFRONDE, niets gewijzigd'}: {totals['new']} nieuw, {totals['moved']} andere tijd, "
          f"{totals['same']} ongewijzigd, {totals['stale']} op inactief, {totals['report']} handmatige feesten niet teruggevonden")
    if problems:
        print('\nNAKIJKEN:\n' + '\n'.join('  ! ' + p for p in problems))
        sys.exit(1)


if __name__ == '__main__':
    main()
