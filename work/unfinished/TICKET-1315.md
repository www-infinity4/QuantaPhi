---
issue: 1315
project: "QuantaPhi Quant feed/ads and privacy"
source_requests:
  - https://github.com/www-infinity4/QuantaPhi/issues/1315
state: implementing
dot: "🔴"
progress_percent: 18
progress_basis: "Issue scoped, no independently accepted product, partner grant, payout or email send; Explainable in-app ranking, sponsor disclosure, consented metrics and zero unrelated wallet mutation"
sessions_spent: 3
sessions_remaining_estimate: unknown
agent: "ChatGPT issue scoping, no coordinator lease"
lease_id: null
lease_expires_at: null
task_session_id: null
fence: null
repo: www-infinity4/QuantaPhi
branch: trend-card-orange-pilot-20261107
head_sha: 542f8249e13a42822ab38efb9d42ba627a48429d
pr: 1781
tests:
  - "Infinity Trend-to-Card pilot checks run 42348331838: passed on 542f8249e13a42822ab38efb9d42ba627a48429d"
merged: false
deployed: false
live_verified: false
blocker: "Quant-AI data is connected and staging /decision works, but production site TREND_CARD_ENGINE binding/PR merge, an actual signed-in user decision receipt, independent browser/artist QA, and public ad moderation are outstanding"
next_action: "Review remaining CI and browser failures; verify private TREND_CARD_ENGINE site binding in staging; then merge/deploy only after Red rights and Android acceptance"
---

# TICKET-1315: QuantaPhi Quant feed/ads and privacy

## November 7, 2026 · User-requested live carousel recovery
- **Confirmed blocker:** OTC cards were only in unmerged PR #1738, and main still had no `essentialsQuickCards` registration. Original PR is mergeable=false.
- Small main-based release branch: `feat/otc-blue-star-neosporin-carousel-20261107`. Reuses existing #1315 issue and prior reviewed seed code; changes no wallet/identity/checkout. Preserves existing #1738 for optional Power Chain functionality and later conflict resolution.
- Five independent editorial OTC source cards including **Blue Star Anti-Itch 2 oz** (Walmart item 10316529) and **Neosporin Original Triple Antibiotic 1 oz** (Walmart item 10294303). First aid is distinct from skin itch; real source-hosted photographs, official item links, no stale prices or paid ads.
- Main Oracle viewer has direct Blue Star and Neosporin jump buttons; hidden source host supplies the original interactive article, shared Follow/Star/Collect/Share/Build controls, Public and Following, and no medical click/view profiling. Photo failure keeps the item actionable.
- Reviewed JSON importer capacity <=120 records per batch is preserved; zero additional unreviewed listing claims.
- Added Node source + wiring tests and Android-width Playwright navigation/Following tests into the existing CI. **Exact-head CI, independent review, merge, deployment and live Android acceptance are pending until verified**.
- Status: estimated 18% of full #1315 acceptance; not an accepted sponsorship or live merchant partnership. No coordinator lease claimed.

# TICKET-1315: QuantaPhi Quant feed/ads and privacy

Canonical issue: https://github.com/www-infinity4/QuantaPhi/issues/1315

Status: scoped RED; no accepted external commercial partnership, connected provider account, site-side product or email send is claimed. This is one documented planning session, not an execution lease.

## First verified requirement
Inspect QuantaPhi first-party feed ranking, source attribution, ad controls and wallet isolation.

## Completion definition
Explainable in-app ranking, sponsor disclosure, consented metrics and zero unrelated wallet mutation.

## Dependencies and security
- Official partnership grants and ownership proof are external decisions.
- No blanket administrator rights to X, Facebook, ChatGPT or provider customer accounts.
- No passwords, private customer data, credentials, email harvest or platform bypass.
- Auth scopes must be least privilege, per business and revocable.
- Do not edit QuantaPhi wallet or Cloudflare identity bindings.
- Source PR, exact-head tests and independent acceptance must precede any completion claim.
- Send messages only after verified contacts and owner-approved recipient batch, with delivery receipts.

## Session receipt
GitHub issue created during the owner-request scoping session; checkpoint staged in a documentation-only branch. No real implementation, provider consent, commercial payout or outside send has occurred.

