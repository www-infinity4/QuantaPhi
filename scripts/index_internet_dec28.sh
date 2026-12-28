#!/usr/bin/env bash
# INFINITY INTERNET INDEX — one big resumable script.
# Crawls outward from seeds forever, run after run. Each run is bounded so the
# phone stays usable; rerunning continues the same frontier. Ctrl-C is safe.
# Obeys robots.txt + crawl-delay, per-host delay, metadata/text index only,
# no login, no private/local addresses, no bypassing blocks.
# Usage:
#   bash ~/storage/downloads/index_internet_dec28.sh
#   MAX_PAGES=5000 bash ~/storage/downloads/index_internet_dec28.sh
#   bash ~/storage/downloads/index_internet_dec28.sh search neural network
#   bash ~/storage/downloads/index_internet_dec28.sh stats
set -u
ROOT="$HOME/infinity-internet-index"
mkdir -p "$ROOT"
cat > "$ROOT/indexer.py" <<'PYEOF'
#!/usr/bin/env python3
import hashlib, html, ipaddress, json, os, re, socket, sqlite3, sys, time
import urllib.error, urllib.parse, urllib.request, urllib.robotparser
from html.parser import HTMLParser

ROOT = os.path.expanduser("~/infinity-internet-index")
DB = os.path.join(ROOT, "index.sqlite")
UA = "InfinityIndexxer/1.0 (personal research index; robots respected)"
MAX_PAGES = int(os.environ.get("MAX_PAGES", "1000"))
MAX_BYTES = int(os.environ.get("MAX_BYTES", "2000000"))
HOST_DELAY = float(os.environ.get("HOST_DELAY", "2.0"))
TIMEOUT = float(os.environ.get("TIMEOUT", "20"))
ALLOW_PRIVATE = os.environ.get("ALLOW_PRIVATE", "0") == "1"  # fixture tests only
TRACKING = {"utm_source","utm_medium","utm_campaign","utm_term","utm_content",
            "fbclid","gclid","mc_cid","mc_eid","ref","source"}
SKIP_EXT = (".jpg",".jpeg",".png",".gif",".webp",".svg",".ico",".mp3",".mp4",
            ".wav",".ogg",".webm",".zip",".gz",".tar",".exe",".dmg",".apk",
            ".css",".js",".woff",".woff2",".ttf",".otf",".eot")
BUILTIN_SEEDS = [
 "https://en.wikipedia.org/wiki/Artificial_intelligence",
 "https://en.wikipedia.org/wiki/Computer_science",
 "https://en.wikipedia.org/wiki/Robotics",
 "https://en.wikipedia.org/wiki/Mathematics",
 "https://en.wikipedia.org/wiki/Physics",
 "https://en.wikipedia.org/wiki/Chemistry",
 "https://en.wikipedia.org/wiki/Biology",
 "https://en.wikipedia.org/wiki/History",
 "https://www.gutenberg.org/",
 "https://arxiv.org/",
 "https://www.nasa.gov/",
 "https://www.nih.gov/",
 "https://www.loc.gov/",
 "https://www.si.edu/",
 "https://openlibrary.org/",
 "https://archive.org/details/texts",
]

def canon(url):
    try:
        p = urllib.parse.urlsplit(url.strip())
    except Exception:
        return None
    if p.scheme not in ("http", "https") or not p.hostname:
        return None
    if p.username or p.password:
        return None
    host = p.hostname.lower()
    port = p.port
    netloc = host
    if port and not ((p.scheme == "http" and port == 80) or
                     (p.scheme == "https" and port == 443)):
        netloc = f"{host}:{port}"
    path = re.sub(r"/+", "/", p.path or "/")
    if path != "/" and path.endswith("/"):
        path = path.rstrip("/")
    q = [(k, v) for k, v in urllib.parse.parse_qsl(p.query, keep_blank_values=True)
         if k.lower() not in TRACKING]
    q.sort()
    return urllib.parse.urlunsplit((p.scheme, netloc, path,
                                    urllib.parse.urlencode(q), ""))

def public_host(host):
    if ALLOW_PRIVATE:
        return True
    if host in ("localhost",) or host.endswith((".local", ".internal", ".lan")):
        return False
    try:
        infos = socket.getaddrinfo(host, None)
    except Exception:
        return False
    for info in infos:
        ip = ipaddress.ip_address(info[4][0])
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast:
            return False
    return True

class PageParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title, self.meta, self.headings, self.links, self.text = [], {}, [], [], []
        self._tag = None
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self._tag = tag
        if tag == "a" and a.get("href"):
            self.links.append(a["href"])
        if tag == "meta":
            k = (a.get("name") or a.get("property") or "").lower()
            if k in ("description", "keywords", "og:title", "og:description") and a.get("content"):
                self.meta[k] = a["content"][:2000]
    def handle_endtag(self, tag):
        if self._tag == tag:
            self._tag = None
    def handle_data(self, data):
        t = " ".join(data.split())
        if not t:
            return
        if self._tag == "title":
            self.title.append(t)
        elif self._tag in ("h1", "h2", "h3"):
            self.headings.append(t[:500])
        elif self._tag not in ("script", "style", "noscript", "svg"):
            self.text.append(t)

def db():
    os.makedirs(ROOT, exist_ok=True)
    c = sqlite3.connect(DB, timeout=30)
    c.execute("PRAGMA journal_mode=WAL")
    c.execute("PRAGMA synchronous=NORMAL")
    c.executescript("""
    CREATE TABLE IF NOT EXISTS frontier(
      url TEXT PRIMARY KEY, host TEXT, depth INTEGER, priority REAL,
      state TEXT DEFAULT 'queued', attempts INTEGER DEFAULT 0,
      discovered_from TEXT, discovered_at REAL, next_try REAL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS pages(
      url TEXT PRIMARY KEY, final_url TEXT, host TEXT, title TEXT,
      description TEXT, headings TEXT, snippet TEXT, content_hash TEXT,
      status INTEGER, content_type TEXT, bytes INTEGER, depth INTEGER,
      fetched_at REAL, etag TEXT, last_modified TEXT);
    CREATE TABLE IF NOT EXISTS links(
      from_url TEXT, to_url TEXT, PRIMARY KEY(from_url,to_url));
    CREATE TABLE IF NOT EXISTS hosts(
      host TEXT PRIMARY KEY, robots_ok INTEGER, crawl_delay REAL,
      sitemaps TEXT, last_fetch REAL DEFAULT 0, pages INTEGER DEFAULT 0);
    CREATE VIRTUAL TABLE IF NOT EXISTS page_fts USING fts5(
      url, title, description, headings, body);
    CREATE INDEX IF NOT EXISTS frontier_pick
      ON frontier(state, next_try, priority DESC, depth);
    """)
    return c

def enqueue(c, url, depth, src, priority=0.0):
    u = canon(url)
    if not u or u.lower().split("?")[0].endswith(SKIP_EXT):
        return False
    host = urllib.parse.urlsplit(u).hostname
    cur = c.execute(
        "INSERT OR IGNORE INTO frontier(url,host,depth,priority,discovered_from,discovered_at)"
        " VALUES(?,?,?,?,?,?)", (u, host, depth, priority, src, time.time()))
    return cur.rowcount > 0

def seed(c):
    n = 0
    for u in BUILTIN_SEEDS:
        n += enqueue(c, u, 0, "builtin-seed", 10)
    # Kris's merged 100-link API-brain catalog, if the checkout is on the phone.
    for path in (os.path.expanduser("~/QuantaPhi/src/toy-api-brain-catalog.mjs"),):
        if os.path.isfile(path):
            try:
                text = open(path, encoding="utf-8", errors="ignore").read()
                for u in re.findall(r"https?://[^\s\"')]+", text):
                    n += enqueue(c, u, 0, "api-brain-catalog-100", 20)
            except Exception as e:
                print(f"[PURPLE] catalog seed read failed: {e}")
    extra = os.environ.get("SEED_FILE", "")
    if extra and os.path.isfile(extra):
        for line in open(extra, encoding="utf-8", errors="ignore"):
            line = line.strip()
            if line and not line.startswith("#"):
                n += enqueue(c, line, 0, "seed-file", 15)
    c.commit()
    return n

