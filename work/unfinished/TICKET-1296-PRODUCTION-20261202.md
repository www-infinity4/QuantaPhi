---
issue: 1296
project: "C13B0 owner GITs and customer Bubble Bits production settlement"
state: source_tested
dot: "🔵"
progress_percent: unknown
progress_basis: "Settlement source merged; current release reconciliation locally tested. Production promotion, historical reconciliation and real account acceptance remain incomplete"
sessions_spent: 3
sessions_remaining_estimate: unknown
agent: ChatGPT
lease_id: null
lease_expires_at: null
task_session_id: null
fence: null
repo: www-infinity4/QuantaPhi
branch: fix/1296-d1-read-token-20261203
head_sha: null
merged: false
deployed: false
live_verified: false
blocker: "Fresh wallet D1 read hit daily quota error 7500; prior GitHub preflight credential lacked D1 Read. Exact-head release CI, exclusive operator confirmation and real account acceptance remain required"
next_action: "Run the reviewed Termux token repair using the owner's existing primary-account API token; verify real preflight before exclusive activation"
---

Owner request: production Termux code that routes Bubbles-produced GITs to the existing www-infinity4 owner wallet and Bubble Bits to the actual authenticated participating customer.

Implemented source:

- GIT settlement requires a recorded server commit receipt, complete GitHub patch evidence and successful exact-commit checks. Counts eligible nonempty added source lines; commit and source-blob deduplication are transactional. Historical snapshot totals are not imported or silently reminted.
- Private commit verification uses the Brain's existing authenticated GitHub credential through a service-only evidence adapter. No GitHub credential is copied into the wallet or client.
- Customer public-tool execution issues signed, hashes-only entitlements. Redemption requires the actual wallet device/account, verifies the signature and atomically deduplicates account/request/tool across enrolled devices.
- Android/browser voucher storage uses independent receipt keys and retries with backoff, preserving unrelated accounts and concurrent tabs. Wallet tokens are removed before model/tool inputs.
- Owner builder contexts reference actual saved user messages, customer identity and original expiry. History disabled remains disabled. Context-expanded continuation requests retain the saved-turn reference.
- Reuses the atomic receipt/outbox repair from PR #2184 without overwriting another branch. No auto-merge, production flags, balance writes, account migrations or live deployments were performed in this session.
- Termux installer uses git, gh, Node 24+ and Python stdlib. Candidate upload preserves existing secrets, database targets and Durable Object namespaces. Exact-source/main/CI, published browser bytes and production drift are checked before promotion; the unresolved cross-writer release hold is explicit.

Local evidence: 131 focused Node tests passed, then the new private-verifier regression passed; five Python deployment tests passed. Node and Bash syntax checks passed. Exact-head GitHub CI, independent final release approval, actual deployment and real two-account wallet readback remain separate requirements.

Independent source review found and drove corrections for D1 query limits, saved-turn provenance, History retention, private-repository verification, duplicate credits across devices, outbox starvation/concurrent tab loss, timeout budgets and source gating. Production completion is not claimed.

PR opened: https://github.com/www-infinity4/QuantaPhi/pull/2201 . First source head: `42db94a2f8ba802a796fa0873c8a1b7c87775600`.

Exact-head CI identified an optional-browser-API compatibility regression in the new voucher retry registration. Guarded absent document/listener/timer APIs; the actual 93-test recovery/routing suite then passed. Corrected an Android source-shape assertion independently reproduced as stale at the base commit; it now checks the existing authenticated builder and team-ticket route. Added a sixth Python test verifying deliberate flag replacement while preserving database targets. Existing live jobs returned HTML HTTP 429 from the deployed Bubbles gateway; no source test or synthetic wallet receipt is substituted for that failed live acceptance. Promotion remains held; no live flags or balances changed.

## Session 2 · December 3, 2026 Central · current release reconciliation

Continues issue #1296 and merged release #2212 under the owner's request to finish GITs and Bubble Bits. No new issue or coordinator lease is claimed. Overall progress and remaining sessions remain unknown; the current gate is Step 6, release preflight.

