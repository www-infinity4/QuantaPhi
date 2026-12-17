---
issue: 1915
project: "Infinity Radio continuity and homepage carousel cleanup"
source_requests: ["https://github.com/www-infinity4/QuantaPhi/issues/1915"]
state: source_tested
dot: "🟡"
progress_percent: 65
progress_basis: "18 local radio tests passed. Device and live playback pending."
sessions_spent: 1
sessions_remaining_estimate: 2
agent: "Codex"
lease_id: null
fence: null
lease_expires_at: null
task_session_id: null
last_observed_at_utc: "2026-12-17T11:08:00Z"
repo: www-infinity4/QuantaPhi
branch: fix/radio-1915
head_sha: 90696ea3e9c45140f2c3138aa1a0957865101f56
pr: null
merged: false
deployed: false
live_verified: false
blocker: "Live catalog and Android playback unverified"
next_action: "Verify shuffle and pause recovery in the phone player"
---

# Infinity Radio continuity
[Issue #1915](https://github.com/www-infinity4/QuantaPhi/issues/1915)

Base 90696ea. Optional shuffle avoids repeats through a complete catalog cycle.
Timeout covers silent connection failures. The pinned snapshot can start a fresh
session when the primary feed fails. Synthetic tests passed for 274 tracks.
The separate entrance video and background Android playback are outside this change.
