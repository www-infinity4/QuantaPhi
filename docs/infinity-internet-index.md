# Infinity Internet Index

Kris's phone-local internet Indexxer and Bubbles search.

- `scripts/index_internet_dec28.sh` — one resumable crawler script. Seeds from
  the merged 100-link API-brain catalog plus built-in seeds, expands the
  frontier link by link, obeys robots.txt and crawl-delay, per-host delay,
  no login, no private/local addresses, metadata/text index in SQLite FTS5 at
  `~/infinity-internet-index/index.sqlite`. Each run is bounded
  (`MAX_PAGES`, default 1000); rerunning continues the same frontier.
  Ctrl-C is safe.
- `scripts/wire_bubbles_search_dec28.sh` — installs and starts the local
  search server on `127.0.0.1:8798`: `/` search page, `/health`, `/stats`,
  `/search?q=...` JSON for Bubbles/Brain, plus `ask_index.py` helper.
- `src/infinity_internet_index.py`, `src/infinity_search_server.py` — the
  same code as modules, with tests in `src/test/`.

Phone receipt 2026-12-28: 633 pages, 86,260 links, 57,115 queued, 81 hosts;
search returned real neural-network hits; Bubbles search PAGE-UP verified.

Honest limits: Bubbles chat does not yet automatically read the index in its
answer path — the search page/API/helper do. Crawling is bounded per run and
robots-respecting, so "all of the internet" is a growing frontier, not a
finished copy.
