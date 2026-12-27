---
issue: 1907
related_issue: 2110
project: "Bubbles Independent AI · Script 145 local recall"
repo: www-infinity4/QuantaPhi
branch: fix/1907-145-recall
source_baseline: 038976a71c06bb11d27608c66883a9bf8dbbd44f
state: source_tested
dot: "🔵"
progress_percent: 60
progress_basis: "Estimate for this slice only. Single-statement matching, source integration and local tests passed. Hosted acceptance and device acceptance remain."
sessions_spent: 3
sessions_remaining_estimate: "1–2"
agent: Codex
lease_id: null
lease_expires_at: null
task_session_id: null
fence: null
last_observed_at_utc: "2026-12-26T23:51:37Z"
merged: false
deployed: false
live_verified: false
blocker: "Script 145 requires hosted review and on-device verification."
next_action: "Check the versioned adapter on the lab host with related and unrelated subject names."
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

## Session 3 · Script 145 contextual recall

PR #2387 merged at the current baseline. Script 141 recovery and direct adapter
checks passed on the owner device. Subsequent local conversation exposed a
purpose follow-up gap and a false match across multiple unrelated statements.
The original release remains available. The versioned adapter and installer
keep the lab and prior installation intact.

Seven additional source tests cover purpose, entity boundaries, exploration,
pasted input, private data handling, missing facts and version coexistence.
Independent checks found bare topics, memory-only counts and additional
function verbs that were missed. These now have regression coverage.
Python 3.13 passed 49 tests and Node 24 passed 18 tests. Device testing for
this revision is distinct from prior recovery acceptance. No serving or
inference endpoint was changed.
