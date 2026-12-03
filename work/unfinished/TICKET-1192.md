---
issue: 1192
project: "Bubbles and Robot Brain — real execution recovery"
state: blocked
dot: "🟠"
progress_percent: unknown
progress_basis: "Merged credential-bridge recovery verified; context/skill checks exercised; live signed runner remains blocked by upstream HTTP 429"
sessions_spent: 2
sessions_remaining_estimate: unknown
agent: ChatGPT
lease_id: null
lease_expires_at: null
task_session_id: null
fence: null
repo: www-infinity4/QuantaPhi
branch: fix/bubbles-skill-catalog-recovery-20261126
head_sha: null
merged: false
deployed: false
live_verified: false
next_action: "Verify signed Brain admission after upstream quota recovery or a verified replacement host, then continue existing guarded source release and live acceptance"
blocker: "Post-merge Moltnook run 45855118316 reports brain_runner_rate_limited_http_429; QuantaPhi returns Cloudflare 1027. Replacement Google/local inference host remains unverified."
---

# Canonical issue

https://github.com/www-infinity4/QuantaPhi/issues/1192

## November 22 CT · Brain transport continuation under #1907

- Owner request: "Brain fix please I think you still have more ti wire up". Reused open PR [#2069](https://github.com/www-infinity4/QuantaPhi/pull/2069); no duplicate issue or replacement runner. GitHub's direct PR read confirms the branch merges cleanly. No coordinator lease was claimed; lease/fence fields stay null.
- Live Cloudflare GET still reports deployment `72a4d7d7-148e-49fd-b8c6-a6b3141f004a`, candidate `6936c7ed-9f78-48b6-b19f-1a430a1f365a` at 100%. Original Green delivery [run 44976395638](https://github.com/www-infinity4/Moltnook/actions/runs/44976395638) wrote a branch then failed its Brain callback with `Invalid redirect value`.
- Extended the existing two-call-site repair to eight identical unsupported redirect settings in recovery, work-receipt readback, token-manager metadata, OAuth bootstrap and scope-sync helpers. All use `manual` and retain existing non-2xx rejection, owner gates, timeout, fixed destinations, approval state and sanitized receipts. Tests use only synthetic providers; no real token, OAuth client, consent or wallet operation was invoked.
- Regression-first local RED: 42 tests, 15 passed, 27 failed before source changes. Focused GREEN: 49/49 passed after the eight mode replacements. Both recovery redirects and each commit/CI/jobs redirect remain unverified and are never followed. The required BrainClock suite imports the affected recovery/readback/OAuth tests; scope-sync tests already run in required CI.
- One additional documented session; overall percentage, total sessions and remaining estimate remain unknown. Current state is source tested / review pending (YELLOW), not deployed or Android accepted. Exact final commit/CI/review/release receipts are appended to canonical #1907 as observed.
- Preserve the unrelated unsafe job's refusal; do not retry it as an acceptance test. Next: final independent source review and exact-head CI, permitted merge, zero-traffic stage, isolated canary, guarded production readback and one safe signed job result.

# Owner acceptance

- Bubbles handles natural chat, voice, saved context, and per-step Bubble Bits; Brain owns signed authorization, queue admission, GitHub/Cloudflare execution and durable receipts.
- A plain short "Continue" or "Continue engineering" in the existing authenticated Bubbles conversation uses the same saved-job continuation path as `*`. It does not invent or duplicate a ticket.
- A verified owner selection may prioritize an older eligible job. The Brain still checks its actual dependency, owner/security block, token expiry, lease and exact source review policies.
- A real signed job produces a claim, source edit, test results, review, task branch/PR and evidence returned to the original chat. PR and CI are not deployment proof.
- Distinguish source-only UI/PWA release from Android APK updates, pending wallet/Gits settlement, and later authenticated provider stream support.

# 2026-11-04 engineering continuation

- Read-only Cloudflare D1 inventory confirms the source-admission age gate is materially relevant to the old backlog. No private work text was committed or exported. No Cloudflare ticket mutation or owner-grant extension was performed.
- In Bubbles PR [#1664](https://github.com/www-infinity4/QuantaPhi/pull/1664), updated `bubbles-star-continuation.mjs`, `bubbles-ai.js`, natural-intent tests and all four first-party revision pins. Only concise continuation commands are admitted to the owner-scoped path; arbitrary sentences and web content remain normal chat.
- Related Brain source PR [#1669](https://github.com/www-infinity4/QuantaPhi/pull/1669) provides safe typed admission summaries; Moltnook [#236](https://github.com/www-infinity4/Moltnook/pull/236) renders the idle result; Moltnook [#237](https://github.com/www-infinity4/Moltnook/pull/237) hardens GitHub API GET retry/ETag behavior.
- Bubbles PR exact-head CI after the natural continuation and cache-pin change is pending. Last proven predecessor checks were green, not a release. No signed owner lease, code-task deployment or phone smoke test was claimed in this session.
- Single next executable action: inspect PR #1664 latest CI, correct any regressions, then advance through independent review, protected merge and guarded production readback before asking for phone testing.

## 2026-11-05 UTC · live execution audit and ordinary-request routing

- Read live Cloudflare Worker settings and ledger schemas without changing records. Production Brain source pin is main 59a706847bf9d46c0a1590aed9831b515b969c6e; the GIT/Bubble Bit credit source changes are not deployed and their new award tables are absent from the live wallet. A visitor count cannot establish a code execution or a GIT award.
- Actual signed Moltnook repository-engine run 41952154071 returned BRAIN_RUNNER_IDLE: eligible_but_not_claimed, dependency_pending=2 and dependencyStates.blocked=2. The workflow's green conclusion is not a claimed coding job. Private request text and wallet/account identifiers are not copied here.
- Found and fixed a frontend gate that asked the existing semantic intent model only for a narrow prefix + product name + verb combination. Owner-authenticated ordinary repair sentences now reach the same bounded classifier; questions, refusals, past reports, embedded visitors and missing owner sessions keep their existing boundaries.
- Project names Robot Brain/Moltnook no longer alone force the legacy multi-agent queue. Explicit requests to use that engine or bot team retain that route. Ordinary single-project repairs use the existing direct GitHub path; repository discovery, authorization, review and real result receipts remain required.
- Reused #1192/#1296 and existing PR #1673; no coordinator lease claimed, lease_id/fence/task_session_id null. One additional documented source session; overall completion and remaining sessions unknown. Local first-pass routing/semantic/auth/receipt suites: 122/122 pass after two regression-first failures. State source_tested/review_pending, YELLOW; no production deployment, GIT credit or completed customer job asserted.
- Next: exact-head CI and review, then guarded website rollout and one actual owner job receipt in the same chat. Existing blocked prerequisite decisions remain blocked; this patch does not manufacture grants or mark them complete.


### Same-session independent source review and CI correction

A fresh reviewer approved source merge with BUBBLE_BITS_ENABLED absent/OFF after 92 focused tests. Credit activation remains held on the two reproducible recovery/provenance findings recorded in docs/BUBBLES-ITERATION-CREDIT.md. The ordinary-routing CI failures were stale literal-branch assertions plus a voice harness that counted the new non-executing intent proposal as a mutation; updated those fixtures while preserving owner/embedded/explicit-team assertions. No credit enablement or existing job permission was changed. Exact-head checks are rerun before any source promotion.

## 2026-11-05 · continuation and chat receipt recovery

- State `source_tested`, 🟡. Branch `fix/bubbles-brain-continuation-receipts-1192` from main `d5a1510d0dd338f97638f838f8c45e9adb608609`. One additional session; overall progress and remaining sessions unknown. No live lease was claimed for this patch, so lease ID, fence and expiry are null.
- [Robot review #1697](https://github.com/www-infinity4/QuantaPhi/pull/1697) is merged evidence of a Brain-authored source job. The blocked work on this issue still needs same-chat signed execution acceptance.
- Dispatch and claim now require the same integrated prerequisite state. A selected job can dispatch an eligible prerequisite within its existing ticket and repository; committed-only, cross-repository and security-held prerequisites remain gated.
- Repository discovery now polls the existing authenticated GitHub receipt reader. Delayed source results and delegated work preserve the originating conversation if the owner changes chats during submission.
- Local focused tests: 141 passed. Next action: run exact-head CI and obtain independent review of the task branch. Then verify a binding-preserving Brain release and one signed owner job from chat to execution receipt.

## 2026-11-05 · interrupted session resumed

- Pink verification specialist `pink_review` reviewed #1699 at `0dc8eb8797f99683f9ea3bbe399d510aaba956ba`. Reproduced lost selection after a prerequisite claim and a thread switch during the first context lookup. Existing authorization and held prerequisites still gate claims.
- The root selection now survives prerequisite claims, waits for integrated source, and survives a conflicting D1 update. The alarm explicitly loads the same owner-partitioned ticket outside the scan window. The regression claims two prerequisite stages, then the original aged job ahead of unrelated work.
- An independent follow-up reproduced a second scan limit with more than 500 stages. The selected ticket's own rows now stay within the bounded admission scan, while the same-repository dependency cap and authorization checks still apply.
- The chat waits for the pending turn before switching, resetting or reloading. Delayed ticket references and markers are scoped to their own conversation. Global spoken work notices still follow preferences, and only matched notices can enter a transcript.
- [Signed Bubbles chat run 42067603007](https://github.com/www-infinity4/Moltnook/actions/runs/42067603007) confirms current five-day approval and real GitHub reads. It passed 5 of 10 probes. Some findings stopped after source readback, so this does not prove the completed same-chat engineering flow.
- State `source_tested`, 🟡. One additional documented session. Overall completion and remaining sessions unknown. No coordinator lease or fence was claimed. Live Brain acceptance and wallet settlement remain outstanding. Next action is to verify the updated #1699 head in CI and independent review before guarded release.

## November 5, 2026 CT · reconcile the existing Brain PR

- Brought `main` at `3c5990f940ca067c9e622f43c97ea57ac032028b` into [#1699](https://github.com/www-infinity4/QuantaPhi/pull/1699). Preserved the existing signed work entry point from #1714 and the verified owner indicator and carousel fixes from #1715. Aligned all four Bubbles launchers and their version checks on `20261105-brain-receipts3`.
- The eight conflicts were revision strings. Syntax and all 207 focused tests passed on the merged source, including same-conversation receipts, owner isolation, and prerequisite claim handling. The Brain worker and sign-in boundaries retain their existing source changes.
- Source tested, 🟡. Five documented source sessions in this file. The merge reconciliation is locally verified. Full issue completion and remaining sessions are unknown until the signed execution path is exercised. No coordinator lease was claimed for this branch update.
- Next action is to check GitHub CI and independent review on the reconciled #1699 head, then stage the Brain release and verify a signed claim and execution receipt in the original conversation.

## 2026-11-06 UTC · screenshot-reported GitHub reply gap and creation iteration repair

- Source: owner-provided Bubbles screenshots, same-conversation `test-pilot` create request and follow-up `Did GitHub respond?`. The screenshot displayed an action proposal and unverified delayed reply, not a real GitHub repository creation receipt. Public GitHub lookup for `www-infinity4/test-pilot` returned 404; this does not prove what a private owner session attempted.
- Reused canonical #1192 for authenticated execution and #1296 for receipt-driven Bubble Bits. No external coordinator lease was claimed; lease, task/session ID and fence remain null.
- Draft PR #1723, branch `fix/bubbles-github-receipt-followup-and-iterations-20261105`: owner-scoped opaque GitHub request reference, natural status question routed to durable `/work/github` receipt (without mutation replay), repository-creation iteration start/progress/receipt, and pending status preserved after chat reply.
- The branch merged in current Google sign-in work from main as a two-parent source merge without reverting it. Isolated follow-up Node tests passed locally 3/3; CI first found a missing test-harness stub in two existing Bubbles direct GitHub VM tests, corrected in `dc72b9e63cfb90396a1e46dafa91e2f066470981`. Exact-head CI after this correction remains to be checked.
- Status: source_tested / review_pending (🟡); overall progress remains unknown. No production Cloudflare release, physical Android readback, new repo creation, settled Bubble Bits or GIT issuance has been claimed. Existing `BUBBLE_BITS_ENABLED` safety hold stays OFF.
- Next single executable action: inspect PR #1723 exact-head Bubbles unified and Bits CI results; independently review, then guarded release with an authenticated owner same-conversation `create_repository` receipt and Android status/iteration acceptance.

## 2026-11-06 UTC · repository creation and chat receipt checkpoint

- Reused PR #1723, reconciled against #1730, and preserved the provider sign-in changes. The published chat had a receipt panel, but the standard send path did not start it. The ordinary chat and saved GitHub follow-up now open the same in-thread iteration trail.
- The direct GitHub path passes explicit private visibility, preserves the originating chat during a delayed reply, and verifies README.md at an exact GitHub commit and blob before linking the file. A follow-up reads the saved request, with no second write. The repository-create receipt is an execution observation and does not award a Bubble Bit.
- Focused local check: 133 tests passed. Current production was observed serving #1730 and Brain v97. This checkpoint is source tested. The new browser and Brain releases, independently read-back live repo creation, and phone acceptance are pending. No owner coordinator lease was available in this session.
- This slice has three acceptance steps: source tests passed, exact-head CI and guarded release pending, owner chat write/readback pending. Estimated slice progress 1/3. Overall progress and remaining sessions are unknown.
- Next action: verify the reconciled PR head in GitHub CI, then stage the exact Brain source through the existing release gate.

## November 6 CT · Bubbles chat to repository repair loop

- The [owner release](https://github.com/www-infinity4/Moltnook/actions/runs/42188409507) and Cloudflare deployment readback confirmed Brain v98 at 100%. The later [signed benchmark](https://github.com/www-infinity4/Moltnook/actions/runs/42255359447) passed six of ten checks. Some GitHub file reads finished while their explanations remained partial.
- Reconciled [PR #1737](https://github.com/www-infinity4/QuantaPhi/pull/1737) with current main. Normal source-changing chat requests now use the existing signed repository runner. GitHub reads, repository creation, and explicitly selected workflows retain their existing adapters. A saved ticket still needs a runner claim and actual result.
- The runner uses a temporary checkout at a pinned commit. It prepares exact block edits, runs focused tests, and passes bounded terminal diagnostics to the next attempt. The new progress entries use the owner ticket, run identity, and source revision to show real attempts in the chat that submitted the repair.
- Local verification covered a real test process exiting 1 and then 0 after a corrected patch. The harness supplied the candidate edits. Production acceptance still requires a signed owner chat request with an actual runner claim, test receipt, and pull request returned to that chat.
- State is source tested. This is one additional documented session. Overall percentage and remaining sessions are unknown. The next action is to check the updated PR heads in CI and review them for the existing guarded release.

## November 6 CT · Independent release review

- Independent review found a dispatch regression in QuantaPhi #1737. Preserve explicit `trigger` and `execute` requests while keeping ordinary workflow source repairs on the repository runner.
- Independent review of Moltnook #244 reproduced parent process credential visibility with synthetic values. Repository checks now use a disposable container copy, with no network for test or build execution. Only dependency acquisition uses network access, with npm lifecycle hooks disabled. Verify the hosted isolation probe before accepting the runner change.
- The runner verifies staged files against the reviewed patch. Screenshot archival excludes symlinks and verifies image signatures before upload.
- State is source tested and pending final head review, guarded release, and live authenticated acceptance. No coordinator lease was claimed. The next action is to inspect the actual Docker probe and exact-head PR checks.

## November 6 CT · Live Bubbles work updates

- Consulted Gemini on the event contract, reload recovery, retry receipts and test isolation. Its browser could review the architecture. The exact earlier Google AI Mode response was unavailable.
- The same owner chat now receives signed updates when repository lookup, planning, patching, review, checks and publication begin. Completed file reads show the pinned commit and bounded paths. A failed check remains visible with its exit code, and the next build uses the recorded diagnostics. Pull request progress requires successful checks on the same attempt.
- Ticket progress is bound to the owner and originating chat. Active visible chats request one ticket every 2.5 seconds, and a same-tab reload replays saved observations. General owner notices stay in Work details and voice. The initial release uses the existing authenticated request path and introduces no new model provider or secret.
- Focused source suites and the hosted Docker isolation probe passed. GitHub surfaced fixtures that relied on old classifier or source-review syntax. Those were corrected and require CI on the new heads.
- State is source tested, with exact-head review, guarded release and a signed live chat repair pending. One documented session. Overall completion and remaining sessions are unknown. No coordinator lease was claimed. Next action is to verify the revised PR checks and independent review.

## November 8 CT · Bubbles native-capability discovery (bounded source repair)

- Reused canonical issue #1192 and the historical semantic orchestration design PR #786 (draft/unmergeable); no duplicate issue, owner key or adapter was created. No coordinator lease was acquired. This slice is confined to the already registered public `bubbles-tools` gateway.
- Reproduced real RED regression in [Actions run 42535324070](https://github.com/www-infinity4/QuantaPhi/actions/runs/42535324070): ordinary “what tools can you use?” fell through to `oracle.chat` instead of identifying the registered capability map. Negative test required no model call and no Brain write.
- New [PR #1870](https://github.com/www-infinity4/QuantaPhi/pull/1870) adds `workers/bubbles-tools/capability-directory.mjs` (bounded read-only discovery) plus a direct result path and Bubbles model guidance, with original weather, news, GitHub, voice, Gemma vision, resonance, Quick Cards and owner work untouched.
- The first GREEN attempt reproduced a second model pass wrongly summarizing a completed directory receipt (502 when model unavailable); corrected the gateway so the directory result is returned directly. Exact-head `94476c196d329139e98c933ab2a854e3dd37438b` passed all 10 GitHub checks, including the Bubbles real-tool suite. This is a **source-verified route**, not a production readback.
- Separate owner-requested Claude-training-wheels repair remains under existing issue #1855 / PR #1868. Its optional assist is now guarded so ordinary Bubbles tools run first. Its exact-head CI and Android verification are separate.
- Status for this slice: **source_tested / review_pending (YELLOW)**; 2/4 milestones evidenced (source + CI), review/merge and deployment/live Bubbles behavior outstanding. No release, wallet balance, user grant or actual repository execution was verified.
- Next action: independent PR #1870 review with exact-head green CI, then eligible guarded merge and Bubbles Worker deployment/readback; test a live “show tools” question without an inference call. Preserve all original voice/device/tool routes and scope boundaries.

## 2026-11-09 UTC · Bubbles Eye Cloudflare visual self-healing source milestone

- Owner-provided Termux receipt established three intended eye files untracked on local `claude-steward`, not pushed to `main`. GitHub origin `main` showed none; this session did not touch or overwrite the owner's local work.
- Created distinct implementation branch `feature/bubbles-eye-cloudflare-browser-20261108` and [PR #1879](https://github.com/www-infinity4/QuantaPhi/pull/1879), marked ready for independent review after source CI. Reuses existing `bubbles-cloud-browser` Worker and Cloudflare `BROWSER` binding, not a second browser service.
- Signed public-page-only capture: GitHub OIDC pinned to `bubbles-eye.yml` on `main`; disposable browser for mobile 390×844 @2 and desktop 1280×800; fold/full PNGs, bounded document geometry, controls, AX tree, broken image, 2D canvas sample and browser error kinds. No owner session, arbitrary URL, secret, paid diagnosis API or repo mutation.
- `tools/eye/capture.mjs` validates four screenshot files before accepting and records `eye-out/capsule.json` and `diagnosis.json`. Workflow writes evidence only to `eye-data`, not `main`.
- Exact-head GitHub Actions [run 42547225874](https://github.com/www-infinity4/QuantaPhi/actions/runs/42547225874) at `b1771ef4e4f37f6ae78f757347130bfc1be2b555`: 7/7 Bubbles Eye regressions passed, 0 failed, Node syntax checks passed. An earlier red run corrected a mismatch in the test's expected severity; see run 42547158789. Other PR checks at this source head were green.
- Independent live Bubbles gateway diagnostic: [Test Ground AI run 42544470200](https://github.com/www-infinity4/QuantaPhi/actions/runs/42544470200) reported 7 passed, 8 unverified, 0 failed; response-only behavior is not repository execution. Moltnook [run 42544847722](https://github.com/www-infinity4/Moltnook/actions/runs/42544847722) was idle despite a green job; [run 42545651021](https://github.com/www-infinity4/Moltnook/actions/runs/42545651021) failed `merged_source_review_test_paths_missing`.
- Status: **source_tested / review_pending**, not merged, not deployed, not visually accepted; no `eye-data` live artifact yet, no surgical source patch applied. A model patch remains a hypothesis until source path/literal/test/review verification. No Cloudflare consent extension or wallet mutation.
- Next executable action: independent PR review followed by guarded Cloudflare Worker deployment with unchanged bindings, then merge and manual `bubbles-eye` dispatch, examine the real screenshots/capsule and false positives. After visual acceptance, continue the same #1192 Bubbles execution defect with a verified owner job and actual GitHub test/PR/receipt.

### C13B0 018B — Brain claim containment

Base: e585323eb565106d49fd56874343ced52934e020

Observed Moltnook run 45777478407:
claim / remote / HTTP 503.

Isolate malformed ticket graphs without modifying
their records, relaxing dependencies or releasing
existing signed leases.

Local regression tests passed.
Production cause and deployment remain unverified.

Evidence: QuantaPhi PR #2145. Production verification remains pending.

## November 26 CT · context, skills and credential-bridge recovery

- Continued canonical #1907/#1192 and existing Moltnook PR #284; no new execution ticket or signed lease was invented. Exact-head CI 45736377427 succeeded. Independent Pink source review found no introduced blocker; the five bridge regressions failed against main before the patch and passed afterward.
- Moltnook #284 merged with expected-head protection as `ca27f870eccc59f15f3eabe884f2d06fabc522af`, preserving current main. The bridge now reports HTTP 429 explicitly, sanitizes invalid JSON errors and rejects non-Boolean success. Current-main integration checks passed 36/36; context, source windows, native handoff, skill routing and isolation checks passed 51/51.
- Actual post-merge signed workflow [45855118316](https://github.com/www-infinity4/Moltnook/actions/runs/45855118316), job `140031341280`, passed its 48 bridge/runner/promotion tests and then failed with `brain_runner_rate_limited_http_429`. This is a verified failure classification, not successful Brain execution or model inference. Public QuantaPhi independently returned HTTP 429 with Cloudflare error 1027.
- The QuantaPhi context/skills sweep exposed a stale Organic Computation catalog test: it still asserted that no executor source existed after merged #889 implemented the read-only adapter. Correct only that test to require the current source-implemented/pending-deployment status and live-verification wording, continuing #891. Do not change the capability to deployed or connected.
- Overall progress and historical session total remain unknown; `sessions_spent: 2` retains the prior recorded session plus this documented session. No production Worker promotion, credential reset, paid plan, DNS change, owner grant renewal or physical Android acceptance occurred. The next live recovery dependency is upstream quota recovery or an actually verified replacement runtime under #2110.

## 2026-12-03 UTC · reconcile PR #1699 with current main

- Reused #1192 and [PR #1699](https://github.com/www-infinity4/QuantaPhi/pull/1699), starting at `6374a073124b604f6d0f34827437c1c6192af7ff` and integrating main `cb130a474eb5a0d32096d89df1d4a5cac7d5ed66`. No coordinator lease was claimed; lease ID, fence and expiry remain null.
- Preserved main's transactional runner fences, owner-scoped paged queue and thread-bound progress updates alongside the selected prerequisite and originating-chat receipt behavior. The four website entrypoints request `20261203-brain-receipts1`; this is source, not a deployment.
- Local Node 22 checks: requested and conflict-related suites 290/290; Bubbles dispatch/evidence workflow 22/22; Brain owner workflow main suite 203/203; Bubbles chat/repository workflow checks 195/195; owner authorization/autopilot checks 193/193. Earlier failing fixtures were updated for the current queue and progress APIs; no production job or signed live acceptance was performed.
- Review of merge `219b37e877dc6eadfde59adb9f53a996ec8d7715` found that a ticket creation response can be projected after owner authorization changes. A proposed per-request guard was not retained: a batch could continue with a replacement session, and a token-equality guard also discards legitimate wallet renewal responses. These account-boundary findings remain unresolved and block merge; do not treat local green tests as acceptance. A separate race allowing a replaced ticket's notification into the current conversation was fixed with a focused regression.
- At source head `ff604b703dbc92ab34856c11033630f213b8ef9b`, the follow-up chat tests passed 28/28. GitHub Actions reported `action_required` for the newly created runs, including [Bubbles Brain run 47067539744](https://github.com/www-infinity4/QuantaPhi/actions/runs/47067539744), which had no jobs or failed-job logs; exact-head CI is not verified. CodeQL timed out; its partial results reported 13 alerts in files unchanged from main, not a clean security result.
- State remains blocked (🟠) overall: the last recorded live runner failure is HTTP 429, and exact-head CI, independent review, guarded release and same-chat signed execution remain unverified. Overall percentage and historical session total/remaining estimate are unknown; this entry records one additional source session.
- Next action: design and test a batch-wide owner-session binding that permits verified wallet renewal, then obtain independent review and exact-head CI before any owner-authorized merge or separate guarded release.
