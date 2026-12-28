#!/usr/bin/env bash
# Wire Bubbles -> Infinity Internet Index. Local only, one script.
# Installs search server on 127.0.0.1:8798, starts it, verifies health+search.
# Bubbles/Brain can call: GET /search?q=neural+network  -> JSON hits with sources.
set -u
ROOT="$HOME/infinity-internet-index"
PORT="${SEARCH_PORT:-8798}"
mkdir -p "$ROOT"
if [ ! -f "$ROOT/index.sqlite" ]; then
  echo "VERDICT BLOCKED bubbles-search - index.sqlite missing, run index_internet_dec28.sh first"
  exit 1
fi
cat > "$ROOT/search_server.py" <<'PYEOF'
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
PYEOF
cat > "$ROOT/ask_index.py" <<'PYEOF'
#!/usr/bin/env python3
# Bubbles ask helper: python3 ~/infinity-internet-index/ask_index.py neural network
import json, sys, urllib.parse, urllib.request, os
q = " ".join(sys.argv[1:]) or "Bubbles"
port = os.environ.get("SEARCH_PORT", "8798")
url = f"http://127.0.0.1:{port}/search?q=" + urllib.parse.quote(q)
with urllib.request.urlopen(url, timeout=10) as r:
    data = json.load(r)
print(f"[BLUE] Bubbles asked index: {q} hits={len(data['hits'])}")
for h in data["hits"][:10]:
    print(f"[GREEN] {h['title'] or h['url']}\n  {h['url']}\n  {h['snip']}")
PYEOF
echo "=== WIRE BUBBLES SEARCH $(date) ==="
python3 -m py_compile "$ROOT/search_server.py" "$ROOT/ask_index.py" || { echo "VERDICT BLOCKED bubbles-search - syntax failed"; exit 1; }
if python3 - "$PORT" <<'PYEOF'
import sys, urllib.request
try:
    urllib.request.urlopen(f"http://127.0.0.1:{sys.argv[1]}/health", timeout=2)
    raise SystemExit(0)
except Exception:
    raise SystemExit(1)
PYEOF
then
  echo "[BLUE] search server already up on $PORT"
else
  SEARCH_PORT="$PORT" nohup python3 "$ROOT/search_server.py" > "$ROOT/search_server.log" 2>&1 &
  echo $! > "$ROOT/search_server.pid"
  sleep 2
fi
python3 - "$PORT" <<'PYEOF' || { echo "VERDICT BLOCKED bubbles-search - health/search verify failed, paste whole output"; exit 1; }
import json, sys, urllib.request
port = sys.argv[1]
health = json.load(urllib.request.urlopen(f"http://127.0.0.1:{port}/health", timeout=5))
print(f"[GREEN] health ok pages={health['pages']} queued={health['queued']} links={health['links']} hosts={health['hosts']}")
data = json.load(urllib.request.urlopen(
    f"http://127.0.0.1:{port}/search?q=neural%20network", timeout=5))
print(f"[GREEN] Bubbles search hits={len(data['hits'])}")
for h in data["hits"][:3]:
    print(f"  {h['title'] or h['url']} :: {h['url']}")
assert health["ok"] and health["pages"] > 0 and len(data["hits"]) > 0
PYEOF
echo "[GREEN] PAGE-UP http://127.0.0.1:$PORT/"
echo "[BLUE] Bubbles API: http://127.0.0.1:$PORT/search?q=your+words"
echo "VERDICT PASS bubbles-search - Bubbles can ask the phone internet index, paste whole output"
