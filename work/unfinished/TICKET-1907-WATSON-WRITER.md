---
issue: 1907
project: "Bubbles Watson engineering connection"
state: source_tested
dot: "🟡"
progress_percent: 40
progress_basis: "Estimated scoped milestones: verified configuration and locally tested repair complete; exact-head CI, approved release and live owner acceptance remain"
sessions_spent: 1
sessions_remaining_estimate: unknown
agent: ChatGPT
lease_id: null
lease_expires_at: null
task_session_id: null
fence: null
last_observed_at_utc: "2026-12-06T05:28:10Z"
repo: www-infinity4/QuantaPhi
branch: fix/1907-watson-writer-service-20261206
base_sha: dbf89c67c65b1c24af337dfe2548c0fac7dc90d7
head_sha: null
merged: false
deployed: false
live_verified: false
blocker: "Exact-head CI and production approval; the enabled tools workflow may deploy on merge"
next_action: "Inspect exact-head target CI and approve the ordered tools/Brain release described in docs/BUBBLES-WATSON-WRITER-RELEASE.md"
---

Continue [#1907](https://github.com/www-infinity4/QuantaPhi/issues/1907).
Owner supplied the diagnosis that sign-in works while tools stop at iteration 2.
Independent Cloudflare metadata reads verified that the tools Worker retains the
Watson token, while the active Brain lacks the token and writer selection.
No coordinator lease was claimed; all lease/fence fields remain null.

The repair uses one private service capability on the existing tools Worker.
No token is copied, created, reset or exposed. Existing owner/session, repository,
lease, provider-backoff, receipt, database and wallet boundaries remain enforced.
The current shared cooldown can still block migration until expiry; do not clear it.

Local regression-first evidence: four service-routing cases failed on old code.
Final targeted pass: 195/195, covering a four-model/three-tool fixture beyond
iteration 2, private HTTP denial, provider throttle/quota handling, original-owner
authorization, expired/replaced leases, retained cooldown, native SQLite
durability, direct GitHub no-replay and exact binding comparisons. These use
synthetic providers; no live inference or engineering completion is claimed.

Independent local Pink review approved source advancement with no blocking source
defect. Its 24 focused tests passed; final lease/cooldown coverage was subsequently
added. Release caveats are recorded in the
[ordered release plan](../../docs/BUBBLES-WATSON-WRITER-RELEASE.md).
The historical Moltnook tools helper must not be reused with its old source pin
and hard-coded `worker.mjs` path. The enabled QuantaPhi release uses the real config.

Source commit, exact CI, PR and review references belong in the same issue as
observed. Merge, ordered deployment, actual owner receipts beyond iteration 2,
signed conversational acceptance and physical Android acceptance remain unverified.
