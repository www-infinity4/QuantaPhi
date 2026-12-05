---
issue: 1907
related_issue: 2110
project: "Existing Termux start-all service management and local workload preparation"
repo: www-infinity4/QuantaPhi
source_baseline: 4783a6b5b47ddeac995d2e6030558624d4d0eafa
branch: fix/1907-termux-service-management-20261205
state: source_tested
dot: "🔵"
progress_percent: 40
progress_basis: "Estimated 2/5 scoped groups: actual launcher source recovered; source implementation/regressions. Review/CI, phone adoption, and actual phone/offline acceptance remain."
sessions_spent: 1
sessions_remaining_estimate: unknown
agent: "GPT Brain Green"
lease_id: null
lease_expires_at: null
task_session_id: null
fence: null
last_observed_at_utc: "2026-12-05"
merged: false
deployed: false
live_verified: false
blocker: "No phone shell access or install/adoption receipt; existing active legacy watchdog is preserved."
next_action: "Review the exact source branch and run the hosted vault checks before eligible source promotion."
---

Continue existing #1907/#2110; no duplicate issue or project. Owner's December 5
local-first recovery assignment authorizes this scoped source repair.
No production coordinator lease was obtained; source work does not claim one.

Recovered and read the actual saved 3,876-byte `C13B0-START-ALL.sh`, SHA-256
`05e762fcdfd269816a37b11edefbefa8d7c51fdb8c811991d40b9cc1c058e72e`.
Its exact non-secret source is retained as a test fixture. No phone filesystem
access was established. The owner-reported live recovery is starting evidence,
not a newly obtained install, health, tunnel or inference receipt.

Implemented extension of the same launcher/lock paths, original pinned runtime,
private mesh DB/token and existing token-file tunnel. Added strict local JSON
health, dependency gate, duplicate prevention, persistent 3-start/hour budget,
bounded watchdog/backoff, storage floor, known-log rotation, explicit apt-cache
cleanup, reusable allowlisted checkouts and separate remote-status controls.
Installer preserves a checksummed backup and refuses unknown owner edits;
rollback preserves helper files and running services. Existing active legacy
watchdog is not killed or falsely described as upgraded.

Local-only work supports source extraction, validated public normalization into
a separate SQLite cache with revision retention, aggregate read-only SQLite
analytics and job preparation without execution/lease authority. No public HTTP
route, authoritative store migration, wallet change or credential is introduced.
Watson and the owner-reported stories15M model remain unprobed and unchanged.
Gemini is disabled because the independently verified Neon model has no free
tier; no paid fallback or API call was added.

Regression-first RED: new Node wrapper failed on missing `start-all.py`.
GREEN: 21 Python checks pass through the Node test entry, including a real
fixture child HTTP health/duplicate test, persistent budget/clock rollback,
old state preservation, dependency refusal, symlink protection, backup/rollback,
dirty checkout reuse and offline cache/preparation/analytics. Fixture health
is not actual Brain, Watson inference or signed execution. The existing
local vault deployment selection passes 55/55, including the two Node checks
covering the Python suite and the cart's exact content hashes. Hosted CI and
independent source review are separate gates.

Remaining: exact-head hosted CI, reviewed permitted source merge, guarded
phone installation, actual existing `start-all` delegation and watchdog
adoption, Android background/reboot, offline graceful degradation, provider
and signed engineering receipts. Public Bubbles 10/10 acceptance remains
on its existing transport ticket workstream. See
`distributed-vault/LOCAL-FIRST-TERMUX.md` for commands, ownership boundaries,
recovery and rollback.
