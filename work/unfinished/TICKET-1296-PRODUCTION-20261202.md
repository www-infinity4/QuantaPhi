---
issue: 1296
project: "C13B0 owner GITs and customer Bubble Bits production settlement"
state: source_tested
dot: "🔵"
progress_percent: unknown
progress_basis: "Wallet, Brain and customer gateway source implemented and locally tested; production promotion and real two-account acceptance remain incomplete"
sessions_spent: 1
sessions_remaining_estimate: unknown
agent: ChatGPT
lease_id: null
lease_expires_at: null
task_session_id: null
fence: null
repo: www-infinity4/QuantaPhi
branch: feat/c13b0-production-wallet-1296
head_sha: null
merged: false
deployed: false
live_verified: false
blocker: "Production promotion retains the exclusive-release hold from PR #2197; browser and server source must be approved/merged, and real customer/owner acceptance is pending"
next_action: "Review this exact source and coordinate an exclusive production release mechanism before promotion"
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
