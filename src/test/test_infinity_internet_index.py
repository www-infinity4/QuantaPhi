import os
import sqlite3
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import infinity_internet_index as idx
import infinity_search_server as srv


class InternetIndexTests(unittest.TestCase):
    def test_canon_strips_tracking_and_fragment(self):
        self.assertEqual(
            idx.canon("HTTPS://Example.COM/a/?utm_source=x&b=2#frag"),
            "https://example.com/a?b=2")

    def test_canon_rejects_credentials_and_file(self):
        self.assertIsNone(idx.canon("https://user:pass@example.com/"))
        self.assertIsNone(idx.canon("file:///etc/passwd"))

    def test_parser_extracts_and_skips_script(self):
        p = idx.PageParser()
        p.feed('<html><head><title>T</title>'
               '<meta name="description" content="D"></head>'
               '<body><h1>H</h1><a href="/x">go</a>'
               '<script>secret()</script>hello</body></html>')
        self.assertEqual(p.title, ["T"])
        self.assertEqual(p.meta["description"], "D")
        self.assertEqual(p.links, ["/x"])
        self.assertNotIn("secret", " ".join(p.text))

    def test_enqueue_dedupes(self):
        with tempfile.TemporaryDirectory() as d:
            old = idx.DB
            idx.DB = os.path.join(d, "index.sqlite")
            try:
                c = idx.db()
                self.assertTrue(idx.enqueue(c, "https://example.com/a", 0, "t"))
                self.assertFalse(idx.enqueue(c, "https://example.com/a#x", 0, "t"))
                c.close()
            finally:
                idx.DB = old

    def test_search_server_reads_fts(self):
        with tempfile.TemporaryDirectory() as d:
            path = os.path.join(d, "index.sqlite")
            c = sqlite3.connect(path)
            c.executescript(
                "CREATE TABLE frontier(url TEXT,state TEXT);"
                "CREATE TABLE pages(url TEXT,host TEXT);"
                "CREATE TABLE links(a TEXT,b TEXT);"
                "CREATE VIRTUAL TABLE page_fts USING fts5"
                "(url,title,description,headings,body);")
            c.execute("INSERT INTO pages VALUES('https://example.com','example.com')")
            c.execute("INSERT INTO page_fts VALUES"
                      "('https://example.com','Neural','d','h','neural network Bubbles')")
            c.commit(); c.close()
            old = srv.DB
            srv.DB = path
            try:
                hits = srv.search("neural network")
                self.assertEqual(len(hits), 1)
                self.assertEqual(srv.stats()["pages"], 1)
            finally:
                srv.DB = old


if __name__ == "__main__":
    unittest.main()
