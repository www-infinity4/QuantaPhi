# #1907 · Local Brain execution persistence

## Signed conversation provider-limit receipts · 2026-12-10 UTC

Continues [#1907](https://github.com/www-infinity4/QuantaPhi/issues/1907) from
`1917746061b7537a5cbb42a53bc470306b08e32b` on
`fix/1907-signed-provider-limit-receipts`. One source session. Production lease,
fence, expiry and task identity remain unclaimed. Overall #1907 progress and
remaining sessions are unknown. This slice is source-tested, two of four
milestones complete (reproduce and fix). Hosted review and an authorized live
receipt remain pending, with an estimated one to two follow-up sessions.

Signed public conversation results retain `gateway_http_429` and the blocked
state, and now add a fixed provider limit and bounded retry interval when the
Tools gateway returned the matching failed Workers AI receipt. Platform and
unrecognized 429 responses stay generic. Quota failures are not retried, and
provider body text is excluded from the durable result. The new regression
failed on main before the change. The bridge and owner inference suite passed
129/129 with the patch. The historical signed-status 429 was upstream of
conversation execution and remains a separate unverified admission issue.

Cloudflare readback confirmed Tools `3550b07c` at 100% with
`fetch_redirect_error`, and Brain `63c87dd9` at 100% without it. Brain's
redirect-only `09bdb589` and combined D1 and redirect `34e9c0f1` versions are
staged at zero traffic. Existing [PR #2253](https://github.com/www-infinity4/QuantaPhi/pull/2253)
head `5e7a3f77` had 13 successful hosted workflows. Its local merge with main
passed 33 focused tests. No production mutation or live owner chat was performed.

Next action for this patch is to verify the draft's hosted bridge checks.
The Brain compatibility release still needs its protected release and a real
owner conversation receipt.

## Local-first transport verification continuation — 2026-12-05 21:35 UTC

Continues #1907 / #2174 under the owner's local-first recovery assignment.
Source baseline `4783a6b5b47ddeac995d2e6030558624d4d0eafa`, isolated branch
`fix/1907-local-first-transport-20261205`. No production Brain lease was obtained;
lease/fence/task-session identity/expiry remain null. One additional documented
verification session; overall completion and remaining session count are unknown.

The original 0/10 result from run `47464301403` is historical attempt 1.
Attempt 2, job `145506228286` at 02:21 UTC, returned genuine answers through
the signed transport and reported **5/10** accepted conversations. Its failed
criteria were multi-repository inspection, combined weather/news, two-town
weather, follow-up town retention, sourced research and commit reading. A model
answer without complete tool evidence was correctly not counted as completed.

The coordinator independently read back the current production native-storage
release: browser version `0bdd0648`, deployment `0a43768f`, source annotation
`a57669360930b4c5d1c5180588b955bbabda588b`,
`SIGNED_ASSIST_STORAGE=consent-sqlite-v1`, with the existing TOOLS, BRAIN,
CONSENT and BRIDGE_DB identities retained. Tools production version
`67f45a5e-3237-42cd-9f93-083d5ae53fa2` contains the later #2241 repair.
Version/deployment prefixes here are prefixes supplied by the coordinator,
not fabricated full identifiers; retain its full release receipt separately.

One authorized rerun of **only** the existing failed conversation job exercised
this changed production, not the unchanged pre-repair deployment. Attempt 3,
job [`145836802009`](https://github.com/www-infinity4/Moltnook/actions/runs/47464301403/job/145836802009),
failed at 21:35:18 UTC with fixed diagnostic
`BUBBLES_CHAT_QA_FATAL signed_status_http_429_` during the initial signed status
request, before submitting any conversation. Thus **zero conversations were
attempted in this run**, and 10/10 live acceptance is unverified. The harness
created no artifact because admission failed before its result-file write.
The HTTP status alone does not establish the account-cap cause or a native
storage/inference failure. No repeated retries, grant renewal, credential reset,
paid fallback, remote storage mutation or wallet operation followed.

Current-source offline tests passed **67/67** on Node `v24.22.3` using
`node --test test/bubbles-server-assist.test.mjs test/bubbles-runner-bridge.test.mjs test/bubbles-chatgpt-bridge.test.mjs test/bubbles-transport-diagnostics.test.mjs test/bubbles-signed-assist-storage.test.mjs test/bubbles-consent-signed-storage.test.mjs`.
These include actual consent-class/SQLite persistence, replay and restart,
cross-run/grant denial, concurrent claims and ambiguous-write fencing; fixture
model replies are not genuine production acceptance. No runtime source patch
was invented where the current transport regression already passes.

State: 🔵 blocked at live admission; scoped source/storage repair exists and
production acceptance remains incomplete. Next executable action: use the
existing private Cloudflare invocation/request analytics to classify the
21:35:18 signed status HTTP 429 without exposing request authorization; after
verified recovery, run the single signed conversation job once and inspect all
ten actual assist/result receipts. Owner-only Watson execution, a real existing
ticket model/edit/test/PR cycle and physical Android acceptance each require
their own authenticated receipts. Do not infer them from this public route.

## Signed transport continuation — 2026-12-05 UTC

Owner assignment: BUBBLES TRANSPORT REPAIR; local Termux Brain is already restored
and was not restarted or modified. Continue existing #1907 and PR #2174.
Baseline main `39f80ed56eee20e9353a712298105c3ad32b825f`; existing PR head
`5de9fbba4e7e23bfe2c3d10ed5b71a2dac98c31b` integrated with main without conflicts.
Source-only session; production lease/fence/session identity/expiry all null.

- Verified failed Moltnook run47464301403/job145497162400:0/10, every turn503
  bridge_transport_unavailable; no signed assist rows for that run in original DB.
- Native expired diagnostic insert failed HTTP400/code7500/Exceeded maximum DB
  size (Ray a64f74311f65f370-MSP). Exact diagnostic row remained absent.
  New D1 database creation was refused code7406/account database limit; no new
  database, paid plan, secret or runtime credential was created.
- Production browser version5127f39a-3f4f-49ab-908e-c26854725c54;
  TOOLS/BRAIN/CONSENT/BRIDGE_DB all present. Original consent namespace
  4740a57e855341cb9272e3ae6bd1e4a1 and bridge database
  4aa6a463-02c6-48c3-854f-a87c0ca5f41c retained. Brain production remains
  cfedca71-b704-429d-8c00-0f0075022454; its deliberate unsigned health404 is
  not proof of missing Brain. No Brain or wallet source/deployment change here.
- Regression-first native-storage test failed on old adapter; repaired source
  passes102/102 browser/bridge tests, including real class+SQLite composition,
  ten fixture turns, concurrent retry, ambiguous write, rollback fence,
  revocation, SQL/wrong-run denial, and actual SQLite close/reopen. These model
  responses are fixtures, not genuine signed production conversations.
- Native new-run receipts use a separate table in the existing consent SQLite
  object, protected by the same grants and permanent run-to-authority fence.
  Safe diagnostics classify capacity/schema/consent/transport failures without
  publishing exception material. No original rows or grants are removed/reset.

Independent Pink review found no blocking source defect. Prior alternate-store audit
found94 runs, all with original-store counterparts; latest alternate creation
2026-11-10T16:46:41.822Z. Known failed47464301403 is absent in both stores.
No active unexpired original server-assist work was observed.

State: source_tested / ci_pending, yellow; scoped progress estimated40%
(2/5 groups: cause, tested source). One additional documented transport session;
remaining sessions estimate1–2, not guaranteed. Remaining groups: reviewed
exact-head CI/merge, binding-preserving release, genuine10/10 signed acceptance.
Next executable action: finish independent final-head review, publish to existing
PR #2174, then verify exact-head hosted checks before an authorized release.
Live acceptance and Android verification remain unverified.

## Signed conversation storage fence · 2026-12-03 UTC

Continuation of [#1907](https://github.com/www-infinity4/QuantaPhi/issues/1907)
and draft [#2174](https://github.com/www-infinity4/QuantaPhi/pull/2174),
baseline `e38df56f2f82c1ba9e9cf8e84f4392791c7e6054`. One additional
source session; overall acceptance percentage, sessions spent and sessions
remaining are unknown. No production lease/fence/task-session identity or
expiry was obtained. State: 🔵 source repair; live acceptance and release are
blocked pending exact-head CI, independent security review, verified old
writer drain, credential-scope decision and separate release authorization.
Next action: review the fenced source and exact-head CI on #2174; do not activate.

The existing consent object records immutable run-to-storage assignments before
either signed assist authority is used. A configuration mismatch or unavailable
assignment fails closed; all ten original turn IDs are checked before a canary
insert. Tests exercise accepted and ambiguous inserts, rollback, replay, changed
prompt, destination and cross-run denial. This is not a native storage or live
inference receipt. The existing bridge CI command with these regressions passed
locally, 106/106. Activation also requires proof that no unfenced canary run
was previously admitted, or an independently enforced retirement fence.
No credential, configuration, migration, production storage or deployment changed.
Old Worker versions that ignore the fence must be drained and cannot safely be
restored without an independently enforced retirement fence.

- Canonical work: [Brain #1907](https://github.com/www-infinity4/QuantaPhi/issues/1907), migration coordinator [#2110](https://github.com/www-infinity4/QuantaPhi/issues/2110).
- Owner request: preserve the existing Brain, credentials and jobs; remove critical Cloudflare queue/database dependency; restore actual engineering rather than produce recovery carts.
- Source baseline: QuantaPhi `db79ac5` (main at checkout); Moltnook `1c01415` (main at checkout). Branches: `feat/brain-sqlite-runtime-1907-20261127`, companion `feat/brain-origin-1907-20261127`.
- Observation: [Moltnook 45940054349](https://github.com/www-infinity4/Moltnook/actions/runs/45940054349), execute job `140312056180`: OIDC bridge succeeds, then `BRAIN_RUNNER_CALL_FAILED` at `claim`, HTTP 503. The public sanitized response alone cannot identify the exact underlying D1 error.
- Agent: GPT Brain; source implementation and independent Pink review. No production coordinator lease was obtained: lease ID, fence, task/session ID and expiry remain null. Isolated source branches do not claim a signed production job.
- State: 🔵 `merged / production_blocked`; total progress and remaining sessions unknown. One documented source session; an inactive source milestone is not completion of the six-stage owner roadmap.

Implemented the existing Brain worker over an existing private SQLite work DB and existing portable durable-state DB; original signed OIDC, ticket selection, owner boundaries, lease fencing and result projection remain unchanged. Companion Moltnook configuration removes the hardcoded execution destination while preserving the existing default and refusing redirect/fallback. Writer remains inactive pending controlled cutover.

Regression-first RED: both new suites failed on missing implementation modules. GREEN: existing deployment entrypoint 28/28 tests, including real HTTP, claim/replay/restart, blocked-result readback, owner/security scope, private files, original-key requirement and occupied-listener preservation. Full existing vault workflow 77/77; Moltnook connection/identity/idle/context and GitHub identity suites 41/41. Independent Pink review reran both full selections and found no blocking defect for inactive source merge.

## Verified source receipts · 2026-11-27 UTC

- QuantaPhi [#2151](https://github.com/www-infinity4/QuantaPhi/pull/2151) head `3895eab141e980fe77905942c2cd4e54536adf1d`; 9/9 returned checks successful. [Vault CI 45942009382](https://github.com/www-infinity4/QuantaPhi/actions/runs/45942009382): Node 22.23.5, 77/77 tests passed.
- Moltnook [#287](https://github.com/www-infinity4/Moltnook/pull/287) head `616d6360c0b3b9e4ef3824194821a4d928bb73cd`; 5/5 returned checks successful, including [staged checks 45942014031](https://github.com/www-infinity4/Moltnook/actions/runs/45942014031).
- Published trees match independently reviewed/tested trees exactly: QuantaPhi `492776727355e548846674fd72bb91fb44d7c03a`; Moltnook `f360b1cc1779059c4807a4f8455990e08b4cec89`. Connector commit metadata differs from local commits; source trees are identical.
- Expected-head merges and GitHub merged readback confirmed: QuantaPhi `a21de52ae7802c8c80d75182aaa6109791dafd7f`, Moltnook `66679413eed73a0bbffe6be9b0e74a8e4f58c161`. QuantaPhi [post-merge vault checks 45942142800](https://github.com/www-infinity4/QuantaPhi/actions/runs/45942142800) also succeeded.
- These are source/test/merge receipts. A Pages deployment does not install the local Brain or verify Bubbles conversation. Live owner records, inference, actual job execution and Android acceptance remain unverified.
- Actual post-merge [Moltnook engineer run 45942148109](https://github.com/www-infinity4/Moltnook/actions/runs/45942148109), job `140318681298`, loaded merge `66679413eed73a0bbffe6be9b0e74a8e4f58c161`. Credential/authentication, baseline and adapter checks succeeded; at `2026-11-27T04:50:36Z` remote `claim` again returned HTTP 503 / `runner_operation_unavailable`. The replacement origin variable was empty and the existing origin remained selected. No production job claim or restored Bubbles response was verified.

Unresolved: live state export/import parity and old-writer fencing; configured original inference binding; private HTTPS reachability; integration into the existing Termux supervisor; local Bubbles conversation and detector intake; real owner-session/auth preservation; actual signed engineering PR/test/merge/deploy loop; Android/reboot verification. No production variable, DNS, grant, credential, wallet, service, subscription or device process changed.

Next executable action: verify the actual existing Termux Brain host/configuration and original inference adapter, implement consistent private state import and supervisor integration, and establish TLS/reachability and old-writer fencing before any writer activation or runner-origin change. See [runtime contracts](../../distributed-vault/SQLITE-BRAIN.md). Source merge is complete; live migration remains blocked.

## Continuation · private import implementation

Second documented source session on branch `feat/brain-private-import-1907-20261127`, baseline `f1d3edf636f3e41e16bae78e9ceefbc7f18bd8f9`. No coordinator lease, fence or task/session identity obtained; all remain null. Overall acceptance percentage and remaining sessions remain unknown. Source subsequently merged through [#2153](https://github.com/www-infinity4/QuantaPhi/pull/2153), merge `24bfbd799e901415873236924501ae842c243953`, after nine successful checks and independent review; live migration remains blocked.

The current saved A- automation and Recovery 002 source supervise read-only observation and watcher recovery. They do not supply an authenticated local Brain queue or inference adapter. This source read is not proof of the phone's currently installed processes; no device process was inspected, replaced or stopped.

Implemented `brain-private-import.mjs` for an existing private offline WORK_DB SQLite snapshot plus a complete owner-provided JSON durable-state export. Copies the entire DB without schema/value rewriting; inserts all JSON state in a transaction; verifies copies and same-owner snapshot identity before reuse; preserves originals, encrypted credentials, session expiry, repository locks, replay fences and result history. Writes/synchronizes its completion receipt last. Keeps source authority, source fence, writer and production flags unverified/off.

RED: focused import suite failed before the implementation module existed. Initial GREEN: six tests. Independent Pink found a reproducible wrong-snapshot replay issue; fixed it and added a moved-snapshot regression. Current focused suite 8/8 passes, including original encrypted credential decryption using its unchanged key and loading the imported pair into the existing inactive Brain runtime. Additional malformed-private-JSON test verifies that rejected input cannot appear in an error message. Full existing vault workflow 85/85 passed locally and independently; source review found no remaining inactive-source blocker. Exact-head GitHub CI and merge receipts are recorded on canonical #1907 as observed; this section captures the source proposal, not a live recovery receipt.

This implements local import/staging, not an authenticated remote export or a demonstrated D1/DO consistency boundary. Actual private source export, remote-writer fence, original model/supervisor integration, reachable HTTPS, owner-session routing and live Bubbles/Android engineering remain unverified. Import source merge is complete. Next live action remains verified access to the existing Termux host and its original private configuration.

## Continuation · original model binding and host supervision

Third documented source session, branch `feat/brain-host-bindings-supervisor-1907-20261127`, baseline `24bfbd799e901415873236924501ae842c243953`. Production coordinator lease/fence/task-session ID/expiry remain null. Overall progress and remaining sessions are unknown. Source merged through [#2154](https://github.com/www-infinity4/QuantaPhi/pull/2154), head `a373b105fb057f800275271d05fbae4391f2025b`, merge `f1512344b93cf0f9eb627cc9c8871a46d3a6710c`. Nine checks passed, including [vault run 45945675214](https://github.com/www-infinity4/QuantaPhi/actions/runs/45945675214), Node 22.23.5, 94/94. Independently reviewed tree `78672932db5e30e85eea3f8cc86c8e145b6a5a76`; post-merge vault run `45945778747` passed. This is source promotion, not host deployment.

Current source evidence: [QuantaPhi writer run 45943892651](https://github.com/www-infinity4/QuantaPhi/actions/runs/45943892651), job `140324082211`, still returned `runner_operation_unavailable`; [Moltnook engineer run 45942823143](https://github.com/www-infinity4/Moltnook/actions/runs/45942823143), job `140320738499`, failed `claim` HTTP 503. A read-only live `infinity-rogers/METER_DB` cache-schema query was rejected with D1 error 7500 explicitly naming the free daily row-read allowance. The expired-cache cleanup could not be validated and was not performed. A prior zero-row constant Brain probe did not establish working ticket reads/writes or recovery. Cloudflare's official [D1 FAQ](https://developers.cloudflare.com/d1/reference/faq/) distinguishes daily query exhaustion from storage exhaustion; neither is an invalid owner credential.

Implemented explicit private host binding loading for the original `WRITER_AI.run` interface, preserving model ID/arguments and original OIDC/lease checks. The enabled CLI refuses a missing adapter before opening the original databases. Independent review reproduced a checksum path-swap race; fixed by loading the captured validated entrypoint bytes through a narrow Node hook. A regression swaps the file after checking it and verifies the original bytes and sibling relative-import base.

Added an opt-in supervisor source entry point for the same fixed Node runtime and existing private environment/databases. Kernel singleton lock and a separate private SQLite launch ledger enforce three starts per rolling hour across parent restarts. Manual stop, configuration/occupied-port stops and unrelated existing servers are preserved. HTTP/auth/provider errors do not cause restart loops or credential resets.

RED: host suite failed on the absent binding module. GREEN: nine host tests, including real crash/recovery subprocesses, persisted launch cap, original session retention, occupied-listener preservation and synthetic signed claim → lease check → original model-interface invocation. Independent Pink reran the existing full vault workflow: 94/94 passed, with no remaining inactive-source blocker after the checksum fix. New host tests run through the existing deploy-test CI entrypoint.

No actual model/provider or phone configuration was selected, no service was installed and no writer/origin was activated. Actual provider inference, complete cloud export/common consistency boundary, old-writer fence, existing Termux adoption, startup-hang recovery, owner-session/conversation routes and physical Android/reboot acceptance remain open. Source promotion is verified. Existing host integration and private state cutover continue below.

## Continuation · existing mesh/Brain listener integration

Fourth documented source session, branch `feat/brain-existing-mesh-host-1907-20261127`, rebased onto `999aa47ba3e7cf538b00b7fb030823b097fa284d` to preserve the merged #2157 Android fixture correction and #2158 phone-independent placement gates. Production coordinator lease/fence/task-session ID/expiry remain null; no production job was claimed by this branch. Acceptance percentage and remaining sessions are unknown. Source merged through [#2160](https://github.com/www-infinity4/QuantaPhi/pull/2160), head `f81ee6dff810109fb0cd92165b20e44a978a53e6`, merge `61f6f346f53bc978e84d6adeaa5bc40df8318668`, reviewed/CI/merged tree `66ebfb188b3b721b72880cde0b2a1a0ad5573e02`. Nine returned head checks passed; [vault run 46048072295](https://github.com/www-infinity4/QuantaPhi/actions/runs/46048072295) verified Node 22.23.5, 100/100. Post-merge vault run `46048226477` passed. Final receipts are also on #1907/#2110. Host deployment remains unverified.

Live staging `/health` at `https://brain-stage.quantaphi.org/health` rendered `{"ok":true,"service":"infinity-mesh-local-v1"}`. Read-only tunnel metadata showed one active connection and existing loopback ingress on port 18789. This proves the encrypted storage service answers through HTTPS; it does not prove inference, original owner authentication or signed job execution. No private route was authenticated and no device shell was accessed. The known host is not a missing URL; its existing private state/model configuration and authenticated adoption remain the live dependency.

Implemented explicit `BRAIN_HOST_MODE=mesh` in the existing fixed-entrypoint supervisor and mesh runner. The original mesh listener delegates only `/runner/*` and aggregate `/local/health` to the original Brain. It does not start a second listener, expose the internal DO or treat storage tokens as runner identity. Mesh health, encrypted shards, node credentials and owner APIs retain their existing contracts. Separate existing private mesh/work/state databases are checked for schema and path/inode aliases before opening Brain; original mesh data cannot become the supervisor ledger/lock.

Regression-first RED: the new suite failed because `createConfiguredMeshHost` was absent. Tests now cover the same real HTTP listener with encrypted storage plus signed fixture claim/plan, wrong-lease rejection, auth separation, replay/receipt durability across restart, storage-only defaults, inactive writer, missing/schema/alias refusal, the original runner body contract, supervisor entrypoint selection and occupied-listener preservation. A fixture adapter is not a real inference provider. Review/test/CI totals are recorded with the immutable promoted head in the canonical issue.

Further boundary testing and independent review reproduced an unread-upload defect: a declared oversized signed request received an early response but left the raw request paused, stalling a later request/close. Fixed in the shared HTTP adapter with a byte-bounded bridge and connection disposal after early response. Both declared-length and chunked oversized signed builds now return the original 413 JSON and permit follow-up health, claim and close; the Worker body limits and authentication remain unchanged. The earlier 100-test result predates this added boundary assertion; final exact-tree test receipts are recorded separately.

No source export, old-writer fence, real adapter configuration, phone installation, process replacement, DNS/tunnel change, runner-origin change or writer activation occurred. Source review/CI/merge are verified; original private host configuration and a consistent source export/fence remain necessary before controlled live adoption. Bubbles conversation routing and actual engineering acceptance remain open.

The mesh remains optional staging/recovery under #2110's repository-first placement decision. This general Node host integration can run on a verified owner-approved non-phone host; it does not make the phone the required production server. New subprocess fixtures use the corrected bounded monotonic readiness window and stop-before-directory-removal order from #2157. Native cloud Workers AI bindings are not evidence of an existing local model adapter; its real configuration/inference still requires verification.

## Continuation · fixed paid-account API staging, 2026-11-28 UTC

One further source session on branch `feat/bubbles-paid-api-stage-1907-20261127`,
baseline `a33425fec3ac7593f626f2b5b9f9065ff9f29bde`. Continues the same
#1907/#2110/#1110; no new ticket, production lease, fence, task/session identity
or grant is claimed. All lease fields remain null. Overall acceptance percentage
and remaining sessions are unknown. State: source tested / live access blocked,
🔵. Exact publication, CI and independent-review receipts follow in canonical
#1907; this checkpoint does not claim a live database create or chat recovery.

Owner reports paying for existing Cloudflare account
`392a60022046dd9f6d11b1d4b511a2ad` (Watsonkris611) and authorizes Bubbles/Brain
setup only. The earlier absolute-zero-budget interpretation is superseded by
that specific owner-reported payment, not permission to add subscriptions.
The matching invitation was accepted and memberships read back accepted, but
a fresh `/accounts` check still exposes only the original account to the
existing connector. GitHub/passkey login in the shared browser failed. Cookies
were not cleared. Owner requests curl/Termux as the new access path.

Implemented a standard-library operator targeting only that fixed account
and `bubbles-brain-core`: default access check; explicit empty staging using
native original `work_tickets`, `brain_experiences`, `bubbles_chatgpt_bridge`
schemas and five indexes. Incompatible/unknown schema or any existing core
record stops writes. Partial compatible empty staging can be explicitly
resumed. No deletion, owner rekeying, fabricated jobs, model call, Worker,
cron, DNS, billing or production traffic change exists in this path.

Optional explicit `--connect-github` uses existing authenticated `gh`, stdin
only, to store the private API token in the dedicated repository Actions secret
`BUBBLES_CLOUDFLARE_API_TOKEN`, with sanitized metadata readback. Existing
dedicated secrets are detected case-insensitively and left unchanged. GitHub
has no atomic create-only secret update, so concurrent administration of this
dedicated name is excluded. Original deployment secrets are never selected.
The manual-only workflow may use this secret on this repository's main after
review and an owner-approved security-sensitive merge; PR tests receive no
Cloudflare secret. No automatic live operation or new continuous phone server.

Regression-first suite failed on the absent operator; current 17 offline tests
pass with real SQLite schemas/partial-stage/readback, private prompt failure,
fixed HTTPS/account, redirect refusal, bounded API calls, no automatic retry,
schema/data preservation, case-insensitive GitHub secret inventory, stdin-only
token, readback and uncertain credential-write receipts. Independent Pink
found the initial uncertain-secret receipt and inventory/case issues; corrected
with regressions and explicit create-only limitation. Tests contain synthetic
credentials only. [Operator guide](../../docs/BUBBLES-PAID-ACCOUNT-API.md).

No private API token is available to this session, no new-account D1 or secret
write was performed, and payment/model capacity is not independently verified.
Next: publish/review/exact-head CI, have the owner enter an account-scoped token
privately in Termux, read the sanitized live receipt, then continue original
private state/fence/import and reviewed Bubbles Worker/model/transport release.
Creating an empty schema must not activate an empty Brain or reset owner data.

### Owner correction · use existing Termux credentials first

Owner rejects another dashboard/token-creation handoff and explicitly requests
building through the existing Termux installation. The prior manual credential
entry command is optional, not a required first step. Same draft #2164 now
adds `--existing-credentials`: existing dedicated/standard environment token,
then an already installed Wrangler's captured `auth token --json`. No install,
npm, login/browser launch, arbitrary credential-file scan or new API token.
Missing/unauthorized auth stops with sanitized evidence; temporary OAuth is
never exported as a durable GitHub secret. Fixed account/schema/write gates
are unchanged. Normal optional private entry still works if Wrangler is
unconfigured; existing-only mode never prompts.

Fresh live tunnel metadata: `quantaphi-termux-brain-stage`
(`63bdb3b3-9e47-47b0-8a39-583783e5d825`) reports `down`, zero connections,
last inactive `2026-11-27T22:19:33.601628Z`. No tunnel token fetched or tunnel
configuration changed. The public-health lookup could not retrieve a result;
that lookup is not an origin-health failure receipt. Local root GitHub CLI
is not authenticated, and the available GitHub connector exposes no workflow
dispatch or secret reader. Neither read proves the phone lacks credentials
or local processes; root cannot run commands on the phone through the offline
bridge. No remote phone command has been executed.

Regression-first additional tests failed before this mode existed. Current
23 offline tests pass, including existing environment/Wrangler selection,
stdin closure, telemetry/debug suppression, no interactive fallback, captured
failure sanitization and temporary OAuth non-export. Independent follow-up
review and new exact-head CI are recorded in the canonical issue. No live
database create, credential copy or Bubbles recovery is claimed. Next: one
existing-credentials Termux run and sanitized receipt, without dashboard work.
## Continuation · shared signed-runner inference cooldown

Fifth source session in this checkpoint, branch `fix/brain-provider-cooldown-1907-20261127`, baseline `61f6f346f53bc978e84d6adeaa5bc40df8318668`. Lease/fence/task-session identity/expiry remain null. State: source tested, review/CI/promotion pending. Overall acceptance and remaining sessions remain unknown.

Live read-only Worker metadata confirms the original `WRITER_AI` native AI binding, `CLOCK` and `WORK_DB` remain configured. A non-sensitive original-model probe to `@cf/openai/gpt-oss-120b` was rejected by the connected provider API with HTTP 429 / code 4006 and explicit daily free neuron exhaustion. No response/inference success was obtained, no new probe was submitted after that refusal, and no paid plan, model, credential or permission was changed. This is a distinct confirmed inference blocker; prior D1 read-limit evidence remains separate. It is not proof that every gateway 429 has this cause.

Source inspection found per-lease quota backoff did not stop a different eligible job from claiming and repeating the same failed inference. Regression-first tests reproduced the missing shared marker, an unintended new claim, and a claim-preparation race. The existing Brain now records a shared signed-runner cooldown atomically with its still-fenced job, checks it before model calls and ordinary lease reservations, and leaves unrelated jobs queued. Existing source-only Pink verification remains eligible under unchanged authorization/dependency rules, with saved memory instead of new vector inference during the cooldown. Caller wording, generic rate limits and replaced leases cannot create this marker.

The private SQLite regression closes/reopens the original host, verifies the same deadline and retained original lease, rejects an incorrect lease, leaves a different queued repair unchanged, and permits a real fixture-model retry only after the deadline. Expiry is not a recovery or completion receipt. Source-only review, native Brain and full vault test totals are recorded with the promoted immutable head in #1907. Other gateway/background inference paths remain outside this signed-runner guard.

Independent review also reproduced an existing result-receipt path invoking a vector model despite the new cooldown. A strengthened regression first observed two provider calls instead of one. The result handler now saves the existing pending outcome row while omitting only its exhausted inference binding during cooldown; it retains the receipt and original job/source progress. Claim-time recall and result-memory embeddings are covered; independent background indexing remains outside this change.

Actual provider recovery, private authoritative export/common consistency boundary and old-writer fence, approved non-phone inference/API host, live owner conversation, signed engineering and Android/offline-phone acceptance remain open. Next step: independent exact-source review and CI/source promotion, followed by the private export/fence and approved inference-host verification. No new cart, installation, subscription or production switch is part of this change.

## Continuation · ordinary source repairs through existing GitHub builder

2026-11-28 UTC, branch `fix/bubbles-direct-engineering-1907-20261128`,
baseline `a33425fec3ac7593f626f2b5b9f9065ff9f29bde`. One additional routing
source session under the same #1907/#2110; overall acceptance percentage and
remaining sessions unknown. Production lease/fence/task-session ID remain null.
State: source tested / live execution unverified, 🔵. Source promotion, release
and actual owner operation are separate receipts in the canonical issue.

Fresh Moltnook [run 46167576232](https://github.com/www-infinity4/Moltnook/actions/runs/46167576232),
job `141048420051`, passed existing GitHub credential connection and source
checks but failed remote `claim` HTTP503 / `runner_operation_unavailable`.
The original Termux tunnel still reports down/zero connections, and no private
Termux execution receipt was supplied. No additional live claim or model call
was triggered merely to reproduce that known outage.

Source inspection found ordinary explicit repository writes were forced into
D1 work-ticket creation, although the existing owner-authenticated
`/work/github` builder already stages pinned source through GitHub with its
original model, independent source review, repository lease and persisted
operation receipts. Bounded plain-text single-repository source repairs now
reuse that builder. It remains Cloudflare-hosted for authentication, original
Workers AI and durable receipts; this is not the full SQLite/GitHub migration.
No new server, model, credential, owner identity, permission or backend gate.

Explicit selected repositories remain authoritative. Image/card evidence,
requests over the existing 5,000-character direct limit, explicit bot-team
orders and multi-repository batches retain their existing work-ticket
contracts. In-flight/ambiguous direct work follows the original receipt; only
the pre-existing final verified-no-action overflow gate may delegate. Ordinary
chat does not put a second pending copy into the work box or clear its current
draft. Existing owner auth, visitor denial, source/PR/CI gates, queued jobs and
continuation behavior remain. Four canonical entrypoints request the new
`20261128-direct-engineering1` asset revision; draft/recording/update guards
remain intact.

Regression-first tests failed before the shared route existed. Current local
existing Bubbles tools workflow selection: 241/241; additional direct/auth/
timeout/receipt/repository/cache/voice/evidence selection: 135/135. Independent
Pink found explicit bot-team requests entering the plain route; fixed with a
retained-team regression. Real VM tests exercise actual owner frontend HTTP
requests, rejected/embedded sessions, missing responses, explicit repositories
and original payload preservation; backend/model/provider fixtures are not
live inference receipts. Independent final hashes/CI/merge/release receipts
follow in #1907. No new subscription, database deletion, secret reset, private
state export, old-writer drain, traffic/origin switch or phone installation.

Next: exact-head review/CI and eligible routine frontend merge, verify the
published asset, then a real same-conversation authenticated owner repair and
its GitHub source/PR/CI receipts. The existing ticket backlog, rich/bot-team
work, general chat transport, paid-account access and private state migration
remain separately blocked/unverified. Preserve #2161/#2162/#2164 and the
existing owner's jobs rather than treating this routing fix as full recovery.

## Continuation · direct-builder quota guard · 2026-11-28 UTC

Continues the same [#2161](https://github.com/www-infinity4/QuantaPhi/pull/2161),
original head `d1915aa6fd3af77b5707c6f3d27ef7e90217b6a1`. Merged current main
`7303c35458fd45e46a8cd58b3e49c59cd6f0bb14` into the isolated source branch,
preserving both checkpoint histories and released frontend routing. That
routing is merged through #2165 with 92 successful checks, three intentional
skips, actual Pages deployment `46169297083`, bridge deployment `46169298299`,
and public HTML readback of `20261128-direct-engineering1`. It is not an owner
job, model inference or physical Android acceptance receipt.

The original shared cooldown omitted direct GitHub inference. Direct assists
now check the same marker before reservation, and original-model calls use
the existing request-bound repository lease before and after inference. Only
an actual model quota refusal under the still-valid lease can record the
shared marker. Caller/GitHub/checkpoint text, generic rate limits and expired
or replaced leases cannot create it. Known cooldown suppresses optional model
routing; verified catalog matching and non-model metadata remain available.

A direct refusal saves a stable request receipt with `retryScheduled:false`.
Previously saved tool receipts remain intact, including a dispatch accepted
before a later model refusal. A new request during cooldown records
`mutationSubmitted:false` before any executor starts. Expiry does not replay
direct work or establish recovery. New private-SQLite tests close/reopen the
state, retain the original encrypted fixture record and marker deadline, and
permit a new fenced fixture inference only after expiry.

Local existing autopilot selection after the review fix: 149/149; direct/timeout/routing and actual
SQLite runtime/host/import/listener selection: 71/71; additional owner/work/
credential/receipt boundaries: 73/73. These use synthetic provider/GitHub
fixtures; no live inference or GitHub workflow dispatch was made by tests.
Nine added direct regressions cover cross-lane cooldown, admission/replay,
non-model access, generic failures, partial submitted work, misleading
checkpoint text, optional suggestions, stale fencing and SQLite restart.

Independent Pink reproduced malformed legacy runner expiry passing the old
comparison and creating a shared marker. A new regression failed first with
`provider_quota_exhausted` instead of `writer_lease_rejected`. The existing
transactional lease updater now also requires an integer expiry before any
update, including the shared quota marker. Missing, malformed, non-finite and
string timestamps are rejected without rewriting the original lease. This
retains the intended valid-current-lease contract; it grants no new authority.

State: source tested; independent exact-source review, updated-head CI,
eligible routine source merge and guarded staging remain pending. One
continued quota session; total roadmap progress and remaining sessions are
unknown. Production coordinator lease/fence/task-session ID/expiry remain
null. No new account, subscription, model, credential, owner grant, phone
installation or production writer/origin activation. The November 27 quota
refusal is historical evidence; current inference availability is unverified.

Next executable action: independent Pink review and exact-head CI on #2161,
then verify its immutable staging/source receipt and release gates. Actual
owner job execution, original ticket claim, private authoritative export and
common writer fence, paid-account resource access, approved inference host,
and Android/offline-phone acceptance remain open.

## Continuation · confirmed claim acknowledgement and legacy alarm · 2026-11-29 UTC

One continued claim-repair source session, branch
`fix/brain-claim-ack-1907-20261128`, baseline current main
`563af62f476e5743f85a129e5a88d60ecf592db4`. Canonical #1907/#2110 remain open;
overall roadmap progress and remaining sessions are unknown. No production
coordinator lease/fence/task-session identity/expiry was obtained; all remain
null. Existing #2162/#2164 migration/operator work is preserved.

Actual Cloudflare readback still routes 100% to original version
`cfedca71-b704-429d-8c00-0f0075022454`, annotated with source
`8c3895d68bcd4629a6657872880e9f7d27888d90`. #2161 source is merged and its
version `82a72706-c982-4bd2-b151-1fea2e4ff338` is verified at zero traffic
(run46207342338); it is not the active production version. Real writer
46207342399/job141172956953 still failed `runner_operation_unavailable`.

Bounded original-owner diagnosis, with no record changes: 168 configured-owner
tickets/170 total tickets. The exact guarded deployed queue read returned163
candidate ticket rows/467 jobs in two pages,564 rows read,zero rows written,
no malformed graphs or invalid cursors. The unchanged pure ordering/admission/
source-review helpers also passed against that private data without a selected
job override (four admitted candidates); this did not read actual DO leases or
owner selection and is not an authenticated claim. The original legacy alarm
SQL also succeeded on its bounded live read (100 rows,332 read,zero written).
No current malformed-JSON alarm failure is claimed from that probe.

The planned partial queue index is absent; EXPLAIN shows the existing owner
index plus a temporary sort. Independent review passed its existing1/1 test
and5/5 index challenges. No live DDL was performed: the missing index is not a
demonstrated cause of the503, and a no-op write does not prove build headroom.
Narrow non-persisted telemetry searches returned no underlying exception.

Source reproduction then demonstrated a separate claim defect: after durable
fences and an acknowledged D1 claim update, an activity-write or selection-
cleanup exception returned503 and hid the real lease. Three actual BrainClock
regressions failed first. The confirmed claim now returns its original lease
with bounded `claimObservations` states for only those unverified side effects.
The existing signed writer/parser now preserves and validates that metadata;
unknown/raw observation values are rejected before entering its report. Five
claim scenarios include lost acknowledgements after side effects commit,
same-run replay denial and the retained repository lock. Existing failed and
uncertain D1-update controls still return503 and retain their original fences.

Integrated the existing `bubbles-alarm-query.patch` source with its actual SQL
regression. Before the fix the in-memory legacy fixture failed `malformed
JSON`; after the fix both index/alarm tests pass. The guarded stable-order
query preserves owner scope, record count and the existing eligibility policy.
This is source repair of a reproduced failure mode, not proof that it caused
the latest live503.

The existing BrainClock test entry point imports the index/alarm suite so its
regression runs in the existing Brain CI selections, without changing workflow
permissions, triggers or required checks. Local final autopilot/writer/Brain
selection including the imported index/alarm suite157/157; private
SQLite host/runtime/import/listener and direct/receipt/catalog selection71/71;
staging/auth/queue/source-boundary selection87/87. These are fixture/source
tests without live inference, GitHub dispatch or ticket mutation. Independent
exact-source review, CI, eligible routine merge and immutable staging receipts
follow on #1907. No new credential, owner grant, model/provider, subscription,
device installation, database deletion, live index build or traffic promotion.

Next executable action: independently verify this source and exact-head CI,
then inspect its immutable zero-traffic staging result. Actual production
adoption requires the existing owner release/engineering-acceptance gates;
the precise current claim exception and live owner execution remain unverified.

## Continuation · idle writer stops historical preview replay · 2026-11-29 UTC

One continued idle-writer source session on branch
`fix/brain-idle-writer-1907-20261128`, baseline
`ecc0c98f2a4751cb033e1ad87c1313d17359eb39`. Reuses #1907/#2110; overall
completion and sessions remaining remain unknown. No production engineering
lease/fence/task-session identity/expiry obtained; all remain null.

Authoritative live outcomes from the preceding session are recorded in #1907:
owner approved activation/testing of staged b73b9ff5-de9c-4389-87e8-741d175e26b2.
Moltnook46207249946 attempt2/job141183932162 failed at the remote claim with503.
Original cfedca71-b704-429d-8c00-0f0075022454 was restored at100% through
deployment0ced862b-7f99-4b57-80b5-bf847f8e6280. Same signed check attempt3/
job141185073618 passed with an honest idle receipt: three dependency blocks and
one repository-lease block. No job implementation or PR merge occurred. The
backend candidate remains staged/held; this client repair does not resolve or
authorize another promotion of its native claim failure.

Separate proven narrow-writer failure: QuantaPhi46210461620/job141182785924
printed `No eligible brain-interface job` at01:18:01Z, then
`blocked runner_operation_unavailable` at01:18:04Z. Its idle branch searched for
an old bot commit, rebuilt a before/after preview and published it without a
new lease. This produced avoidable render/remote-storage work and could turn
a valid idle response into a failed run.

The idle branch now records idle and only a known bounded idle reason, without
historical preview reconstruction/publication. Existing local preview evidence
is preserved. The leased build/review/test/draft/preview/result path is unchanged;
failed claims remain blocked rather than being relabelled idle. No workflow
permission, trigger, installation step, model, credential or server changed.

Regression-first: two full-script tests failed against the original idle branch
when its historical renderer rejected the replay. Tests spawn the actual writer
in a temporary real Git repository with a matching historical bot commit and
preserved preview evidence. Synthetic OIDC/claim transport and an instrumented
renderer prove only the two required identity/claim requests occur; unknown
upstream reasons are not copied; an actual503 still fails closed. No live request
or inference is performed by these tests. Focused writer/publication22/22 and
the existing full autopilot/Brain selection160/160 pass locally.

Next: independent source review, exact-head CI and permitted routine merge;
verify the automatically triggered existing writer against the restored Brain.
An honest live idle result is not repository implementation or full Bubbles
acceptance. No Worker version/traffic change, record deletion, index build,
private export/drain, owner grant renewal, subscription, duplicate installation
or recovery cart is part of this source repair. Preserve #2162/#2164, every
existing job and the unresolved dependency/lease gates.

## Continuation · durable result acknowledgement and D1 projection · 2026-11-29 UTC

One continued source session on `fix/brain-result-receipts-1907-20261129`,
based on merged idle-writer `c5fe86880a77d634e1c37401da459ee337934ae3`.
Blue source milestone: tested locally; independent review, exact-head CI and
release evidence are separate gates. Overall progress and remaining sessions
remain unknown. No production engineering lease/fence/task-session identity or
expiry was obtained; each remains null.

The actual old signed Moltnook run45091582238/job137422113098 failed
`IW-20261122-F0E68B20/TASK-1` on provider4006. Its unchanged Actions artifact
14780694455 independently records `commitSha:null`, no publication, and a
second `receiptError` reporting D1's maximum account storage limit. Downloaded
ZIP SHA256 is
`64e3f62e32188dadb0e8eec5a4718815db0e81c7be8c4ba9f2ca901b399b1416`.
This explains that historical result failure; it does not identify the current
Durable Object repository lease or establish current D1 write capacity.

The current result handler saves the fenced canonical receipt and required
Quant records before projecting D1, but used to throw on the later D1 error.
It could therefore hide an already-saved result behind an unavailable response;
an attempted replay then correctly failed the now-ended lease. Four actual
BrainClock regressions first failed: rejected D1 projection, lost acknowledgement
after a real SQLite commit, three exhausted CAS conflicts, and activity failure.
The canonical-transaction/replaced-fence negative control passed before repair.

After the required original result/Quant writes, the handler now acknowledges
the saved result with only bounded `resultObservations` for unverified ticket
projection, activity or history. A failed D1 projection defers the optional
episodic-memory write instead of adding database work. It neither retries an
uncertain write nor fabricates an updated D1 ticket. The existing owner/run/
revision-guarded reconciliation reprojects the same receipt after recovery.
Exhausted conditional projection writes now fail explicitly instead of silently
claiming to have returned from a successful projection. Source-only Pink result
acceptance keeps its existing strict projection path.

Canonical receipt/Quant write failures and replaced/expired fences still fail;
no arbitrary exception text enters the acknowledgement. Required client Quant
readback remains mandatory. No endpoint, identity, grant, lock release rule,
payment policy, provider, database schema, retry authority or publication gate
was changed. This does not clear dependencies or restore inference.

Local validation: seven real BrainClock result-boundary cases; actual existing
autopilot workflow command167/167; portable runtime/host/import24/24; staging,
binding and Pink source-review contracts19/19; Worker syntax passed. An extra
standalone legacy `brain-runner-connection.test.mjs` invocation fails on its
pre-existing missing `describe` global; that file is unchanged and is not part
of the passing autopilot command. These are synthetic SQLite/transport fixtures,
not live D1 writes, production repairs or job completion receipts.

Next: independent source review and exact-head CI, then eligible source merge
and immutable zero-traffic staging. Preserve the previously failed backend
candidate's production hold and current original deployment. Actual current
ticket/dependency recovery, native signed job, model answer, PR and Android
acceptance require fresh receipts. Existing #2174 storage canary and #2175
partial direct-tool receipt display remain separate owner-published work.


## Continuation · source-only staging integration, 2026-12-03 UTC

Resumed owner-authorized PR #2164 at original `1c0fe6759eb922d650903dfb375b9188e0450a6c`, integrating main `cb130a474eb5a0d32096d89df1d4a5cac7d5ed66`. Preserved both the existing-credentials staging evidence and every newer routing/quota/claim/result checkpoint; the index retains the current Brain roadmap and a distinct source-only staging row. Runtime operator, schemas, fixed account, manual-only live-job gate and credential behavior are unchanged.

Independent source review found no material defect in the bounded D1 operator, existing-credential selection, secret sanitization or manual workflow boundary. The exact operator SHA-256 remains `c5376221b34c92699681febb6b4987b5ec31e888a2c3df8344104fa335aaae1c`. Current local offline SQLite/transport/credential tests pass 23/23; updated-head hosted CI must be checked separately after publication.

One additional documented source integration session; overall production acceptance and remaining sessions are unknown. No production coordinator lease/fence/task-session identity was acquired and none is represented by this checkpoint. No phone command, real credential read/copy, API call, D1 write, migration, billing, model request, live flag or deployment was performed. Next executable action: review the integrated exact-head CI and guarded source merge; any actual account staging or Brain cutover retains its separately scoped owner authorization and readback requirements.

## December 4 CT · BRAIN assignment: preserve selected work inside the scan budget

Continues #1907/#1192; one documented source session on
`fix/1907-brain-owner-selection-20261204`, baseline
`a6f7770d2062f9432f74bf5cd832340da2655153`. No duplicate ticket or signed
production claim was created. Coordinator lease/fence/session/expiry are null.
Only the Brain selector, its existing tests and this checkpoint are changed;
WALLET outbox/settlement and WATSON runtime files are outside this assignment.

Step 6 trace: Moltnook `agents/repository-engine/runner.mjs` obtains its existing
OIDC identity and posts to the single configured HTTPS authority. QuantaPhi
`workers/infinity-brain-clock/worker.js` authenticates it, overwrites run identity
from verified claims, and forwards to `CLOCK` / `infinity-main`. Its serialized
claim handler reads the owner-partitioned `readRunnerQueue`, applies
`filterActiveTickets`, adapter/dependency/retry checks, and durable repository
and run fences before the conditional D1 ticket update. Claims are not inferred
from connector sign-in or an isolated source branch.

The actual failed run [47461629238](https://github.com/www-infinity4/Moltnook/actions/runs/47461629238),
job `145488343375`, failed `claim / remote / HTTP 503`,
`runner_operation_unavailable`, before an engineering model call. Cloudflare
readback still shows deployment `0ced862b-7f99-4b57-80b5-bf847f8e6280` serving
version `cfedca71-b704-429d-8c00-0f0075022454` at 100%, with the November 28 CT
rollback annotation. Read-only D1 schema/aggregate checks succeeded; malformed
JSON, duplicate job IDs and non-array dependencies were not found. Narrow
telemetry queries returned no underlying claim exception. The precise live 503
cause remains unconfirmed; do not reclassify it as an empty queue or a bad key.

Steps 7–8: reproduced a separate source defect with three failing regressions
(10 pass / 3 fail). Applying the 500-candidate cap before owner selection hid
an explicitly selected old ticket, or its same-ticket/same-repository
prerequisites, behind unrelated stages. Selection and its existing bounded
prerequisite closure now precede that cap. The 500-stage maximum, age policy for
unselected work, owner/security holds and all actual claim gates remain intact.
No ticket status or approval timestamp is modified by the selector.

Local Node v24.22.3 source suite: 164/164 passed. The actual BrainClock claim
handler runs against an in-memory SQLite graph with 503 stages: it claims the
selected prerequisite, retains its still-active repository lease, obtains a new
fence only after expiry and the recent-receipt window, and rejects the old
runner with HTTP 409. This is an offline fixture, not production OIDC, inference,
source modification by Bubbles or a completed customer build. Existing adapter
mismatch, failed/uncertain D1 acknowledgement and publication recovery controls
also pass. Reproduce with:

```sh
node --test test/brain-clock.test.mjs test/brain-runner-candidate-page.test.mjs test/brain-ticket-selector.test.mjs test/brain-queue-order.test.mjs test/runner-claim-idle.test.mjs test/brain-pink-source-review.test.mjs test/brain-autopilot-writer.test.mjs
```

Independent Pink source review approved the selector blob
`8b4da0059af875d343bff2555ae969575af3a98f`, reran 164/164 source tests and 80
deterministic graph checks, with no introduced blocking finding. The existing
16-stage closure bound remains; a custom scan limit smaller than that closure
can still defer its leaf (production callers use the unchanged default 500).

State: YELLOW, `source_tested / ci_pending`. Estimated slice progress 2/5
acceptance groups: trace and source regression repair passed; exact-head
CI/merge, guarded production adoption, and one genuine existing-ticket
model/edit/test/PR cycle remain. Overall completion and remaining sessions are
unknown. Steps 9–10 need separate exact-head GitHub and staging/deployment
receipts. Preserve the failed backend candidate's production hold and original
fences. Next executable action: complete independent source review and exact-head
CI on this branch, then use the existing guarded source/staging process. Do not
expand concurrency until the actual existing-ticket engineering cycle is read
back; a dispatch or idle runner is not completion.

## Owner conversation capacity checkpoint · 2026-12-05 UTC

Continues #1907 and the merged owner inference work #2222/#2239/#2240.
Baseline `f222dd0a4414ef07bff5e7f94ce047e7dc13c2bf`; isolated branch
`fix/1907-owner-throttle-20261205`. No production runner lease, fence,
task/session identity or grant was obtained or extended by this source repair.
Overall ticket progress and remaining sessions remain unknown.

Read-only production verification found the Watson credential binding already
present on `bubbles-tools`, with authenticated owner routing in the downloaded
bundle. Active tool version was `19e29456-a21c-485c-b9eb-c31602595876`, deployment
`c629ce63-49fd-49e2-b0a1-46855d540147`. A separate direct API check on the Watson
account returned a genuine `READY` from `@cf/openai/gpt-oss-20b`. This verifies
provider availability through that API connection, not the stored Worker secret,
an authenticated owner chat, or the physical Android session.

Five regression-first failures reproduced temporary HTTP 429 being flattened
into a generic failure (including non-JSON responses), unnecessary inference
retries, and missed daily-allocation classification when code 4006 was not the
first error. The owner adapter now preserves the HTTP throttle, distinguishes
daily allocation from temporary throttling, and retains the provider retry hint.
The `/v1/assist` model loop stops on a rate-limit response without another
attempt or smaller-model fallback; the public response returns fixed safe text
and a validated numeric `Retry-After`. Provider errors and credential values
are not exposed. Authentication and account selection are unchanged.

Local regression selection: 90/90 passing executions, Node v24.22.3. The existing
tools suite imports the owner-inference suite. Independent source review approved
the bounded `/v1/assist` repair, reran 74 earlier focused executions and checked
nine retry-header boundary cases plus a throttle on a second attempt. The two
additional regression cases cover the strong model's fallback suppression and
HTTP-date retry normalization.

```sh
node --test test/bubbles-chat-model-capacity.test.mjs test/bubbles-tools.test.mjs test/bubbles-natural-tool-sweep.test.mjs test/bubbles-image-conversation.test.mjs test/bubbles-owner-native-work-routing.test.cjs
```

State: YELLOW, source tested / CI and release pending. This change does not
remove provider quotas or the separate local speech limit. The pre-existing
`/v1/intent` error mapping and frontend continuation may still produce a later
separate request; no claim of full conversation-wide backpressure is made.
No billing, credentials, wallet, database, sign-in or approval settings changed.
Next: exact-head CI and eligible merge, verify the tools-only deployment and
binding equality, then record signed owner-chat/Android acceptance separately.

Release continuation: first hosted head `ca66b6222494491ca167d522d49e25aa7761b303`
passed 18 checks. The Android build compiled, then its real upgrade-safety check
failed because source version 62 was already published (run `47510643218`, job
`145644870862`). Advance only app version metadata to code 63 / `0.63.0`, retaining
the same package and signing configuration; do not weaken the upgrade verifier.
The compiled tools-only candidate `d89537c3-f952-4194-b4e4-d071ad71f223` remains
at zero traffic, with all 14 existing bindings equal and production unchanged.
Its 25 module bodies match the source repair; this metadata-only Android
correction does not change the tools module graph. Recheck the new exact PR head
before merge or tools promotion.

## Continuation · QuantaPhi writer authority alignment, 2026-11-27 UTC

Fourth documented source session in this checkpoint, base `f1512344b93cf0f9eb627cc9c8871a46d3a6710c`, isolated branch `fix/brain-writer-origin-1907-20261127`. No signed production coordinator lease/fence/task ID/expiry obtained; all remain null. Overall acceptance percentage and remaining sessions unknown. Moltnook #287 already supports explicit HTTPS authority; QuantaPhi's signed writer and workflow still hardcoded the old origin. Previous observed remote HTTP 503 and latest historical HTTP 429 do not establish an invalid credential.

Source change: select a single configured `BRAIN_RUNNER_ORIGIN` once per QuantaPhi writer run, preserving the default, OIDC audience, manual redirect rejection, lease handling and existing receipt parser. Reject cleartext, credentials, path, query, fragment and ambiguous values. Workflow consumes the existing-style repository variable. No variable, endpoint, credentials, live route or writer authority changed. No automatic failover.

Local standalone regression RED: missing module; GREEN: 2/2 origin tests passed. Existing brain-writer test entrypoint imports them. Full repository suite, exact-head CI, independent security/CI review and merge are pending; no live response or deployment verified. Do not configure any origin until actual model binding, authoritative state export/import, old-writer fence, TLS/reachability and rollback are independently verified. Next source action: inspect draft exact-head checks and review; next live dependency remains original inference binding and private host access. No new production claim attempted.


### Codex reconciliation · PR #2156 · 2026-12-20 UTC

🟡 source_tested · 50% of integration (one session spent, 1–2 estimated remaining). Merged main 2650e30f6 locally with 40a42104dd and ran 3 Node test file(s) successfully. No lease claimed. Next check updated PR CI. Review, merge and release unverified.

## Continuation · private original-state export

Sixth source session documented in this checkpoint, branch `feat/brain-private-state-export-1907-20261127`, based on merged main `61f6f346f53bc978e84d6adeaa5bc40df8318668` ([#2160](https://github.com/www-infinity4/QuantaPhi/pull/2160), 100/100 source tests and nine head checks passed). Preserve the separate draft cooldown [#2161](https://github.com/www-infinity4/QuantaPhi/pull/2161), exact head `d1915aa6fd3af77b5707c6f3d27ef7e90217b6a1`: independent review and 139/139 + 101/101 code tests passed, but its live health diagnostic still returns HTTP 429. That guard is not merged into this branch. Original-model provider quota 4006 remains a separate observation; no further inference probe was made.

Scope: implement a private read-only JSON-KV export matching the existing importer, without depending on inference. This is the missing export implementation for the original Brain's JSON KV, not a coordinated writer cutover. Existing master preimage only, explicit operator feature flag default off, no device/OIDC/bridge/session fallback, no new key or grant. One transaction captures all KV pages in UTF-8 order with lossless bounded JSON validation. An operator downloader pins the original HTTPS authority, refuses redirects and changed/mixed snapshots, saves private exclusive files and commits its private receipt last. It never prints private payloads or overwrites prior exports.

RED: the new suite failed on the missing export module. Source regressions exercise original Worker authorization and actual private SQLite capture/import; retained sessions/ciphertext/leases, pagination beyond 128 records, Unicode ordering, retry/concurrent-writer isolation, unsupported/lossy values, exact/over record cap, UTF-8 byte cap, private files, mismatched/error/invalid UTF-8 responses and source-change refusal. The existing fixture lifecycle closes state before removing its directory. New tests run through the existing deploy-test entrypoint. Final review/CI counts and immutable source receipts are appended to #1907/#2110.

State: source tested, independent exact-source review and CI pending; acceptance percentage and remaining sessions unknown. Production lease/fence/task-session identity/expiry remain null. No real owner credential was retrieved, exported or changed; no live export, feature-flag activation, production deployment, host install, writer/origin switch, new subscription or process replacement occurred. All exercised records/credentials are synthetic.

KV completeness excludes DO SQL tables, alarms, environment secrets, D1, other objects and in-memory work. Source labels/work hash are not server source-version/D1 attestation; source authority/fence/work consistency/production flags remain false, and `writerActivationPerformed:false` describes this operation rather than an unverified writer state. Export neither stops the source nor activates a target. Actual authoritative private work export/common boundary, old-writer fencing/in-flight reconciliation, rollback and host/inference/owner/Android acceptance still require implementation and live proof. Next: independent security/source review and existing exact-head CI; preserve the live diagnostic gate rather than treating source tests as recovery.
## Continuation · reversible migration admission

Seventh source session documented here, continuing existing draft [#2162](https://github.com/www-infinity4/QuantaPhi/pull/2162) from `2ef182a045ed668287c68a88a0f2332924be0a29`, main `61f6f346f53bc978e84d6adeaa5bc40df8318668`. Preserve independent cooldown #2161. Production coordinator lease/fence/task-session ID/expiry remain null. Overall acceptance percentage and remaining sessions are unknown; migration is unfinished. Final immutable test/CI/source receipts are appended to #1907/#2110 after publishing.

Latest observed production writer [46086018199](https://github.com/www-infinity4/QuantaPhi/actions/runs/46086018199), job `140795639182`, still ended `blocked runner_operation_unavailable` at 2026-11-28T00:06:04Z. This sanitized error is not a fresh diagnosis of provider/D1 quota or invalid identity. The owner-supplied #1907 Android inventory confirms mesh/monitoring tables, no `work_tickets`/`portable_brain_state`, and `/local/health` 404. Prior synthetic Android result latency remains intermittent; the separate diagnostic copy is not an acceptance receipt. No private source/model/phone configuration has been obtained.

Mapped separate queue writers in `infinity-work-tickets`, `public-trends`, merge receipts and direct owner tools. An admission drain alone cannot establish source write exclusion. Implemented a separate default-off original-master-only begin/status/cancel boundary on the existing Brain and private operator client. Durable marker/history, replay-safe cancellation and claim transaction recheck stop new claimed work/dispatch/background entry while keeping existing result/lease handling and state. Imported active markers still block the target. Other writers and calls already executing remain outside this stage; every report explicitly denies source fence, target activation and production verification.

RED: six new regressions failed before implementation. Expanded cases cover original-master authorization versus existing sessions, restart and flag removal, claim/drain race with no new fence/D1 write, existing receipt delivery with wrong-lease rejection, export/copy persistence, replay conflicts, expired/pending work, inventory overflow/unavailability, UTF-8 pagination and the fixed-authority bounded client. Independent review reproduced UTF-16 ordering failure and wrong-action acknowledgements; both corrected. Inventory observation is separate from control mutation so it cannot prevent explicit cancellation or manufacture zero counts. Current local selections passed 135/135 Brain and 118/118 vault, independently repeated with all 12 new admission tests. Exact-head CI/source receipts remain to be recorded on the same ticket.

State: source tested / independently reviewed, 🟠 blocked for production. No feature flag, original model, credential, grant, live state, writer/origin, process, tunnel/DNS, subscription, merge or deployment changed. Next executable action: independently review and run existing exact-head CI on this same draft, then implement the common D1/KV fence and authoritative work export/rollback before any controlled live cutover.


### Codex reconciliation · PR #2162 · 2026-12-20 UTC

🟡 source_tested · 50% of integration (one session spent, 1–2 estimated remaining). Merged main 9960fb780 locally with e745ace338 and ran 4 Node test file(s) successfully. No lease claimed. Next check updated PR CI. Review, merge and release unverified.
