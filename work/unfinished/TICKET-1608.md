---
issue: 1608
project: "Persistent unique ad delivery and first-party creative inventory"
source_requests:
  - "2026-11-06 owner: ads showing must never repeat; create data inventory for new authentic ads"
state: review_pending
dot: "🟡"
progress_percent: 35
progress_basis: "Estimated 3 of 9 release gates partly met: source selector/history, D1 table/API source, source-fed UI; focused tests pass and prior additive migration receipt exists, but exact-head CI, authenticated claims, release and device acceptance remain open"
sessions_spent: 2
sessions_remaining_estimate: "2–4 source/review sessions plus authenticated identity and device verification"
agent: "Copilot PR 1734 integration repair (not a coordinator lease)"
lease_id: null
lease_expires_at: null
task_session_id: null
fence: null
last_observed_at_utc: "2026-12-03T08:20:00Z"
repo: www-infinity4/QuantaPhi
branch: "fix/ad-no-repeat-catalog-20261106"
head_sha: "ae311db62c9b5e7194df07684faa3a497b520039"
pr: "https://github.com/www-infinity4/QuantaPhi/pull/1734"
tests:
  - "ae311db: Quick Ads and product-directory Worker syntax checks pass; focused tests 18/18 pass"
  - "ae311db: existing ledger/site-integrity/homepage tests 20/20 pass"
  - "ae311db: additional carousel/homepage tests 26/27 pass; pre-existing owner-stability source assertion fails, unchanged from main"
ci:
  - "https://github.com/www-infinity4/QuantaPhi/actions/runs/47065445115 — ae311db, action_required, zero jobs; not a pass"
merged: false
deployed: false
live_verified: false
blocker: "Exact-head CI action_required; unrelated main regression and CodeQL findings recorded below; no account-wide authenticated atomic ad-claim route, approved external creatives, other-placement integration or Worker/homepage deployment/device acceptance"
next_action: "Root: approve and run existing exact-head PR 1734 CI for the repaired head"
---

# Ticket #1608 — 2026-11-06 session

