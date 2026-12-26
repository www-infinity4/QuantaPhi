---
issue: 1907
related_issue: 2110
project: "Bubbles Independent AI · Script 141 local recall"
repo: www-infinity4/QuantaPhi
branch: fix/1907-script-141-live
source_baseline: f9ab1ece3c6611325a8583587a558e13ec80597b
state: source_tested
dot: "🔵"
progress_percent: 60
progress_basis: "Estimate for this slice only. Local snapshot and restore, context tests and source adapters passed. Hosted acceptance and device acceptance remain."
sessions_spent: 2
sessions_remaining_estimate: "1–2"
agent: Codex
lease_id: null
lease_expires_at: null
task_session_id: null
fence: null
last_observed_at_utc: "2026-12-26T23:36:16Z"
merged: false
deployed: false
live_verified: false
blocker: "Phone exact copy stopped because the lab changed. Live mode awaits a device receipt."
next_action: "Run Script 141 live on the lab host and inspect its backup and exam receipt locally."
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

## Session 2 · Live capture

PR #2386 was merged at the baseline above. The phone confirmed the download
hash and stopped at the strict unchanged-tree check. That result identifies
a change somewhere in the lab. The specific file and writer remain unknown.
The new explicit live action preserves strict mode, uses per-database SQLite
backup and verifies the initial bytes of growing logs. There is no shared
transaction across files. Read-only source access is required.

The pre-fix continuous writer reproduced the stop. The corrected test captured,
verified and restored the temporary lab with committed transaction pairs intact.
Python 3.13 passed 42 tests and Node 24 passed 18 tests. Independent review
confirmed continuous commits and identified partial log records and a damaged
WAL header. A tail warning and page-size regression check now cover these
cases. The estimate covers three local milestones. Hosted review of this
revision and device acceptance are the two remaining milestones.
