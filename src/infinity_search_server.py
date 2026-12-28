#!/usr/bin/env python3
import html, json, os, re, sqlite3, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.expanduser("~/infinity-internet-index")
DB = os.path.join(ROOT, "index.sqlite")
PORT = int(os.environ.get("SEARCH_PORT", "8798"))

def conn():
    c = sqlite3.connect(f"file:{DB}?mode=ro", uri=True, timeout=10)
    c.row_factory = sqlite3.Row
    return c

def stats():
    c = conn()
    out = {}
    for k, q in [("pages","SELECT COUNT(*) FROM pages"),
                 ("queued","SELECT COUNT(*) FROM frontier WHERE state='queued'"),
                 ("links","SELECT COUNT(*) FROM links"),
                 ("hosts","SELECT COUNT(DISTINCT host) FROM pages")]:
        out[k] = c.execute(q).fetchone()[0]
    c.close()
    return out

def search(q, limit=25):
    terms = re.findall(r"[\w'-]+", q, flags=re.UNICODE)[:12]
    if not terms:
        return []
    match = " ".join(f'"{t}"' for t in terms)
    c = conn()
    rows = c.execute(
        "SELECT url,title,description,"
        " snippet(page_fts,4,'[',']','...',22) AS snip, rank"
        " FROM page_fts WHERE page_fts MATCH ? ORDER BY rank LIMIT ?",
        (match, max(1, min(limit, 100)))).fetchall()
    c.close()
    return [dict(r) for r in rows]

PAGE = """<!doctype html><meta name=viewport content="width=device-width,initial-scale=1">
<title>Infinity Search — Bubbles Index</title>
<body style="font-family:system-ui;background:#071018;color:#e8f4ff;max-width:760px;margin:24px auto;padding:16px">
<h1>∞ Infinity Search</h1><p>Bubbles' own internet index, on this phone.</p>
<form><input name=q value="{q}" placeholder="Search the index" style="width:75%;padding:12px;border-radius:10px">
<button style="padding:12px;border-radius:10px">Search</button></form>
<p>{stats}</p>{results}</body>"""

class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass
    def send_json(self, obj, code=200):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    def do_GET(self):
        u = urllib.parse.urlsplit(self.path)
        qs = urllib.parse.parse_qs(u.query)
        try:
            if u.path == "/health":
                return self.send_json({"ok": True, "service": "infinity-search", **stats()})
            if u.path == "/stats":
                return self.send_json(stats())
            if u.path == "/search":
                q = (qs.get("q") or [""])[0]
                limit = int((qs.get("limit") or ["25"])[0])
                return self.send_json({"query": q, "hits": search(q, limit),
                                       "source": "kris-phone-internet-index"})
            if u.path == "/":
                q = (qs.get("q") or [""])[0]
                hits = search(q) if q else []
                results = "".join(
                    f'<article><h3><a style="color:#7dd3fc" href="{html.escape(h["url"], quote=True)}">'
                    f'{html.escape(h["title"] or h["url"])}</a></h3>'
                    f'<small>{html.escape(h["url"])}</small><p>{html.escape(h["snip"] or "")}</p></article>'
                    for h in hits)
                body = PAGE.format(q=html.escape(q, quote=True),
                                   stats=html.escape(str(stats())),
                                   results=results).encode()
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return
            return self.send_json({"error": "not_found"}, 404)
        except Exception as e:
            return self.send_json({"error": type(e).__name__, "detail": str(e)}, 500)

if __name__ == "__main__":
    print(f"[GREEN] infinity-search listening 127.0.0.1:{PORT}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
