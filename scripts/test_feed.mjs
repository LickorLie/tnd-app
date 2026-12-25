// node --test scripts/test_feed.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zones from '../supabase/functions/organiser/zones.js';
import * as g from '../supabase/functions/organiser/geo.js';
import * as f from '../supabase/functions/organiser/feed.js';
const A = 'Europe/Amsterdam', now = Date.parse('2027-01-04T12:00Z');
test('adressen', async () => {
  for (const [u, c] of Object.entries({ 'https://instagram.com/club': 'social', 'www.facebook.com/x': 'social', 'https://linktr.ee/x': 'social', 'http://localhost/x': 'url', 'http://127.0.0.1': 'url', 'http://[::1]/': 'url', 'http://2130706433/': 'url', 'file:///etc/passwd': 'url', 'https://a:b@club.nl': 'url', 'https://club.nl:8080': 'url', 'javascript:alert(1)': 'url', 'check insta': 'url', 'https://db.internal': 'url', '': 'url' }))
    await assert.rejects(f.check(u), e => e.code === c, u);
  assert.equal((await f.check('webcal://club.nl/a.ics')).href, 'https://club.nl/a.ics');
  assert.equal((await f.check('club.nl/agenda')).href, 'https://club.nl/agenda');
});
test('herhalen', () => {
  assert.deepEqual(f.occurrences('2027-01-08T21:00', '1m').slice(0, 3), ['2027-01-08T21:00', '2027-02-12T21:00', '2027-03-12T21:00']);
  assert.deepEqual(f.occurrences('2027-01-29T21:00', '1m').slice(0, 3).slice(1), ['2027-02-26T21:00', '2027-03-26T21:00']);
  assert.equal(f.occurrences('2027-01-08T21:00', '1w').length, 27);
});
test('ical: tijdzones, herhaling, uitzondering, afgelast', () => {
  const ics = `BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:1\r\nDTSTART;TZID=Europe/Amsterdam:20270108T210000\r\nRRULE:FREQ=WEEKLY;COUNT=4\r\nEXDATE;TZID=Europe/Amsterdam:20270115T210000\r\nSUMMARY:Friday\\, wild\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:1\r\nRECURRENCE-ID;TZID=Europe/Amsterdam:20270122T210000\r\nDTSTART:20270123T200000Z\r\nSUMMARY:Moved\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:2\r\nDTSTART:20270201T200000Z\r\nSTATUS:CANCELLED\r\nSUMMARY:No\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:3\r\nDTSTART;VALUE=DATE:20270105\r\nRRULE:FREQ=MONTHLY;BYDAY=1TU;UNTIL=20270401\r\nSUMMARY:First\r\n  Tuesday\r\nEND:VEVENT`;
  const l = f.tidy(f.readIcs(ics, A, 'https://c.nl', '2027-01-04'), A, now).map(e => `${e.local} ${e.title}`);
  assert.deepEqual(l, ['2027-01-05T00:00 First Tuesday', '2027-01-08T21:00 Friday, wild', '2027-01-23T21:00 Moved', '2027-01-29T21:00 Friday, wild', '2027-02-02T00:00 First Tuesday', '2027-03-02T00:00 First Tuesday']);
});
test('schema.org en opschonen', () => {
  const h = `<script type="application/ld+json">{"@graph":[{"@type":"Event","name":"A &amp; B","startDate":"2027-02-01T20:00:00+0000","url":"/a"},{"@type":["DanceEvent"],"name":"C","startDate":"2027-02-02"},{"@type":"Event","name":"Private party","startDate":"2027-02-03"},{"@type":"Event","name":"Old","startDate":"2020-02-03"}]}</script><script type="application/ld+json">{kapot</script>`;
  assert.deepEqual(f.tidy(f.readJsonLd(h, A, 'https://c.nl/x'), A, now).map(e => [e.title, e.local, e.url]), [['A & B', '2027-02-01T21:00', 'https://c.nl/a'], ['C', '2027-02-02T00:00', 'https://c.nl/x']]);
});
test('vergelijken', () => {
  const k = (id, d, title, url = 'u' + id, active = true) => ({ id, title, url, active, starts_at: f.toUtc(d, A) });
  const e = (d, title, url) => ({ local: d, title, url });
  const r = f.compare([e('2027-02-01T21:00', 'One', 'u1'), e('2027-02-09T21:00', 'Two', 'u2'), e('2027-02-20T21:00', 'New', 'n')], [k(1, '2027-02-01T20:00', 'One'), k(2, '2027-02-08T21:00', 'Two'), k(3, '2027-02-10T21:00', 'Gone'), k(4, '2027-03-10T21:00', 'Later')], A);
  assert.deepEqual([r.pairs.map(p => p[1].id), r.fresh.map(x => x.title), r.gone.map(x => x.id)], [[1, 2], ['New'], [3]]);
  assert.ok(f.compare([e('2027-02-20T21:00', 'x', 'x')], [1, 2, 3].map(i => k(i, `2027-02-0${i}T21:00`, 'k' + i)), A).problem);
});
test('datum uit de titel', () => {
  for (const [a, b] of [['Zaterdag, 02 januari, 2027 – Gemengde Dag', 'Gemengde Dag'], ['Zaterdag,16 januari, 2027 – Gemengde Dag', 'Gemengde Dag'], ['31 Dec: NYE Ball', 'NYE Ball'], ['14/02/2027 - Valentine', 'Valentine'], ['24/7 - Kinky', '24/7 - Kinky'], ['12 Angry Men - Party', '12 Angry Men - Party'], ['Saturday Night - Fever', 'Saturday Night - Fever'], ['1 Mei', '1 Mei']]) assert.equal(f.plainTitle(a), b);
});
test('eigen interval', () => {
  const o = (d, r) => f.occurrences(d + 'T21:00', r).map(x => x.slice(0, 10));
  assert.deepEqual(o('2027-01-08', '2w').slice(0, 3), ['2027-01-08', '2027-01-22', '2027-02-05']);
  assert.deepEqual(o('2027-01-08', '3m'), ['2027-01-08', '2027-04-09', '2027-07-09', '2027-10-08']);
  assert.deepEqual(o('2027-01-08', '2m').length, 6);
  assert.deepEqual(o('2027-01-08', '1y'), ['2027-01-08', '2028-01-14']);
  assert.deepEqual(o('2027-01-29', '1m').slice(0, 3), ['2027-01-29', '2027-02-26', '2027-03-26']);
  assert.deepEqual(o('2027-01-08', 'dates'), ['2027-01-08']);
});
test('steden en tijdzones', () => {
  assert.deepEqual(zones, JSON.parse(fs.readFileSync(new URL('../src/utils/eventZones.json', import.meta.url))));
  assert.equal(g.zoneOf('US', 'California', 'Los Angeles'), 'America/Los_Angeles');
  assert.deepEqual(g.toSpot({ lat: '51.22', lon: '4.4', address: { city: 'Antwerp', county: 'Antwerp', state: 'Flanders', country_code: 'be' } }), { city: 'Antwerpen', country: 'BE', region: 'Antwerpen', lat: 51.22, lng: 4.4 });
  const l = f.readJsonLd('<script type="application/ld+json">{"@type":"Event","name":"A","startDate":"2027-02-01T20:00","location":{"name":"X","address":{"addressLocality":"Paris","addressCountry":"FR"}}}</script>', 'Europe/Amsterdam', 'https://c.nl/x')[0];
  assert.deepEqual([l.place, l.float], ['Paris, FR', true]);
});
