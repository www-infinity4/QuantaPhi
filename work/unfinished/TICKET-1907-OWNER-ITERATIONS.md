---
issue: 1907
project: "Bubbles Brain owner iteration policy"
state: source_tested
dot: "🟡"
progress_percent: 40
progress_basis: "Estimated scoped milestone count: source change and local regression checks complete; target CI/review, release and live owner acceptance remain"
sessions_spent: 1
sessions_remaining_estimate: unknown
agent: ChatGPT
lease_id: null
lease_expires_at: null
task_session_id: null
fence: null
repo: www-infinity4/QuantaPhi
branch: fix/1907-owner-unlimited-iterations-20261206
base_sha: 4783a6b5b47ddeac995d2e6030558624d4d0eafa
head_sha: null
merged: false
deployed: false
live_verified: false
next_action: "Review the scoped owner-iteration diff and inspect exact-head target CI before the existing guarded Brain release path"
blocker: "Source review, target CI, deployment and real signed owner acceptance have not yet been verified for this change"
---

# Canonical issue

https://github.com/www-infinity4/QuantaPhi/issues/1907

## Owner request and scope

Owner instruction: "Owner brain wallet has unlimited use and iterations please".
Earlier instruction: avoid consuming capacity on irrelevant reads and Monitor-Phi.
Continue the existing Brain execution issue and preserve the current phone login,
matching Cloudflare bindings and signed approvals. No coordinator lease was
claimed by this source-editing session; the lease/fence fields remain null.

The owner-authenticated direct GitHub agent had a hard-coded 8,000-step ceiling.
Remove that ceiling and its model instruction. The scheduled owner runner's
`eligibleForRetry` policy already has no cumulative attempt-count cutoff.
This change does not create an infinite-duration request or add automatic resume:
each inference still passes the existing live repository lease and provider
cooldown checks. Existing durable operation receipts remain the recovery evidence.
Runtime, model-context and storage limits still apply; crossing them is a blocker,
not proof that a job completed. A fresh owner request does not replay an ambiguous
mutation or revive an expired lease.

Stop a stuck direct model before a fourth identical consecutive read operation,
returning `blocked / direct_engineer_no_progress` with the existing real receipts.
Compare only arguments used by the actual adapter, so ignored model fields do
not evade the guard. A different read or a real authorized mutation resets it.
The guard is independent of the owner's total iteration count. A staged commit
still receives its normal PR publication before this no-progress outcome.

## Preserved boundaries

- `/work/github` still requires the current verified owner session; a client
  wallet label or supplied unlimited flag grants nothing.
- Keep task modes, owner repository scope, pinned source, reviewed commits,
  exact-head CI, branch policy, signed grants and revocation.
- Keep provider 429/quota backoff, failure classification and original account
  selection. No paid quota, account rollover, billing or credential changes.
- No wallet balance edits, invented credits, transfers or payment enablement.
  A real tool receipt, a wallet credit, CI and a deployed build remain distinct.
- Existing per-call size/time constraints, bounded background batches and browser
  spend controls remain resource controls rather than an owner lifetime allowance.

## Local evidence

- Regression-first: the new mocked 8,001-operation owner case failed on old source
  with `8000 !== 8002` model calls (the final call requests finish).
- The repeated-read case first exposed an ignored-argument escape; bounded fixture
  failure reproduced it before the comparison was changed to actual adapter inputs.
- Updated direct GitHub/code-search suites: 36/36 local tests passed, including
  8,001 distinct synthetic operations, valid finish, no-progress stop, mutation
  reset, guest rejection, mode isolation and checkpoint-failure no-replay.
- Existing Brain/owner/provider regression pass: 162/162 local tests passed,
  including expired/replaced lease denial, durable provider cooldown, no fallback
  after 429, wallet identity isolation and submitted-operation no-replay.
- All model, GitHub and wallet providers in those tests were fixtures. No real
  inference, D1 SQL, Monitor-Phi, credential reset or production write was used.

Exact source commit, PR, CI, merge, stage and live receipts must be appended to
the same issue as observed. This checkpoint does not mark the wider #1907 repair
complete or prove that a genuine signed Bubbles conversation has succeeded.

### Monitor Phi pause and QuantaPhi search recovery, December 10

Cloudflare readback confirmed that Monitor Phi's workers.dev and preview URLs
were disabled. Its schedule list was empty. The production account's Worker
bindings had no inbound service binding to Monitor Phi. A public health request
returned 404. Homepage search, rendering and media collection still contained
direct Monitor Phi calls. This repair removes them and uses the current search
sources immediately when the overview provider responds with HTTP 429.

🟡 Source tested. Three of five checks passed in this session (Monitor Phi
endpoint disabled, inbound bindings checked, and local regression tests).
Remaining checks are live homepage source and a successful signed chat.
Estimated one to two remaining sessions if production approval is needed.

### December 11 CT · restore public text through the Watson reader

🟡 The homepage now serves zero Monitor Phi endpoints. The signed benchmark
on December 11 stopped at the five-day grant check. Public Bubbles returned
HTTP 429 on a synthetic question. The Watson Rogers preview answered the
same question correctly. After selecting the capped reader on Rogers, a live
uncached chat returned 47 for 29 + 18. Version d981820e preserves the active
code, bindings and runtime for subsequent guarded uploads.

A dedicated BubblesText service entrypoint uses the reader credential and
the gateway's existing 200-call daily budget. No owner credential or stored
conversation is passed to a public endpoint. Local routing tests passed.
Estimated 3/5 milestones for this repair after one session. Remaining steps
are the caller rollout and live Bubbles reply verification. One to two
sessions estimated. Signed owner acceptance remains separately blocked.

### December 12 CT · preserve verified commit reads

🟡 One session, estimated 2 of 4 steps for this specific fix. Reproduced a
verified GitHub read being discarded by a subsequent model 429. Returning
the existing receipt directly passed the regression and 36 related checks.
One session estimated for CI and production verification. General chat
capacity and signed owner acceptance remain separate open checks.

### 2026-12-12 · Opt-in public Free AI on QuantaPhi

🟡 #1907 · 50% (implementation and simulated checks), one session, estimated
one to two remaining for CI, release and live browser acceptance.
Branch feat/bubbles-free-text-1907-blockrun from 7d7c98554c9e7b8d577c0c4c70688ece91f0e3ef.
Source [catalog](https://github.com/www-infinity4/awesome-free-ai-apis/blob/main/providers/blockrun.md).
Free AI sends only a separate public question to BlockRun. No automatic
fallback for private chats. V8 simulated checks covered payload isolation,
rate limits, incomplete output and UI rendering. Local shell offline.
Next run node --test test/bubbles-free-text.test.mjs on CI and review the
Worker route before release. Live upstream response and phone pending.