Existing [#1608](https://github.com/www-infinity4/QuantaPhi/issues/1608) reused for non-repeat requirement instead of opening a duplicate. Related content rights [#1315](https://github.com/www-infinity4/QuantaPhi/issues/1315) and product directory [#1423](https://github.com/www-infinity4/QuantaPhi/issues/1423).

## Actual branch work
- `quick-ads-core.mjs`: select only unseen ads; empty inventory means `null`. Reviewed D1 new creative catalog with stable equivalence keys.
- `quick-ads.mjs`: browser-persistent seen history, fail-closed when history cannot be committed, reviewed Worker catalog feed.
- `quick-ads.css`: actual rights-cleared thumbnails when present.
- `workers/product-directory/worker.mjs` and `migrations/0001-ad-creatives.sql`: existing D1 read-only approved catalog and reserved per-account unique receipt table, no actual production SQL changes.
- `test/quick-ads.test.mjs` and `test/product-directory-worker.test.mjs`: regression cases for exhausted inventory, catalog acceptance and SQL rights gates.
- `docs/AD-CREATIVE-NOREPEAT.md`: release and security details.

## Known limitations
Browser-local history does not protect against cleared browser data, all simultaneous tabs or other devices. Atomic signed-in D1 claims are required for that. Other site ad placements and external providers are not yet covered. The existing Cloudflare D1 database was changed *additively* on 2026-11-06: ad_creatives/ad_seen_receipts tables and indexes created successfully. Cloudflare readback confirmed existing catalog brands=8, collections=9, offers=0 and new ad_creatives=0, ad_seen_receipts=0. No sponsor/brand creative was inserted. The Worker and homepage code are still not deployed; do not interpret staged code as delivered production behavior.

Next gate: exact-head CI, independent review, migration/readback, Android acceptance and identity claim integration.

## 2026-12-03 — owner-authorized PR integration repair

Request: [PR comment 7371888227](https://github.com/www-infinity4/QuantaPhi/pull/1734#issuecomment-7371888227). Same issue and branch retained; no coordinator claim or active lease on this ticket was observed. This is the second documented source session, not a new release authorization.

- Input feature head: `b2405cfb8eda095b5f4e54cb67c092e3a1dd327a`; all 22 feature commits inspected.
- Main had advanced beyond the comment's `b7e84ca5bbb2fbe3da36abfc20f0d1cef15b502c`. Fetched main `cb130a474eb5a0d32096d89df1d4a5cac7d5ed66` and created true two-parent merge `ae311db62c9b5e7194df07684faa3a497b520039`, with the feature head first and fetched main second.
- Resolved only `index.html` and `work/unfinished/INDEX.md`: retained no-repeat JS/CSS cache versions, main's newer story switchboard URL and all surrounding main assets; preserved both #1608 and #1905 routing entries. No ad selector, Worker, authorization, signed receipt, wallet-asset or production-gate behavior changed during this repair.
- Actual historical failing logs inspected: [42182799979](https://github.com/www-infinity4/QuantaPhi/actions/runs/42182799979) showed stale homepage asset assertions; [42182834659](https://github.com/www-infinity4/QuantaPhi/actions/runs/42182834659) showed the primary-key assertion failure. Both were already fixed by feature commits `6b9a4d3` / `35579f8`; baseline and repaired focused suites pass. No new runtime defect was found, so no additional regression was invented.

### Local receipts at merge `ae311db`

- `node --check quick-ads-core.mjs`, `node --check quick-ads.mjs`, `node --check workers/product-directory/worker.mjs`: all pass.
- `node --test test/product-directory-worker.test.mjs test/quick-ads.test.mjs`: **18/18 pass**.
- `node --test test/unfinished-ledger.test.mjs test/site-integrity-guard.test.mjs test/site-integrity-publish.test.mjs test/site-integrity-page-coverage.test.mjs test/physics-card.test.cjs test/index-escaped-newline.test.cjs`: **20/20 pass**.
- `node --test test/shopphi-smooth-rotation.test.mjs test/shopphi-showcase.test.mjs test/oracle-story-sequencer.test.mjs test/housing-help.test.mjs test/quick-card-owner-stability.regression.test.mjs`: **26/27 pass**. Unresolved unrelated failure: `test/quick-card-owner-stability.regression.test.mjs:16` expects the old literal `next.addEventListener('click',()=>advance(1))` in `oracle-card-deck.js`. Both files and the related switchboard module are byte-identical to fetched main. Not weakened or repaired here.
- Changed resolution files passed secret scanning and scoped `git diff --check`. The whole incoming main diff has pre-existing trailing whitespace in unrelated files; those files were not edited.
- Independent read-only source review: **no significant issues found**.
- Browser acceptance was not run locally (Playwright unavailable). Existing remote CI is **not green**: [Quick Ads PR run 47065445115](https://github.com/www-infinity4/QuantaPhi/actions/runs/47065445115) and [push run 47065438578](https://github.com/www-infinity4/QuantaPhi/actions/runs/47065438578) report `action_required`; log lookup confirms zero jobs, not failed execution. Root must resolve the existing GitHub approval/policy gate without bypassing it.

### Security scan limitations and unresolved main findings

CodeQL completed Actions/Python/JavaScript analyses with **13 alerts**, then timed out before every language completed; the checker explicitly instructed not to rerun. No alert points into the Quick Ads feature or the repaired conflict hunks. All reported files are byte-identical to fetched main:

- Existing workflow hardening finding: missing explicit token permissions in `.github/workflows/phi-image-quality.yml:66–84`; **not fixed**, outside this repair.
- URL/HTML regex findings in test-only extraction, fixture routing or source assertions: `test/test_identity_shield_public_monitor.py:37` (2), `test/work-control-evidence.test.mjs:7`, `test/gemini-card.test.mjs:20`, `test/claude-steward.test.mjs:23,170`, `test/identity-shield-card.test.mjs:20,34,35`, `test/site-health-watch-security.test.mjs:78`. These are not production URL authorization or HTML sanitization boundaries.
- `scripts/obsidian-vault-export.mjs:16`: regex stripping in source-ticket Markdown text, not an HTML safety guarantee; unchanged, no ad integration path. `test-ground-ai/engine.mjs:37–38`: structural draft scoring, explicitly not sanitization or browser execution. No sanitizer guarantee is claimed; any broader hardening remains separate.

No finding was silently repaired or treated as a completed clean security scan. Progress remains an estimated **35%**, yellow for review pending, with **2–4+** further source/review sessions plus authenticated/device verification still estimated. The 2026-11-06 additive D1 receipt above is historical, not reverified this session. Account-wide atomic signed-in claims, other placements, genuinely approved inventory, independent root review, exact-head CI, deployment/readback and Android acceptance remain open. No credits, spend, SQL mutation, deployment, force-push or PR merge was performed.


### Codex reconciliation · PR #1734 · 2026-12-20 UTC

🟡 source_tested · 50% of integration (one session spent, 1–2 estimated remaining). Merged main 2650e30f6 locally with 8287f17178 and ran 3 Node test file(s) successfully. No lease claimed. Next check updated PR CI. Review, merge and release unverified.
