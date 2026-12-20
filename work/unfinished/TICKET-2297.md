---
issue: 2297
project: Bubbles Omni
state: review_pending
dot: "🟡"
progress_percent: 55
progress_basis: "CLI and local restore passed. Android and independent destinations pending."
sessions_spent: 1
sessions_remaining_estimate: "2"
agent: Codex
lease_id: null
fence: null
lease_expires_at: null
task_session_id: null
pr: 2298
merged: false
deployed: false
live_verified: false
next_action: "Verify clean restore with the Android reader on independent storage."
---
https://github.com/www-infinity4/QuantaPhi/issues/2297

# #2297 Bubbles checkpoint replication

🟡 55% estimated. Session 1, approximately 2 remaining.
Local Python unittest and clean directory restore passed with synthetic input, missing and corrupted parts, wrong key and offline retry. See tools/omni_backup/README.md.
Pending Android runtime and independent storage access. Next verify real reader output after a clean restore and test scheduled retries. No release. Rollback by leaving original checkpoints in place and stopping flush.
