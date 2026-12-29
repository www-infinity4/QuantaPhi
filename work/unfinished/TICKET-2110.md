---
issue: 2110
project: "Cloudflare exit migration"
source_requests:
  - https://github.com/www-infinity4/QuantaPhi/issues/2110
state: scoped
dot: "🔵"
progress_percent: 0
progress_basis: "2026-11-22 checkpoint: 0 of 8 migration milestones completed; later progress must be verified against issue #2110."
sessions_spent: 1
sessions_remaining_estimate: unknown
agent: unassigned
lease_id: null
fence: null
lease_expires_at: null
task_session_id: null
last_observed_at_utc: "2026-11-22"
repo: www-infinity4/QuantaPhi
branch: plan/cloudflare-exit-2110-20261122
head_sha_at_checkpoint: 772f7144e2fefa933a87024ec1f7951ef4222100
pr: https://github.com/www-infinity4/QuantaPhi/pull/2111
tests: []
ci: []
merged: false
deployed: false
live_verified: false
blocker: "At the 2026-11-22 checkpoint, replacement hosting and data portability were unverified."
next_action: "Verify the current issue #2110 handoff and replacement hosting evidence."
---

# TICKET-2110 — Cloudflare exit · Google/GitHub infrastructure

Canonical issue: https://github.com/www-infinity4/QuantaPhi/issues/2110  
Source: owner's 2026-11-22 request to exchange Cloudflare-run components for their Google and GitHub infrastructure.  
Project: `www-infinity4/QuantaPhi` (coordinating `www-infinity4/Moltnook`; do not duplicate its runner ticket).  
Observed state: `scoped`. Migration: **0 of 8 milestones completed**. Sessions spent: 1 inventory session. Remaining sessions: unknown; depends on verified hosting and data portability. Date observed: 2026-11-22 UTC.  
No code migration, endpoint deployment, credentials, DNS changes, CI, browser acceptance, or Android verification has occurred from this issue.

## Verified inventory / uncertainties

| Component | Source / evidence | Replacement approach | Status |
| --- | --- | --- | --- |
| Cloudflare runtime | Connected account listed 85 Worker scripts (deployed inventory, not request activity) | Port contracts individually; **do not delete in bulk** | observed |
| D1 persistent data | Connected account listed 41 D1 databases (not all necessarily active) | Encrypted export, checksum/count validation, owner-controlled persistent SQL database with reliable backup/restore | observed; destination unknown |
| KV | Connected account listed one namespace | Portable KV replacement with explicit expiry/consistency semantics | observed |
| Durable Objects | `workers/platinum-switchboard/wrangler.json`; `workers/bubbles-cloud-browser/wrangler.toml` | Durable leases/coordinator/state and idempotent requests on a verified always-on host | source read |
| Browser/Brain integration | Bubbles browser Worker has `BRAIN`, `TOOLS`, `BROWSER`, `BRIDGE_DB`, `CONSENT` bindings | Server-held auth, request scopes, rate limits, signed runner, consent and stable job receipts | source read; hard dependency |
| `quantaphi.org` DNS | Connected active zone has five records; apex and www currently proxied | Verified registrar-managed authoritative DNS option and tested TLS, GitHub Pages host routing, callback paths | observed; hold |
| GitHub Pages static host | `www-infinity4.github.io/QuantaPhi` described as existing origin in project documentation; Moltnook README declares static GitHub Pages | Use direct GitHub Pages for static-only components | source documented; public endpoint check not established |
| Google | Known `quantaphi-bubbles-513901` OAuth project | Verify **actual** Google compute host + endpoint, region, storage and pricing before service deployment | blocked; Google Photos hashes/OAuth do not establish a server |
| Pages project list | Cloudflare API returned list options error | Resolve separately; do not infer zero projects | unknown |
| R2 | Account response says enable R2 in dashboard | No R2 migration assumption for this account | observed, not enabled |

## Safest first pilot — static business directory page