ROBOTS = {}
def robots_for(c, scheme, host):
    if host in ROBOTS:
        return ROBOTS[host]
    rp = urllib.robotparser.RobotFileParser()
    rp.set_url(f"{scheme}://{host}/robots.txt")
    delay, sitemaps = HOST_DELAY, []
    try:
        req = urllib.request.Request(rp.url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
            raw = r.read(512000).decode("utf-8", "ignore")
        rp.parse(raw.splitlines())
        sitemaps = re.findall(r"(?im)^sitemap:\s*(\S+)", raw)
        d = rp.crawl_delay(UA) or rp.crawl_delay("*")
        if d:
            delay = max(HOST_DELAY, float(d))
    except Exception:
        rp.parse([])  # unreachable robots: still obey our own delay
    ROBOTS[host] = (rp, delay, sitemaps)
    c.execute("INSERT OR REPLACE INTO hosts(host,robots_ok,crawl_delay,sitemaps,last_fetch,pages)"
              " VALUES(?,1,?,?,COALESCE((SELECT last_fetch FROM hosts WHERE host=?),0),"
              "COALESCE((SELECT pages FROM hosts WHERE host=?),0))",
              (host, delay, json.dumps(sitemaps[:20]), host, host))
    for sm in sitemaps[:5]:
        enqueue(c, sm, 1, "robots-sitemap", 5)
    c.commit()
    return ROBOTS[host]

def fetch(url):
    req = urllib.request.Request(url, headers={
        "User-Agent": UA, "Accept": "text/html,text/plain,application/json,application/xml;q=0.9,*/*;q=0.5"})
    with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
        body = r.read(MAX_BYTES + 1)
        return r.status, r.geturl(), r.headers, body[:MAX_BYTES]

def index_page(c, url, depth):
    p = urllib.parse.urlsplit(url)
    host = p.hostname
    if not public_host(host):
        return "blocked-private-host", 0
    rp, delay, _ = robots_for(c, p.scheme, host)
    if not rp.can_fetch(UA, url):
        return "robots-disallowed", 0
    row = c.execute("SELECT last_fetch FROM hosts WHERE host=?", (host,)).fetchone()
    wait = delay - (time.time() - (row[0] if row else 0))
    if wait > 0:
        time.sleep(min(wait, 30))
    status, final, headers, body = fetch(url)
    c.execute("UPDATE hosts SET last_fetch=?, pages=pages+1 WHERE host=?", (time.time(), host))
    ctype = (headers.get("Content-Type") or "").lower()
    final_c = canon(final) or url
    digest = hashlib.sha256(body).hexdigest()
    title = desc = headings = snippet = ""
    links = []
    if "html" in ctype or body[:200].lstrip().lower().startswith((b"<!doctype", b"<html")):
        parser = PageParser()
        parser.feed(body.decode("utf-8", "ignore"))
        title = " ".join(parser.title)[:500]
        desc = (parser.meta.get("description") or parser.meta.get("og:description") or "")[:2000]
        headings = " | ".join(parser.headings[:30])[:4000]
        text = " ".join(parser.text)
        snippet = text[:2000]
        links = [urllib.parse.urljoin(final_c, h) for h in parser.links]
        body_text = text[:200000]
    elif "xml" in ctype or url.endswith(".xml"):
        text = body.decode("utf-8", "ignore")
        links = re.findall(r"<loc>\s*(https?://[^<\s]+)\s*</loc>", text)
        title, snippet, body_text = "sitemap", text[:1000], text[:50000]
    elif "json" in ctype or "text" in ctype:
        text = body.decode("utf-8", "ignore")
        title, snippet, body_text = "", text[:2000], text[:200000]
        links = re.findall(r"https?://[^\s\"'<>]+", text)
    else:
        return f"skipped-content-type:{ctype or 'unknown'}", 0
    old = c.execute("SELECT content_hash FROM pages WHERE url=?", (url,)).fetchone()
    c.execute("INSERT OR REPLACE INTO pages VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
              (url, final_c, host, title, desc, headings, snippet, digest, status,
               ctype, len(body), depth, time.time(),
               headers.get("ETag", ""), headers.get("Last-Modified", "")))
    if not old or old[0] != digest:
        c.execute("DELETE FROM page_fts WHERE url=?", (url,))
        c.execute("INSERT INTO page_fts VALUES(?,?,?,?,?)",
                  (url, title, desc, headings, body_text))
    added = 0
    seen = set()
    for link in links:
        lu = canon(link)
        if not lu or lu in seen:
            continue
        seen.add(lu)
        c.execute("INSERT OR IGNORE INTO links VALUES(?,?)", (url, lu))
        same = urllib.parse.urlsplit(lu).hostname == host
        added += enqueue(c, lu, depth + 1, url, 3 if same else 1)
    return f"indexed:{status}", added

def crawl():
    c = db()
    seeded = seed(c)
    total0 = c.execute("SELECT COUNT(*) FROM pages").fetchone()[0]
    queued0 = c.execute("SELECT COUNT(*) FROM frontier WHERE state='queued'").fetchone()[0]
    print(f"[RED] internet index start pages={total0} queued={queued0} new_seeds={seeded} budget={MAX_PAGES}")
    print("[BLUE] robots obeyed, per-host delay, Ctrl-C safe, rerun resumes frontier")
    done = indexed = failed = 0
    try:
        while done < MAX_PAGES:
            row = c.execute(
                "SELECT url,depth,attempts FROM frontier WHERE state='queued' AND next_try<=?"
                " ORDER BY priority DESC, depth ASC, discovered_at ASC LIMIT 1",
                (time.time(),)).fetchone()
            if not row:
                print("[GREEN] frontier empty for now — add seeds or rerun later")
                break
            url, depth, attempts = row
            c.execute("UPDATE frontier SET state='working' WHERE url=?", (url,))
            c.commit()
            try:
                result, added = index_page(c, url, depth)
                state = "done" if result.startswith("indexed") else "skipped"
                c.execute("UPDATE frontier SET state=?, attempts=attempts+1 WHERE url=?", (state, url))
                indexed += result.startswith("indexed")
                print(f"[GREEN] {done+1}/{MAX_PAGES} {result} +{added} links depth={depth} {url[:120]}")
            except urllib.error.HTTPError as e:
                retry = e.code in (408, 425, 429, 500, 502, 503, 504) and attempts < 3
                backoff = 3600 * (2 ** attempts)
                ra = e.headers.get("Retry-After") if e.headers else None
                if ra and ra.isdigit():
                    backoff = max(backoff, int(ra))
                c.execute("UPDATE frontier SET state=?, attempts=attempts+1, next_try=? WHERE url=?",
                          ("queued" if retry else "failed", time.time() + backoff, url))
                failed += 1
                print(f"[PURPLE] {done+1}/{MAX_PAGES} HTTP {e.code} retry={retry} {url[:120]}")
            except Exception as e:
                retry = attempts < 3
                c.execute("UPDATE frontier SET state=?, attempts=attempts+1, next_try=? WHERE url=?",
                          ("queued" if retry else "failed",
                           time.time() + 1800 * (2 ** attempts), url))
                failed += 1
                print(f"[PURPLE] {done+1}/{MAX_PAGES} {type(e).__name__}: {e} {url[:100]}")
            c.commit()
            done += 1
    except KeyboardInterrupt:
        c.execute("UPDATE frontier SET state='queued' WHERE state='working'")
        c.commit()
        print("[ORANGE] stopped by Kris — frontier saved, rerun resumes")
    stats(c)
    pages = c.execute("SELECT COUNT(*) FROM pages").fetchone()[0]
    if pages > 0:
        print(f"VERDICT PASS internet-index - {pages} pages indexed total, frontier saved, rerun continues")
    else:
        print("VERDICT BLOCKED internet-index - 0 pages indexed, paste whole output")
        return 1
    return 0

def stats(c=None):
    c = c or db()
    for label, q in [
        ("pages", "SELECT COUNT(*) FROM pages"),
        ("queued", "SELECT COUNT(*) FROM frontier WHERE state='queued'"),
        ("done", "SELECT COUNT(*) FROM frontier WHERE state='done'"),
        ("skipped", "SELECT COUNT(*) FROM frontier WHERE state='skipped'"),
        ("failed", "SELECT COUNT(*) FROM frontier WHERE state='failed'"),
        ("links", "SELECT COUNT(*) FROM links"),
        ("hosts", "SELECT COUNT(DISTINCT host) FROM pages"),
    ]:
        print(f"[BLACK] {label}={c.execute(q).fetchone()[0]}")
    print(f"[BLACK] db={DB} bytes={os.path.getsize(DB) if os.path.exists(DB) else 0}")

def search(terms):
    c = db()
    q = " ".join(f'"{t}"' for t in terms)
    rows = c.execute(
        "SELECT url,title,snippet(page_fts,4,'[',']','...',18) FROM page_fts"
        " WHERE page_fts MATCH ? ORDER BY rank LIMIT 25", (q,)).fetchall()
    if not rows:
        print("[PURPLE] no hits yet — crawl more, then search again")
        return 1
    for url, title, snip in rows:
        print(f"[GREEN] {title or '(no title)'}\n  {url}\n  {snip}")
    return 0

def self_test():
    assert canon("HTTPS://Example.COM/a/?utm_source=x&b=2#frag") == "https://example.com/a?b=2"
    assert canon("file:///etc/passwd") is None
    assert canon("https://user:pass@example.com/") is None
    p = PageParser()
    p.feed('<html><head><title>T</title><meta name="description" content="D"></head>'
           '<body><h1>H</h1><a href="/x">go</a><script>secret()</script>hello</body></html>')
    assert p.title == ["T"] and p.meta["description"] == "D"
    assert p.links == ["/x"] and "secret" not in " ".join(p.text)
    print("[GREEN] self-test PASS canon+parser+private-credential guards")
    return 0

if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "crawl"
    if cmd == "search":
        sys.exit(search(sys.argv[2:]) if len(sys.argv) > 2 else 2)
    if cmd == "stats":
        stats(); sys.exit(0)
    if cmd == "self-test":
        sys.exit(self_test())
    sys.exit(crawl())
PYEOF
echo "=== INFINITY INTERNET INDEX $(date) ==="
python3 "$ROOT/indexer.py" self-test || { echo "VERDICT BLOCKED internet-index - self-test failed"; exit 1; }
if [ "${1:-}" = "search" ] || [ "${1:-}" = "stats" ]; then
  exec python3 "$ROOT/indexer.py" "$@"
fi
python3 "$ROOT/indexer.py" crawl
