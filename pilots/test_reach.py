import sqlite3
import tempfile
import unittest
from datetime import datetime, timezone
from reach import record, setup


class Reach(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.tabs = [sqlite3.connect(folder.name+'/fixture.db') for _ in range(2)]
        for db in self.tabs:
            self.addCleanup(db.close)
        setup(self.tabs[0])

    def send(self, event, kind='view', tab=0, **overrides):
        args = dict(consent=True, human=True, visitor='demo', card='music',
                    occurred=datetime(2026,12,17,23,59,tzinfo=timezone.utc))
        return record(self.tabs[tab],event=event,kind=kind,**{**args,**overrides})

    def totals(self):
        return self.tabs[0].execute('SELECT * FROM daily ORDER BY day').fetchall()

    def test_two_tabs_and_repeat_views(self):
        self.send('a')
        self.send('b',tab=1)
        self.assertEqual(self.totals()[0][1:3],(1,2))

    def test_bot_unknown_and_consent_off(self):
        for flag in [False,None]:
            self.assertFalse(self.send('a',human=flag))
            self.assertFalse(self.send('b',consent=flag))
        self.assertEqual(self.totals(),[])

    def test_utc_midnight_and_offline_replay(self):
        self.send('a')
        self.send('b',occurred=datetime(2026,12,18,tzinfo=timezone.utc),visitor='new')
        self.assertFalse(self.send('a',tab=1))
        self.assertEqual([r[1:3] for r in self.totals()],[(1,1),(1,1)])

    def test_distinct_likes_and_confirmed_actions(self):
        self.send('a','like',verified_receipt='1')
        self.send('b','like',verified_receipt='2')
        self.send('c','share_tap')
        self.assertFalse(self.send('d','share'))
        self.assertFalse(self.send('e','comment'))
        self.send('f','share',verified_receipt='3')
        self.send('g','comment',verified_receipt='4')
        self.send('h','comment',verified_receipt='4')
        self.assertEqual(self.totals()[0][3:],(1,1,1,1))


if __name__ == '__main__':
    unittest.main()
