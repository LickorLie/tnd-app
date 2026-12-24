// node --test scripts/test_agenda.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as u from '../supabase/functions/update-agenda/agenda.js';

test('tijden', () => {
  for (const [s, want] of Object.entries({ '8:30 pm': '20:30', '12:00 am': '00:00', '12 pm': '12:00', '18.00 - 22.00u': '18:00', 'From 10:00 PM – 3:00 AM': '22:00', 'Pool Party 10am - 5pm': '10:00', '': null, 'Party 2027': null })) assert.equal(u.clock(s), want, s);
});
test('jaarwisseling', () => {
  const today = '2026-12-24';
  assert.equal(u.nearDate(5, u.month('januari'), today), '2027-01-05');
  assert.equal(u.nearDate(26, u.month('dec'), today), '2026-12-26');
  assert.equal(u.nearDate(3, u.month('maart'), today), '2027-03-03');
  assert.equal(u.month('October'), 10);
});
test('gesloten', () => {
  for (const s of ['GESLOTEN', 'CLOSED for Holiday!', 'Geslotenkerstdag', 'Private Rental', 'Private EventWM', 'Club Clean-Up Day', 'THANK YOU!!!', 'Fermé le 24']) assert.ok(u.CLOSED.test(s), s);
  for (const s of ['Members Dungeon Party', 'Enclosed desires']) assert.ok(!u.CLOSED.test(s), s);
});
test('tijdzones, ook rond de zomertijd', () => {
  assert.equal(u.toUtc('2026-12-31T20:00', 'America/Los_Angeles'), '2027-01-01T04:00:00.000Z');
  assert.equal(u.toUtc('2027-07-10T21:00', 'Europe/Amsterdam'), '2027-07-10T19:00:00.000Z');
  assert.equal(u.toUtc('2027-03-28T21:00', 'Europe/Amsterdam'), '2027-03-28T19:00:00.000Z');
  assert.equal(u.toLocal('2027-01-01T04:00:00Z', 'America/Los_Angeles'), '2026-12-31T20:00');
});
test('robots.txt', () => {
  const t = 'User-agent: *\nDisallow: /wp-admin/\nAllow: /wp-admin/x\n\nUser-agent: BadBot\nDisallow: /';
  assert.ok(u.robotsAllow(t, '/events'));
  assert.ok(!u.robotsAllow(t, '/wp-admin/y'));
  assert.ok(u.robotsAllow(t, '/wp-admin/x'));
  assert.ok(!u.robotsAllow('User-agent: *\nDisallow: /', '/events'));
  assert.ok(!u.robotsAllow('User-agent: *\nDisallow: /*?month=', '/a?month=1'));
  assert.ok(u.robotsAllow('User-agent: *\nDisallow:', '/events'));
});
test('koppelen', () => {
  const f = (title, local, url = '') => ({ title, local, url }), k = (title, starts_at, url = '') => ({ title, starts_at, url, source: 'bron' });
  let r = u.match([f('Masquerade', '2027-04-10T21:00'), f('Pool', '2027-04-10T12:00'), f('Nieuw', '2027-04-11T21:00')],
    [k('Masquerade night', '2027-04-10T20:00:00Z'), k('Weg', '2027-04-12T19:00:00Z')], 'Europe/Brussels');
  assert.deepEqual(r.pairs.map(([a, b]) => [a.title, a.local.slice(11), b.local.slice(11)]), [['Masquerade', '21:00', '22:00']]);
  assert.deepEqual(r.fresh.map(x => x.title).sort(), ['Nieuw', 'Pool']);
  assert.deepEqual(r.gone.map(x => x.title), ['Weg']);
  r = u.match([f('NY-party 2026-2027 (zonder menu)', '2026-12-31T23:00', 'a/b'), f('NY-party 2026-2027 (met menu)', '2026-12-31T19:00', 'a/c')],
    [k('New Year Party 2026-2027', '2026-12-31T18:00:00Z', 'a/d')], 'Europe/Brussels');
  assert.deepEqual(r.pairs.map(([a]) => a.title), ['NY-party 2026-2027 (met menu)']);
  assert.equal(r.fresh.length, 1);
});
test('vreemde uitkomst wordt overgeslagen', () => {
  const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const known = [1, 2, 3, 4].map(n => ({ title: `Feest ${n}`, starts_at: u.toUtc(`${day(n)}T20:00`, 'Europe/Amsterdam'), url: '', source: 'auto' }));
  assert.ok(u.plan([], known, 'Europe/Amsterdam').problem);
  assert.ok(u.plan([1, 2, 3, 4].map(n => ({ title: `Feest ${n}`, local: `${day(n)}T12:00`, url: '' })), known, 'Europe/Amsterdam').problem);
  const ok = u.plan([1, 2, 4].map(n => ({ title: `Feest ${n}`, local: `${day(n)}T20:00`, url: '' })), known, 'Europe/Amsterdam');
  assert.deepEqual([ok.same, ok.stale.length, ok.fresh.length], [3, 1, 0]);
});
