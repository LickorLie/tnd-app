"""python3 -m unittest scripts/test_update_agenda.py"""
import sys, unittest
from datetime import date, datetime
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import update_agenda as u


class Test(unittest.TestCase):
    def test_clock(self):
        for s, want in {'8:30 pm': (20, 30), '12:00 am': (0, 0), '12 pm': (12, 0), '18.00 - 22.00u': (18, 0),
                        'From 10:00 PM – 3:00 AM': (22, 0), 'Pool Party 10am - 5pm': (10, 0), '': None, 'Party 2027': None}.items():
            self.assertEqual(u.clock(s), want, s)

    def test_year_rolls_over(self):
        today = date(2026, 12, 24)
        self.assertEqual(u.near_date(5, u.month('januari'), today), date(2027, 1, 5))
        self.assertEqual(u.near_date(26, u.month('dec'), today), date(2026, 12, 26))
        self.assertEqual(u.near_date(3, u.month('maart'), today), date(2027, 3, 3))
        self.assertEqual(u.month('October'), 10)

    def test_closed(self):
        for s in ('GESLOTEN', 'CLOSED for Holiday!', 'Geslotenkerstdag', 'Private Rental', 'Private EventWM', 'Club Clean-Up Day', 'THANK YOU!!!'):
            self.assertTrue(u.CLOSED.search(s), s)
        for s in ('Private Party Vibes at Members Night'[13:], 'Members Dungeon Party', 'Enclosed desires'):
            self.assertFalse(u.CLOSED.search(s), s)

    def test_match(self):
        f = lambda t, d, url='': {'title': t, 'local': datetime.fromisoformat(d), 'url': url}
        k = lambda t, d, url='': {'title': t, 'starts_at': d, 'url': url, 'source': 'bron'}
        found = [f('Masquerade', '2027-04-10 21:00'), f('Pool', '2027-04-10 12:00'), f('Nieuw', '2027-04-11 21:00')]
        known = [k('Masquerade night', '2027-04-10T20:00:00+00:00'), k('Weg', '2027-04-12T19:00:00+00:00')]
        pairs, new, gone = u.match(found, known, 'Europe/Brussels')
        # Zomertijd: 20:00 UTC is 22:00 in Brussel, dus een uur te laat opgeslagen.
        self.assertEqual([(a['title'], a['local'].hour, b['local'].hour) for a, b in pairs], [('Masquerade', 21, 22)])
        self.assertEqual(sorted(x['title'] for x in new), ['Nieuw', 'Pool'])
        self.assertEqual([x['title'] for x in gone], ['Weg'])

    def test_two_events_same_evening(self):
        found = [{'title': 'NY-party 2026-2027 (zonder menu)', 'local': datetime(2026, 12, 31, 23), 'url': 'a/b'},
                 {'title': 'NY-party 2026-2027 (met menu)', 'local': datetime(2026, 12, 31, 19), 'url': 'a/c'}]
        known = [{'title': 'New Year Party 2026-2027', 'starts_at': '2026-12-31T18:00:00+00:00', 'url': 'a/d', 'source': 'bron'}]
        pairs, new, _ = u.match(found, known, 'Europe/Brussels')
        self.assertEqual([f['title'] for f, _ in pairs], ['NY-party 2026-2027 (met menu)'])
        self.assertEqual(len(new), 1)


if __name__ == '__main__':
    unittest.main()
