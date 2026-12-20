---
issue: 1773
project: QuantaPhi Cash Wallet funded USD account and merchant checkout
state: source_tested
dot: "🔵"
progress_percent: 15
progress_basis: "Dollar contract, preview, isolated D1 draft, source CI passed. No provider/merchant wiring or live deposits."
sessions_spent: 2
sessions_remaining_estimate: unknown
agent: "Copilot · owner-authorized PR ledger repair"
lease_id: null
fence: null
lease_expires_at: null
task_session_id: null
last_observed_at_utc: "2026-12-03T08:24:41Z"
repo: www-infinity4/QuantaPhi
branch: feat/cash-wallet-foundation-20261106
pr: 1772
tests:
  - "Exact-head Cash Wallet source safety (no real funds) CI SUCCESS on commit 577d4f2fc4a68de87365e97451d2d86463d19a41"
merged: false
deployed: false
live_verified: false
blocker: "Licensed stored-value/funding provider, account identity/verified settlement, merchant checkout integration, receipt reconciliation and independently observed sandbox test are missing."
next_action: "Obtain partner/compliance approval and decide single-merchant closed-loop versus multi-merchant regulated wallet before writing or enabling money movement."
---

# TICKET-1773 · Cash Wallet

- **Canonical issue:** https://github.com/www-infinity4/QuantaPhi/issues/1773
- **Source PR:** https://github.com/www-infinity4/QuantaPhi/pull/1772
- **Customer objective:** Load USD once, pay using available settled balance at participating in-app checkouts without re-entering a card every purchase.
- **Current state:** Source-only prototype and policy gates. Provider-backed custody, real top-ups and spend endpoints are not live. Cash amount must never be falsely inferred from Quants, Star Coins or coupons.
- **Built:** cash-wallet-core.mjs, cash-wallet-preview.html, cash-wallet-card.mjs, cash-wallet-card.css, workers/unified-wallet/cash-wallet-schema.sql, test/cash-wallet-core.test.mjs, test/cash-wallet-preview.test.mjs, docs/CASH-WALLET-RELEASE-GATES.md, and CI workflow.
- **Tests:** PR exact-head Cash Wallet workflow SUCCESS before this unfinished ledger file. Recheck new exact-head after any subsequent commit.
- **Hard gates:** Partner & legal program approval → backend authentication and settlement webhooks → atomic wallet + provider reconciliation → merchant enrollment → refunds/disputes → mobile/provider sandbox receipts → signed production readback. No customer-facing live funds claim until all pass.
- **No financial mutations:** Code not merged/deployed; no real money, new balances, personal payment data, or existing reward/coupon records touched.

## Session 2 · 2026-12-03 · PR ledger repair

- **Request:** https://github.com/www-infinity4/QuantaPhi/pull/1772#issuecomment-7371889753
- **Observed source head:** `fdd52f24b0003995a0817ad24f70a7af95301b91` on `feat/cash-wallet-foundation-20261106`; reviewed the ten PR commits.
- **Failure receipt:** [Unfinished work ledger contracts run 42327640093](https://github.com/www-infinity4/QuantaPhi/actions/runs/42327640093), checking PR merge ref `158eef6b9a61d31f617a68cf1aee71915d15e8e1`, failed because `TICKET-1773.md must be routed from INDEX.md`. The same failure reproduced locally on the source head (4 passed, 1 failed).
- **Repair:** Added the missing canonical index route; retained issue #1773 and the existing regression contract. No wallet source, schema, CI permissions, account isolation, signed-receipt requirements or production/branch gates changed.
- **Acceptance estimate:** Still 15%, source foundation only; no provider, settlement, merchant checkout, sandbox or live acceptance milestone added. Blue indicates missing external partner/integration input, not completion. Two documented sessions spent; remaining sessions unknown.
- **Verification:** `node --test test/cash-wallet-core.test.mjs test/cash-wallet-preview.test.mjs test/unfinished-ledger.test.mjs` passed all 20 tests. `node --check cash-wallet-core.mjs`, `node --check cash-wallet-card.mjs` and `git diff --check` passed. These are local source receipts, not hosted CI or live acceptance; exact-head hosted CI and independent source review remain required.
- **Next action and blocker:** Obtain partner/compliance scope approval as recorded above; no deposits, credits, spend, deploy or merge authorized by this repair.


### Codex reconciliation · PR #1772 · 2026-12-20 UTC

🟡 source_tested · 50% of integration (one session spent, 1–2 estimated remaining). Merged main 2650e30f6 locally with b2c3f8b531 and ran 3 Node test file(s) successfully. No lease claimed. Next check updated PR CI. Review, merge and release unverified.
