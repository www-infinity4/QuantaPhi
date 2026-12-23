---
issue: 2274
project: "Creator feed recovery"
source_requests: ["https://github.com/www-infinity4/QuantaPhi/issues/2274"]
state: source_tested
dot: "🟠"
progress_percent: 50
progress_basis: "Reconciled creator snapshots and background refresh, awaiting CI"
sessions_spent: 4
sessions_remaining_estimate: "2-4"
agent: "Codex"
lease_id: null
lease_expires_at: null
task_session_id: null
fence: null
last_observed_at_utc: "2026-12-18T01:12:40Z"
repo: "www-infinity4/QuantaPhi"
branch: "codex/creator-2274-phone-retests-1218"
head_sha: "f60997d6588db385fa33491e74eadb72bedfd6a7"
pr: 2306
tests: ["312 Node", "36 browser", "4 SQLite pilot"]
ci: ["pending for the new branch"]
merged: false
deployed: false
live_verified: false
blocker: "Fresh RSS and physical Android acceptance unverified"
next_action: "Inspect exact-head checks and preview a slow channel with waitUntil enabled"
---
# [#2274](https://github.com/www-infinity4/QuantaPhi/issues/2274) · Creator uploads

2026-12-17 14:26 UTC · Codex · 🟠 25% estimated · session 1 for cache repair, 2–4 remaining.

Branch repair/creator-cache-2274-20261217 from b01b8d60f5c713dacfbeca5c3fb5d835765ee9ee. Two failing cases reproduced, six isolated Node checks passed after the fix. Next run exact-head CI. Pending review, deployment, Android retest, comparable 503/504 metrics and remaining ticket scopes. Roll back by reverting this patch.

Session 2 · #2305 merged after 8/8 checks and deployed. Dec 18 API still reports stale. Three card tests failed before preserving saved status. All ten focused checks passed after repair. Roll back by reverting the label change. No fresh RSS or phone claim.

Session 3 · #2322 merged with matching served source. Five 503s and one saved result on Dec 19. Five additional channel snapshots verified against feed and entry IDs. Seven new tests failed before implementation. Revert this change for rollback. Fresh RSS and phone acceptance pending.

## 2026-12-18 01:12 UTC · Codex · session 2

Source tested on f60997d6588db385fa33491e74eadb72bedfd6a7 from main fa7c150d43bc8d65f3bd403e7d47304f2af8693d. Earlier #2305 merged. The saved branch worked on a live GANA GET, returning 15 rows with checkedAt 2026-12-14T11:41:00Z. Direct Atom GET returned 200 and 15 rows parsed locally. A direct fetch from another network cannot identify the Worker exception. New fallback reasons distinguish a deadline, upstream HTTP errors and network errors.

Cloudflare sampled request estimates for /api/creator-uploads, requestSource eyeball, UTC. Neither interval had sampled 504s. Counts refer to requests, never unique people.

| Window | 200 | 503 | 429 | 504 | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Dec 17 06–14 | 596 | 2893 | 0 | 0 | 3489 |
| Dec 17 15–23 | 32 | 156 | 39 | 0 | 227 |
| Dec 18 00–01 | 47 | 246 | 0 | 0 | 293 |

Volume and quota errors changed substantially. No causal improvement established. One slow synthetic channel populated cache after the foreground deadline. One active frame survived a list refresh and a followed creator stayed at the same viewport position through For You, Following and Public. These checks do not measure decoded playback on a physical Android device. Confirm freshness on a preview before considering production. Roll back by discarding the branch or reverting the code commit if merged.

### Related acceptance checks

- #1903, #1923, #1927. Browser checked Zeus loader failure, retry and retained local note, Avatar explicit copy, Complete Me mock owner and visitor boundaries. No live assistant response or live job claimed.
- Story Writer retained edited text on reload. Image Generator rejected invalid file type and previewed a PNG. No paid render. TV uses a bundled program catalog. Media playback and account services need device checks.
- #1110. Synthetic Termux pilot uses Python standard library and SQLite. Run python pilots/test_reach.py in a checkout. No D1 migration or tracking enabled. A trusted collector must supply consent, classification, UTC occurrence time, receipt verification and an opaque daily browser key shared across tabs. Daily browsers are not verified people.
- #1315. Synthetic discovery decisions only. No live ranking change. Test with node --test test/discovery-pilot.test.mjs.
- #1284 and #2155. Read-only X text from existing authorized posts. No Facebook read adapter is connected. The card reports unsupported. No automatic sharing or redirects.
- Browser regression file test/phone-retest.browser.spec.mjs uses Playwright with a local HTTP server on 127.0.0.1 port 8799. Synthetic inputs only. Prior PR workflow IDs and names in creator-2274-runs.json refer to the earlier changes only.


### Codex reconciliation · PR #2306 · 2026-12-20 UTC

🟡 source_tested · 50% of integration (one session spent, 1–2 estimated remaining). Merged main 57fd85498 locally with 8072b12a75 and ran 4 Node test file(s) successfully. No lease claimed. Next check updated PR CI. Review, merge and release unverified.
