---
issue: 2034
state: scoped
dot: "🔴"
progress_percent: 0
progress_basis: "0 of new implementation acceptance checks verified; documentation only"
sessions_spent: 0
sessions_remaining_estimate: unknown
agent: null
lease_id: null
fence: null
lease_expires_at: null
task_session_id: null
next_action: "Inspect existing browser and Playwright paths; pin source HEAD and reproduce a visual regression."
merged: false
deployed: false
live_verified: false
---

# TICKET-2034: Visual Bubbles Eye

- **GitHub issue:** https://github.com/www-infinity4/QuantaPhi/issues/2034
- **Parent:** #1908 · **Related:** #1231, #1907, #1145, #2029
- **Owner request source:** recent owner Bubbles project sessions, recovered in [SESSION-RECOVERY-2026-11-21.md](SESSION-RECOVERY-2026-11-21.md); full original transcript not embedded
- **Priority:** P1
- **Status:** scoped / unclaimed; RED means unfinished, not running
- **Progress:** 0% of listed engineering acceptance verified (estimated); issue/doc creation is not implementation
- **Sessions spent on build:** 0 documented
- **Sessions remaining:** unknown (bounded slices to be estimated after code inspection)
- **source_repo:** www-infinity4/QuantaPhi (cross-repo parts subject to actual source inspection)
- **source_commit_sha:** not yet pinned by executing Bubbles agent
- **Agent/lease identity:** none claimed here; no job lease granted by this file
- **last_observed_utc:** none for build stage (documentation created 2026-11-21)
- **Test/CI/PR/merge/deploy/Android receipts:** none asserted for this new scope

## Acceptance criteria
A source-linked deterministic screenshot/DOM/a11y probe; redaction and budgets; actionable false-positive-controlled classification; reviewed patch and regression proof; separate Android/browser acceptance.

## Next single executable action
Inspect existing screenshot/Playwright and deployed layout capture paths; pin exact source HEAD, select test page and introduce a failing visual regression case.

## Guardrails and handoff
Read `AGENTS.md`, `docs/BUBBLES-GPT-BUILDER-ROUTING.md`, `work/unfinished/README.md`, `work/unfinished/INDEX.md` and issue #2034. Search matching PRs, current source/head and runner leases before doing anything else. Only authorized adapter may claim and edit actual code. Use failing regression first, exact-head CI, independent verification appropriate to risk and separate signed merge/deploy/browser/physical Android receipts. Add dated issue comments after every actual session. Preserve active tasks and avoid duplicate PRs. This ticket does not claim that the feature is built or running.


### Codex reconciliation · PR #2040 · 2026-12-20 UTC

🟡 source_tested · 50% of integration (one session spent, 1–2 estimated remaining). Merged main 2650e30f6 locally with f843742bbf and ran 1 Node test file(s) successfully. No lease claimed. Next check updated PR CI. Review, merge and release unverified.