`workers/business-directory/wrangler-page.toml` deploys `quantaphi-national-directory-page` at `quantaphi.org/businesses*`. It has **no Worker binding** and serves HTML/JS sources from `businesses/index.html` and `businesses/directory-app.mjs`. Candidate for a GitHub Pages preview without new databases or auth. Its **separate** `quantaphi-national-directory-api` currently reads D1 `BUSINESS_DB`; **leave that API and legacy `/api/business/*` routes untouched**. See `docs/BUSINESS-DIRECTORY-DEPLOYMENT.md`.

Pilot tasks:
1. Validate relative asset paths, canonical redirects, CSP, API URL behavior and direct Github Pages preview without changing production.
2. Run existing `node scripts/build-business-directory-page-worker.mjs --check` and relevant page tests; add a failing parity test if changing routing/logic.
3. Check HTTP content types, HTML/JS parity, 320–412px Android layout and API read-only search on the preview; ensure no same-origin assumptions break.
4. Save separate CI and independent security-read receipts; only then propose any DNS or route change through a reversible change set.

## Data and identity invariants
- Keep private QuantaPhi/StarQuest/Brain/identity/advertising/user data out of public GitHub and unauthenticated Google Photos hashes.
- Quants, Star Coins, GITs, Bubble Bits, payout balances and billing records are separate. Prove idempotent journal reads/writes before redirecting money-related API.
- Google sign-in callback, CSRF/state/PKCE as applicable, owner-only GitHub signed execution, account separation and browser consent must remain valid on replacement endpoints.
- GitHub Actions is time-bounded CI/scheduled compute, not a 24-hour persistent Worker substitute; a hash is an integrity identifier, not a runnable server.
- No new paid Google service, credential exposure, mass delete, Cloudflare cancellation, DNS switch, or production rollout implied by this plan.

## Current handoff
Bubbles / Red: inventory read from connected sources. Orange: platform choice blocked by unverified real destination. Blue: no database import authorized. Green: no production code changed. Pink: no test run. Purple: no approved deployment decision. Black: issue/branch record only.

**Next executable action:** locate the actual owner-controlled Google compute resource (or identify an existing self-hosted always-on runtime), and independently verify its hosting, billing limits, persistence, URL and auth. Then build the non-destructive static page pilot on this issue's branch and test it. Track M01–M08 on issue #2110; do not create another migration ticket.

## 2026-12-28 · Indexxer owner-local AI pilot · Codex · 🟡

Scope from owner request on Dec 28. Replace Bubbles Cloudflare AI using existing Indexxer, English recall, math and color builder. Preserve hosting and other services. Base 1011d3104efec8faf199c8a4c40a765ee0538412, branch codex/2110-indexxer-phone-20261228, tested code 951e505c9da069a5c9429f81423c514287e08e38. One pilot session, estimated 2 of 6 stages complete, at least four follow-up sessions depending on device and independent storage access. Does not change overall migration percentage.

1. Done. Inventory #2393 runtime and #2395 Primary and Meta, Script 141 recall, #2297 recovery. Workers inference remains in workers/bubbles-tools/owner-inference.mjs and other consumers. Guido building references do not establish post-quantum encryption.
2. Done in source. Explicit askIndexxer or python3 -I -B -S src/indexxer_brain.py chat. Trusted lab only. First 30 recall candidates, normalized phrase matching, evidence limited to excerpts. Integer expressions with rational results. Build a card about SUBJECT creates private escaped HTML via feed_job and apply_job with fixed digest check. Never pass free-form test commands. Use /reset between topics and /exit to stop. No automatic remote inference.
3. Next action. Run tools/C13B0-INDEXXER-2110.sh on the owner phone. Check Silver Atlas, follow-up, reset, limits, latency and compare memory counts with prior trusted backup. Live copies are per-database and can use substantial disk space.
4. Verify approved private code and data destinations separately. Restore to a clean device, compare counts and manifests, check actual network disconnection and replay. No private uploads from this cart. Validate separate Gaido implementation and key recovery with owner evidence.
5. Check English and math coverage, multi-step jobs through signed executor, tool receipts and rollback. Run owner-only comparisons on the existing chat UI before any inference switch. Keep users isolated.
6. Only after review, approval, exact-head CI and device acceptance, route supported traffic with rollback, verify remote invocation counts and retain original backups. Rollback now is simply exiting local chat.