- Intake main: `79d6865d1f04bd3d7d19578f4c2ea265077429bc`, merged #2222, PR head `f2c248f375e60717ff30ad38844339697e985877`.
- Wallet candidate `9888741d-2c80-47e8-9a75-b800abf2f90e` and #2201 source remain unchanged; current wallet modules exactly match reviewed source.
- Brain zero-traffic candidate `af93e0fd-2c06-43a8-97c7-e9d3150c75dd` comes from successful [47253910966](https://github.com/www-infinity4/QuantaPhi/actions/runs/47253910966). Actual checkout, downloaded staging receipt and artifact digest were verified.
- Gateway version `1c6b1b27-5426-4613-8117-82b86560ec65`, deployment `f0fd3319-d165-45bb-aee9-98b1acdfa724`, comes from successful [47253910935](https://github.com/www-infinity4/QuantaPhi/actions/runs/47253910935). Actual checkout and final-version logs match the reviewed source.
- Cloudflare metadata comparison found no existing binding, runtime or handler changes; Brain adds only the approved Bits flag. Original Wallet and Brain traffic remain active.

Release repair pins the compatible current Brain and gateway, preserving the original wallet candidate and historical #2201/#2210 source reviews. Exact #2222 PR head/merge, main push workflow receipts, module comparisons, public asset bytes, owner identity, binding/runtime comparisons, drift readbacks and EXCLUSIVE operator gate remain required. The owner query requires the exact original account row. D1 HTTP 403 names the missing Read permission and still blocks promotion.

New read-only wallet storage preflight checks all five existing settlement tables and eight immutability triggers with bounded table probes. Quota, missing schema or unreadable storage blocks activation without DDL or balance writes. Release-source merges trigger only PREFLIGHT. ACTIVATE additionally requires a manually dispatched main workflow; a push cannot activate even with an accidental exclusive environment value.

Local evidence: new regressions failed before each repair. Final Python suite 43/43 passed; unchanged Node settlement/account/outbox suites 28/28 passed. Independent review and exact PR-head CI are separate receipts.

Fresh live limit: wallet D1 query returned HTTP 400, code 7500, daily free-tier row-read quota exceeded. No fresh balance values returned. Earlier [47061535327](https://github.com/www-infinity4/QuantaPhi/actions/runs/47061535327) separately failed identity verification with HTTP 403 using GitHub's release credential. Interactive GitHub is signed out and the Cloudflare OAuth connection cannot manage API tokens. No credentials were exported or changed. The live homepage shows GITs and Bubble Bits fields, but the observed browser session is Guest and cannot establish authenticated balances.

Next: inspect exact-head CI and merge this release-only repair if GitHub permits; inspect automatic read-only preflight. Resolve actual D1 permission/quota failures, obtain the existing EXCLUSIVE operator confirmation, and run the authorized activation. Verify genuine owner/customer crediting and chat/wallet readback, then audit historical receipts individually. No imported subtotal, synthetic credit, production deployment or completed wallet acceptance is claimed.

## Session 3 · December 3, 2026 Central · owner-requested Termux token repair

The owner has an existing primary-account Cloudflare API token and explicitly requests Termux setup in place of the unsuccessful browser sign-in. Add a separate `CLOUDFLARE_D1_READ_TOKEN` secret for existing D1 SELECT verification. The original Worker deployment credential remains unchanged; a rejected database read is never retried with another credential. The optional reader cannot issue writes, cross-account queries or multi-statement SQL through this adapter. All owner, schema, source, byte, CI, deployment drift and exclusive-release checks remain in place.

Record manual dispatches with a non-secret request ID in their run title so the Termux script can match the actual activation receipt. That ID carries no authorization. Automatic pushes still run only PREFLIGHT.

Credential regressions failed before implementation. Local Python 60/60 and Node 28/28 tests pass; exact-head CI and independent review remain separate receipts. Error 7500 is generic: only its exact known daily row-read-limit message is labeled quota. A quota response leaves actual read access unverified. No supplied token, browser login, GitHub secret update, traffic activation or balance mutation has occurred in ChatGPT. The token is entered privately on the owner's device and only the script's eventual runtime can establish those receipts.

Concurrent owner update preserved: #2223 merged at `66010653752140ce3aaa6ef769092581756b5310` while this repair was being prepared. Its gateway version `ddec6d3a-22b4-4c97-916b-f8ba0fba22f7`, deployment `e38e7dc6-7620-472b-bd95-6f682945a698`, successful run `47264070510`, exact PR head `95e325503a041862c07b5215949585e5f344ab86` (18 returned checks all passing), actual checkout and final-version logs were verified. Gateway binding/runtime/handler metadata remain identical to the original settlement candidate. Pin the current compatible gateway and retain the unchanged Wallet/Brain candidates; do not roll back the newer Bubbles/APK compatibility work.
