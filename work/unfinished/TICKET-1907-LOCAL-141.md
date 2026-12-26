---
issue: 1907
related_issue: 2110
project: "Bubbles Independent AI · Script 141 local recall"
repo: www-infinity4/QuantaPhi
branch: feat/1907-bubbles-local-141
source_baseline: 353eb7c6172a7e6bac6eb54addd4bf9f2a98c5ce
state: source_tested
dot: "🔵"
progress_percent: 60
progress_basis: "Estimate for this slice only. Local snapshot and restore, context tests and source adapters passed. Hosted acceptance and device acceptance remain."
sessions_spent: 1
sessions_remaining_estimate: "1–2"
agent: Codex
lease_id: null
lease_expires_at: null
task_session_id: null
fence: null
last_observed_at_utc: "2026-12-26T22:59:50Z"
merged: false
deployed: false
live_verified: false
blocker: "No mounted Termux home. Device module compatibility and real snapshot remain unverified."
next_action: "Run Script 141 on the lab host and inspect its backup and exam receipt locally."
---

Continues [Brain #1907](https://github.com/www-infinity4/QuantaPhi/issues/1907) and
[local inference #2110](https://github.com/www-infinity4/QuantaPhi/issues/2110)
for the December 26 owner request. Reuses Omni Index Lab from #2378. No production
lease or deployment is claimed. The branch PR and issue handoff carry the source
SHA and hosted check results separately from this pre-commit record.

Local tests passed on Python 3.13 (34) and Node 24 (18) including the existing
Omni checkpoint sequence, SQLite WAL restore, synthetic conversation isolation,
evidence gaps and blocked writes. Independent review reproduced a cross-sentence
count bug. The fix now rejects that answer and has regression coverage.
See [run and recovery instructions](../../src/bubbles141/README.md).
The opt-in adapter leaves the existing mouth, learning loop and live services
untouched. Keep phone receipts and all memory contents private.