Tests initially failed without the new entry points. 124 Python tests, two Node adapter tests, one separate synthetic encrypted recovery test passed. Phone cart tested in disposable homes with synthetic documents and a simulated GitHub CLI for the network variant. Independent phone, live network, deployment, CI and customer traffic unverified.

### 2026-12-28 · Codex session 2 · 🟡 · #2396

Pilot remains at 2/6 stages with four or more sessions estimated. Original head a5f0bdf passed five general workflows. V2 code 7150a8d9ef31efa2ab6af9a787f307a0ada7c63e passes 127 Python suite tests, two Node adapter tests and two recovery tests locally. The new calculator job generates a standalone Python file, validates arithmetic and rejection cases and returns its private path. English arithmetic and follow-up titles covered. Read-only pair checks require optional private ~/.bubbles-141/replica-check.json as described in tools/omni_backup/phone_check.py. Never commit this file. All three pairs passed with synthetic storage. Device separation, actual remote data, Android and production still pending. Next run V2 on phone and review aggregate results. Stop with /exit.

### 2026-12-29 · Codex session 3 · 🟡 · #2396

Pilot 2/6 stages, four or more remaining. V2 df032d46 passed five general workflows. V3 code 1aaff4a4fbbec11679d4d5441076799b040b9836 passed 130 Python, 2 Node and 2 recovery tests. All 14 packaged files matched the pinned source. Check builder queue reads aggregate field counts only. Build a search tool uses brain/bubbles_color_builder.py on a fixed private job, reruns the generated tool and records a local receipt. Tested in a temporary home including actual line search. No arbitrary phone queue execution or remote push from chat. Moltnook bubbles-owner-message.yml exposes fixed tasks only. No general dispatch or new permissions added. Next run V3 on the phone, check original queue and real memory, and verify remote restore. Android, signed build handoff, production inference change and independent backup storage pending.

### 2026-12-29 · Codex session 4 · 🔵 · #2396

Owner requested Bubbles program responses and optional Termux wake queue.
Branch codex/2110-indexxer-phone-20261228 from ef5754b2fb0d9e2c35e1ec9abd391255fb5871a7.
Source b6d3d04e5d6060e3313b29421047e9a4945425bf. The new default adapter
arithmetic regression failed before routing and passes now. 69 Python
Indexxer/queue, 3 Node and 2 synthetic recovery tests passed. Verified 16
cart inputs against GitHub. Reviewed the separate builder mode, HMAC before
IRC, private pipe and absence of network command execution. Simulated mu,
UDP and IRC with real Unix socketpair for IRC framing. No device or live
service acceptance. Pilot remains 2/6 stages (33% estimated), 4+ sessions
remaining. Next run tools/C13B0-INDEXXER-2110.sh on Android and check
arithmetic plus a known document. See docs/indexxer-responses.md. Hosted
routing unchanged. CI and merge receipts tracked on #2110.

### 2026-12-29 · Codex session 5 · 🔵 · paired IRC delivery

Branch codex/2110-paired-irc from 1b6d9b875ea7edcec13a50638bb148ad0317cb39.
Source 293b78fdaffc79d99536455501c51dfbb5f14edb. Regression initially
failed for missing cross(). 70 Python and 3 Node tests passed. Socket
pairs simulated two IRC clients, including PONG-only, sender mismatch
and stale ACK rejection. Unavailable no longer invokes fallback.
No phone, installed soju, upstream or original mod source in the test
environment. Pilot still 2/6 stages (33% estimated), 4+ sessions left.
Next run the paired probe per docs/indexxer-responses.md on the private
network and compare with upstream logs. No deployment or merge claimed.

### 2026-12-29 · Codex · launcher safeguards and UDP diagnostics · 🔵

Base 6bf47b335ac5550c61030b772b7412c6647dce4d. Both launcher regression tests failed before the repair.
Three tests passed after separating backup and replica modes and adding
loopback-only --network-check. Both pins verified 16/16 against GitHub.
Real Python UDP, simulated nc senders, disposable homes and stub recovery.
No device, real BusyBox, private backup or live IRC acceptance. Pilot
2/6 estimated, session 6, 4+ remaining. Next verify --network-check on
Termux separately from the held chat and recovery launchers.