## November 7 · Trend-to-Card engineering receipt (second documented session)
- Source draft on `trend-card-orange-pilot-20261107`: static public creator shelf next to sponsor board; `trend-card-core.mjs` source/Quant review gates; isolated D1 Worker and SQL; 8 durable role definitions and authenticated claim/complete paths; Pink Floyd *Animals 50* official-source row proposed only; docs and focused Node tests.
- Local test record: seven initial focused tests passed, with additional lease/receipt scenario added afterward. GitHub CI and Android readback not yet established.
- No active coordinator lease claimed; this is not an assertion eight autonomous agents were spawned or a Cloudflare Worker deployed. No wallet, customer identity or production state mutated.
- Orange approval route deliberately 503 until an actual trusted Quant AI verdict and reviewer grant are connected. Nothing auto-posts.
- Next action: open reviewable PR, check exact-head CI, inspect worker security and Red/Green Android behavior, then deploy to isolated staging if approved.

## November 7 · On-demand Quant AI correction and implementation (third documented session)
- Independently inspected Cloudflare: production `quant-ai` Worker has `DB` (Quant-AI), `QUANTA_DB` (infinity-ledger), `IDENTITY_DB` (starquest-ledger), and `quantaphi-site` already binds two service aliases to the existing `quant-ai` Worker. No new model, Quant mint, wallet transfer, account secret or permanent model loop needed.
- Verified bounded aggregate **all-account** counts only: the Quant AI D1 had 0 packet/tag/event rows; the authoritative ledger had 37 committed searches, 471 card interactions, 97 collected items and 202 research revisions. These are not any one person's counts and no identity or raw personal record was released in the report.
- Added `workers/trend-card-engine/quant-decision.mjs` to read the existing databases only on authenticated explicit `consent:true` request. It resolves the existing SQ device token server-side; requires active wallet; reads **only that user's** bounded committed search history, interactions, collects, and permissioned/active Quant tag evidence; returns ranked card IDs/reasons and evidence counts without wallet IDs or raw queries. It never grants public ad placement.
- Added `POST /decision` and restricted CORS to staged Trend-to-Card Worker; updated D1/service bindings and deployed a new Cloudflare staging version `6fa83626-9f32-4f95-bf17-7ab0b34525bf`, deployment `7f92a1d3-4b27-4c36-b52c-cc0c976485a1`. Verified `/health` readback shows both Quant AI service and data connections true, `decision_mode=on_demand_per_user`, zero active autonomous bots. `/featured` returns no publicly approved items, as intended.
- Updated Orange's durable D1 job from blocked to **queued**, because existing Quant AI evidence is available and actual work is triggered only when a permitted user requests a recommendation. This does not clear the independent public rights/moderation blocker.
- Added `quanta-feed-orange.mjs`, optional For You/Next handoff, and a private site Worker route via `TREND_CARD_ENGINE`, staged on PR #1781 only. Missing binding fails closed, legacy Quant ranking remains fallback; visitor selection triggers the read, not background periodic scoring.
- Dedicated `Infinity Trend-to-Card pilot checks` CI run 42348331838 passed. Broader repo still reports an artist radio source failure; Android browser status requires final inspection. Source PR #1781 is **open/draft/unmerged**, production homepage and same-origin Orange proxy not yet live. No actual signed-in visitor request verified yet; do not call it production complete.
- Next single action: Red review broad CI and verify site-binding + signed-in synthetic Android browser acceptance, then release through approved merge and on-site readback.

## November 8, 2026 CT · Quant event ingestion source stage

- Reused canonical issue [#1315](https://github.com/www-infinity4/QuantaPhi/issues/1315); related to genuine click telemetry in #1674. **No new ticket or coordinator lease claimed.** Isolated clean-main branch `feat/quant-events-d1-queue-1315-20261108`, draft [PR #1884](https://github.com/www-infinity4/QuantaPhi/pull/1884).
- Staged `workers/quant-events/` with separate, **unapplied** D1 `users/events` schema (epoch milliseconds, compound user/type/time index, idempotent event keys), authenticated trusted Worker ingestion, Queues/DLQ config *example*, and Node 22/Python SQLite CI smoke workflow. `quant-ai.quant_events` and all Quanta/StarCoin/GIT/wallet ledgers were not modified.
- Source package verification before GitHub stage: **17 Node and 4 Python SQLite tests passed; local TypeScript type-check passed**. Initial new GitHub workflow failed on a test-only `const URL` shadowing error; fixed in `dd8feadb5388f7619e6dc1012dd5ca60f9cdbbef`. Fresh exact-head GitHub CI status is **pending verification** and must be inspected before review.
- Status **source staged, production unverified**; not merged, no D1 migrations, Queue/DLQ provisioning, secret/binding changes, tracked production events, BI writes, credits or payouts.
- Estimate: issue-wide progress remains **18% as last documented** pending accepted opt-in personal ranking/real sponsorship and actual release receipts. Session: one focused source-staging continuation; remaining sessions unknown.
- Gate: existing signed account/user verification, behavioral and postal metadata consent, documented retention and erasure, explicit infrastructure budget, isolated staging D1 migration, queue backlog/load verification, exact-head CI and independent security review.
- **Next single executable action:** verify [PR #1884](https://github.com/www-infinity4/QuantaPhi/pull/1884) exact-head CI and resolve its failures; then pass isolated backend to independent reviewer. No production rollout yet.


## November 8, 2026 CT · Signed identity and location consent hardening of draft PR #1884

- Continued **the same** existing issue [#1315](https://github.com/www-infinity4/QuantaPhi/issues/1315), same draft PR [#1884](https://github.com/www-infinity4/QuantaPhi/pull/1884), same isolated `feat/quant-events-d1-queue-1315-20261108` branch. No fresh issue, external identity adapter, runner lease, resource purchase or production deployment.
- Source change: ingress now verifies short-lived HMAC-SHA256 subject proof from a *future trusted QuantaPhi signed-in identity bridge*, rejects missing/expired/tampered/mismatched user identity, and returns 503 when identity secret or explicit INGEST_MODE is absent. Bearer alone is not enough to authorize a JSON user ID.
- Region/postal extraction is privacy-gated: neither may enter Queue/D1 unless the trusted identity source signs `geo=1` after consent **and** the reviewed server `GEO_STORAGE_ENABLED=true` flag exists. Otherwise stored edge values are null. No actual customer consent was claimed.
- Local test-first receipt: six new identity/geo/mode tests initially reproduced failures in prior Worker; after Green repair, **23/23 Node tests**, **4/4 Python SQLite tests** and TypeScript `tsc --noEmit` passed in the working container.
- GitHub CI at source head `8adc3c6f6d0c97aa184f7ada26c096569218eabc`: all **5/5 workflows completed success**; dedicated Quant events workflow [run 42559549406](https://github.com/www-infinity4/QuantaPhi/actions/runs/42559549406) completed **13/13 Worker/SQLite tests** and a passing Python schema check. This checkpoint append itself will advance the head and must be rechecked separately.
- Review state: no independent PR review recorded at inspection. Existing QuantaPhi authenticated identity signer wiring, consent audit/retention, paid Queue + isolated D1 resource budget, isolated staging migration and real load/Android readback are still **blocked**. Do not merge/deploy/publish tracked events until gates pass. Parent issue-wide prior progress estimate 18% remains unchanged; source improvement is not production acceptance.
- **Next executable action:** have an independent reviewer validate the HMAC identity adapter contract and consent policy against QuantaPhi's actual signed-in session gateway; then authorize isolated D1/Queue staging and observe Queue → D1 replay/readback before considering release.

## November 8, 2026 CT · Wallet-verified event bridge and CI repair (#1884)

- **Same issue [#1315](https://github.com/www-infinity4/QuantaPhi/issues/1315)** and same draft [PR #1884](https://github.com/www-infinity4/QuantaPhi/pull/1884); scope isolated to opt-in telemetry, no new project, lease or unreviewed deployment.
- Built `workers/quant-events/src/wallet-bridge.mjs`: reuses the **existing** `walletIdentity(request,env)` server verifier and BOT_WALLET service binding; blocks `bc_` pairing credentials and client-supplied user IDs; maps a verified Wallet subject to an HMAC pseudonym. Uses independent service bearer + short-lived signed identity proof to send only recognized Quick Card interaction types to ingest. No browser credentials or raw Wallet ID are sent to the event Worker.
- Added isolated `quant_event_consents` migration `0002_quant_event_consents.sql`, consent checks including revocation, and an opt-in protocol *without* a public auto-consent route. Location consent stays OFF (`geo=0`); only verified analytics-consent rows authorize events. No real users have been consented or profiled.
- Introduced **fail-closed** `/api/quant-events` route in central site Worker guarded by `EVENTS_BRIDGE_ENABLED==='true'` and an isolated `EVENTS_BRIDGE` service binding. No route activation, resource, secret, or binding was changed in Cloudflare. Separate bridge Worker requires BOT_WALLET / EVENT_CONSENT_DB / EVENTS_SERVICE and secret bindings if ever approved; included template is `wrangler.bridge.example.jsonc`, not a deployable configuration.
- **Test-first receipts:** missing Wallet bridge initially caused [GitHub Quant events run 42561151332](https://github.com/www-infinity4/QuantaPhi/actions/runs/42561151332) failure. Static import in site Worker broke older VM/data-URL regression tests; changed architecture to isolate bridge behind service binding and corrected integration fixture syntax. These are genuine failed tests, not omitted artifacts.
- **Exact source head** `e9d678f58cdbe6265f2661b91b523adbd7980602`: 15/15 GitHub workflows completed **success**; dedicated Quant events [run 42561853263](https://github.com/www-infinity4/QuantaPhi/actions/runs/42561853263) reports **24/24 Node tests passing** plus Python SQLite schema and compound index check, including synthetic Wallet→consent→HMAC→Queue path, consent revocation and no D1 persistence claim. Site, wallet, Bubbles and protected page regressions also success. GitHub reported mergeable=true and draft/open; no independent PR approval.
- **Production state:** `quant-ai.quant_events`, StarCoin, Quants, GIT, Bubble Bits and all wallet/identity databases untouched. No telemetry D1/Queue/DLQ provisioned; no D1 migration, paid resource, site deployment, customer session acceptance, or browser consent UI. This remains source-tested, **NOT independently approved or live**. Broader issue progress remains the previously documented 18% estimate.
- **Next single executable action:** obtain independent privacy/security review of the isolated service-binding/consent contract; then, with explicit resource budget and owner-authorized staged test consent, provision separate staging D1/Queue/DLQ, verify Queue→D1 and revoke/delete behavior, and benchmark before any real user events. New documentation-only checkpoint commit will require a fresh exact-head CI readback.


## November 8, 2026 CT · Analytics consent settings, delayed Queue revocation guard (#1884)

- Continued **same** issue [#1315](https://github.com/www-infinity4/QuantaPhi/issues/1315), same draft [PR #1884](https://github.com/www-infinity4/QuantaPhi/pull/1884). No new issue, no coordinator lease, no resource purchase or Cloudflare migration/deployment.
- Added disabled-by-default `/api/quant-events/consent` preference route in site Worker and isolated bridge Worker; independent `EVENT_CONSENT_MANAGEMENT_ENABLED=true` flag; Wallet-verifier-only GET status and explicit checked v1 POST grant/revoke, no client-selected user ID. Both collection and consent management flags remain OFF by default. Added `quant-events-privacy.html` and `quant-events-privacy.mjs` with readable Oracle-style mobile controls, no automatic grant, existing Wallet token resolver, explicit statement that this is separate from Google Analytics/AdSense; linked from Account Connections and privacy policy.
- The Queue D1 consumer now uses **atomic per-insert consent guards** on `quant_event_consents` with revoked flag and a consent-start epoch not later than the server-accepted event timestamp. 16-row prepared INSERT uses 98 bound parameters, within the 100 cap. Delayed queued messages are dropped when revoked or accepted before a renewed opt-in. Mixed-consent batches cannot write another account. Direct D1 now requires explicit `DIRECT_STAGING_ALLOWED=true` and applies the same consent SQL guard; production Queue mode remains recommended.
- Test-first red receipts: consent tests initially failed before endpoint implementation and initial fixture syntax was corrected; queued-after-revoke tests failed before guarded SQL was added; direct-mode unlock regression failed before code repair. Broad site VM regressions from prior iteration remained resolved by private service-binding isolation.
- **Exact code/doc head at verification:** `2a609cb0c058d24f35c801bdb1b874b20f7580e7`. **20/20 GitHub workflows success**, no pending or failures. Dedicated [Quant events CI run #42563356314](https://github.com/www-infinity4/QuantaPhi/actions/runs/42563356314): **37/37 Node tests pass**, SQLite migration & compound-index check pass. Includes synthetic consent grant/revocation, 0 unintended event insert after queued revoke/regrant, privacy page contract and direct staging lock tests. This checkpoint commit itself will advance PR head; recheck exact-head CI after commit before finalizing.
- **Still incomplete:** standalone consent page and Worker are **not deployed**; no live account, Queue, D1, card event provider, BI tool, currency/Wallet changes or actual user consent has been captured. Data export/deletion and retention lifecycle, per-user rate limit/backpressure, third-party analytics separation, Cloudflare staging budget and independent privacy/security review remain required. The overall issue #1315 encompasses ranking/ads and stays at prior 18% estimate; source-only telemetry is not commercial completion.
- **Next executable action:** have an independent reviewer assess consent text, request boundaries, stale Queue and erasure/export design against site/Wallet identity rules, then approve isolated staging with an explicit spend cap. Do not merge/enable tracking without that review and live-readback evidence.


## November 8, 2026 CT · Source merged and isolated staging receipt (#1884)

- This documents **existing** #1315, not a duplicate issue or a new release authorization. The owner explicitly asked for Cloudflare staging and merge. GitHub [PR #1884](https://github.com/www-infinity4/QuantaPhi/pull/1884) was squash **merged** into `main`: commit [`df93c0c9ddf1fba370b613e04586ca32918404a7`](https://github.com/www-infinity4/QuantaPhi/commit/df93c0c9ddf1fba370b613e04586ca32918404a7). Verified closed/merged=true and merged timestamp `2026-11-09T05:29:46Z`. GitHub `main` has the Worker/consent source and disabled-by-default site routes.
- At tested pre-merge source SHA `b5434c731ac2e77db496ba46e9882fdf7cccdeaa`, **20/20 PR CI workflows SUCCESS**, dedicated [run 42567316682](https://github.com/www-infinity4/QuantaPhi/actions/runs/42567316682) **42/42 Node tests plus SQLite schema/index check SUCCESS**. Six Copilot review comments found; six fixes committed, replied, and resolved. Copilot posted a COMMENTED review (full agentic suite unavailable), **not a formal independent APPROVED review**; owner expressly authorized source-only merge and production event flags remain off.
- Real Cloudflare staging: created isolated D1 `quantaphi-quant-events-staging`, separate Queue `quantaphi-quant-events-staging`, DLQ `quantaphi-quant-events-staging-dlq`, and small HTTP pull consumer; installed migrations 0001 and 0002 with `users/events/quant_event_consents` and two indexes. Synthetic event `stage-event-00000001`: Queue push/pull, consent-gated D1 batch receipts changes `[1,1]`, SQL readback, Queue ack. Synthetic event `stage-event-00000002`: queued before consent withdrawal, guarded D1 insertion changed `0` rows, SELECT found `0`, ack. Cleanup removed the three synthetic records, and final staging D1 counts `users=0/events=0/consents=0`. Queue backlog was 0 on readback.
- **Production remains OFF**: Cloudflare live `quantaphi-site` settings at inspection had `BUBBLES_CONNECTIONS`, `CODEPHI`, `QUANT_AI`, `QUANTAI` bindings but no `EVENTS_BRIDGE` or event enable flags; last read deployment dated November 6. No real user analytics, new production Worker, Wallet mutation, BI export, paid load test, or 100k DAU benchmark. Staging canary used HTTP pull and API SQL (not the exact compiled Worker script), so full repo Worker runtime acceptance is a separate gate.
- **Unfinished steps:** isolated compiled staging Worker deployment/Queue consumer, staging secret/service wiring, actual Wallet-user consent UI test, retention/export/delete and abuse/budget safeguards, independent privacy/security acceptance before production activation. No general issue #1315 completion or user-facing card revenue claims. Keep existing broader issue progress estimate 18% until other feed/ranking acceptance milestones.


## November 17, 2026 CT · Aware Carousel owner-reviewable programming and repair (#1902)

- Owner request: let the existing aware carousel observe a card, prepare genuine code-writing/repair work, and reuse Bubbles' signed repository engine instead of treating ads as mere impressions.
- Reused existing canonical issue #1315 and [PR #1902](https://github.com/www-infinity4/QuantaPhi/pull/1902); **no new issue, second scheduler, credential, live model invocation or executor lease claimed**.
- RED-first test commit [11481b84](https://github.com/www-infinity4/QuantaPhi/commit/11481b84dd3ffe2f9bacbd7f1867e4ded81ceceb): [Oracle CI run 44208965920](https://github.com/www-infinity4/QuantaPhi/actions/runs/44208965920) **failed 3 aware-writing regressions (69/72 passed)** before the module and wiring existed.
- GREEN source change: new oracle-aware-write.mjs, original oracle-card-deck.js integration, Android-accessible collapsed styles, and expanded existing Oracle CI workflow. **Prepare → review → Open Bubbles work editor → owner Start work**; not an invented executor or autonomous merge.
- No ad copy, medical guess, personal chat, health state or page text becomes a programming command. Only selected card ID/category, bounded DOM image/mount signals and a deliberately typed owner note enter a draft. Backend owner-work authorization, lease and independent review remain authoritative.
- At [44517cd](https://github.com/www-infinity4/QuantaPhi/commit/44517cd99224fb14db23e65ad15722add50ebe2f), [Oracle CI run 44209238530](https://github.com/www-infinity4/QuantaPhi/actions/runs/44209238530) succeeded: **72/72 Node tests**, parser and whitespace checks green. Source-only proof; not an Android/browser or live writing receipt.
- PR #1902 remains open and mergeable with no recorded independent APPROVED review at checkpoint; 66-workflow exact-head matrix was underway. No guarded merge, Cloudflare deployment, actual code-writing job or live ad campaign claimed.
- Overall multi-lane issue progress stays at earlier 18% estimate; this writing slice is source-implemented but not yet accepted in production. No coordinator lease claimed.
- **Next single action:** exact-head full CI, independent review, expected-head merge if eligible, production/Android readback and a separately authenticated Bubbles patch-writing execution receipt.

## November 17 · Bubbles selected-card in-page conversation handoff
- **Scope:** owner-initiated Ask Bubbles about this card button on the actual Oracle stage, reusing the existing Bubbles chat without replacing it or navigating to a separate service. Actual selected card ID/title/category are copied as a bounded quoted draft for the user's review; no page/ad instructions, login, payment or private state is imported or executed.
- **Test:** local RED before module addition reproduced missing module; after implementation 3/3 focused pure Node tests passed and parser check passed. Integration test adds source wiring assertions; exact-head GitHub CI and device acceptance still required.
- **Boundary:** a displayed card label is not a provider-integrated X feed, purchase, TV cast or phone automation receipt. User must explicitly press Send; existing owner action/credential gates remain unchanged. No new data publication or provider account connection.
- **Dependencies:** PR #1065 Bubbles APK card overlay, PR #629 local inference, PR #1836 first-party public card handoff, and actual official provider adapters are separate incomplete requirements. Cellular access without operator authorization is not in scope; offline Bluetooth/Wi-Fi Direct should use device permissions and platform APIs.
- **Job:** continue #1315 / PR #1902, no duplicate ticket or coordinator lease claimed. Review exact-head diff, CI, independent approval, browser/Android then release verification before marking accepted.

### November 17 follow-up · preserve unsent composer on card-context request
- Test-first: 4th focused regression initially failed because retry status helper was absent; after the correction 4/4 focused Node tests passed locally and parser check passed. Bubbles keeps an existing unsent message intact and tells the user to retry; no queued message or secret is overwritten.
- Exact-head CI, independent review, production and Android still unverified for this follow-up commit.
