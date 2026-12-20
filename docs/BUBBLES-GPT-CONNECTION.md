# Reusable GPT connection to Bubbles

## Signed cloud-browser check

The same signed runner can send `{"operation":"browser_check"}` while both
existing five-day grants remain active. This opens a new disposable Cloudflare
Chrome session at the fixed public `/browser-check` page, invokes Bubbles' CDP
click adapter on **Run browser check**, reads the changed visible text, and
closes only that test session. The receipt must confirm before/after observation
and cleanup. A click command being accepted is insufficient.

This operation accepts no URL, session, owner token or label. It cannot open an
owner page, reuse an owner's logged-in browser, or renew either grant. A run's
receipt is deduplicated and expires in four minutes. A following signed
`assist` turn receives the minimal same-run browser evidence, letting the
conversation explain the executor's actual result without receiving credentials.
Production deployment and a real signed browser-check receipt are required;
source tests alone do not establish browser execution.

Use the signed **server conversation** route for conversational acceptance tests.
Do not use the old browser-polled `submit` operation when the purpose is to talk
to Bubbles without an open owner chat.

## Route

`POST https://bubbles-cloud-browser.marvaseater.workers.dev/v1/browser/chatgpt/runner`

Authentication is the existing short-lived GitHub OIDC identity from
`www-infinity4/Moltnook/.github/workflows/bubbles-owner-message.yml` on `main`,
audience `bubbles-owner-message-bridge`. No permanent GPT key is embedded in code.
Both existing five-day grants must be active. The route cannot renew them.

Send `{"operation":"assist","text":"a non-sensitive test question","turn":0}`.
The authenticated server request stays open while Bubbles answers, with a
90-second gateway deadline. The signed runner uses a 120-second request deadline.
It does not depend on request `waitUntil`, an alarm, or an open browser. The
result is saved before returning the server job receipt. Poll using
`{"operation":"result","turn":0}`. The verified GitHub run fixes the result
namespace; another run cannot read it. Turns 0–9 are supported, each independent.
Results expire after four minutes. Retries preserve the question and expiry and
do not execute twice; a conflicting replacement returns 409.

The result includes `output`, the actual tool/status receipt and source URLs.
`state: complete` means a Bubbles response was delivered; the tool receipt still
determines whether the requested action succeeded. A model answer is not an
execution receipt. Record actual failures and partial answers.

## Instructions for future GPT sessions

1. Read this file and the current Moltnook message workflow.
2. Use the existing signed `assist`/`result` route. Do not request a replacement
   wallet, copy browser cookies, invent a bearer key, or renew owner approval.
3. Run non-sensitive synthetic conversational tests through the configured
   Moltnook workflow. A workflow dispatch is supported; if the current connector
   cannot dispatch, a reviewed change to that workflow triggers its push event.
4. Read the workflow's actual result receipt and compare the answer with every
   part of the question. Never treat accepted/working as an answer.
5. Keep test prompts and public logs free of private data. This route sends only
   its submitted question to the public Bubbles gateway and has no owner archive,
   wallet credential, physical Android control, or GitHub write authorization.
6. For owner-only work retain the existing verified owner adapters. Server chat
   connectivity does not prove APK/web sync or authorize a privileged action.

## Deployment and rollback

Stage the exact reviewed QuantaPhi commit using Moltnook's existing
`bubbles-cloud-browser-stage.yml` and its matching verifier source pin. Preserve
all existing binding identities and traffic during staging. The sole added binding
is `TOOLS`, a service connection to the existing public `bubbles-tools` gateway;
it contains no owner credential. Promote only the
verified candidate using `bubbles-approval-release.yml`, checking source pin,
equality of all existing bindings, the exact added `TOOLS` service, and production readback. Rollback promotes the recorded prior
version. Consent records remain in the existing Durable Object.

## Transport storage repair — #1907 / #2174

On 2026-12-05 UTC, a new isolated expired diagnostic insert against the original
bridge database failed with provider code 7500, `Exceeded maximum DB size`.
Its exact row count was zero before and after. Existing table/schema reads
succeeded. This is a native storage refusal, not evidence of a missing TOOLS
binding, failed local Brain recovery, or a model quota problem.

`SIGNED_ASSIST_STORAGE=consent-sqlite-v1` stores **new signed public conversation
runs** in a separate `signed_public_assist` SQL table inside the existing
SQLite-backed `CONSENT` object. It adds no account, credential, binding or
namespace. Original D1 data, consent KV records, browser sessions, owner/session
keys, wallet identities and the BRAIN/TOOLS/BRIDGE_DB/CONSENT identities remain.
The original database is checked read-only before assigning a new run. Any old
turn in that database blocks a native assignment; no historical record moves.
The native SQL allowlist accepts only the transport's fixed statements for that
same run's ten turns. Both existing grants and the permanent storage assignment
are checked in the same Durable Object transaction as each SQL operation.
Model requests still use the existing TOOLS binding and unchanged public scope.

Do not roll back to an unfenced old Worker after admitting a native run. Keep
this fenced code and original CONSENT object; a configuration rollback blocks
assigned native runs from execution in original storage. Never delete/reset
assignments, clear completed/working turns, renew grants, or retry an ambiguous
write against a different authority. Drain old in-flight requests and verify no
active original signed execution before promotion. Verify the deployed source
commit, all binding identities, unsigned denial, then rerun the existing failed
signed acceptance job and inspect real assist/result receipts. Passing fixture
tests and the public health marker are not live acceptance.

Transport failures now return fixed diagnostic codes and phases; no exception
text, stack, SQL payload, token, session key or wallet identity is emitted.

For the separately staged legacy signed-storage canary in #2174, the existing consent Durable
Object also permanently assigns each signed run to the original authority or
the exact canary account/database. A missing, conflicting or unavailable
assignment blocks both paths; changing or removing the selection retires an
assigned canary run rather than falling back. Assignments must not be deleted
or reset. Before any authorized activation, drain all old Worker versions and
in-flight requests that do not enforce this fence, verify the original binding
and consent object identities, and verify that the selected run has no prior
turns in either store. Also verify that no unfenced canary run was ever admitted;
otherwise this source alone cannot reconstruct its assignment and activation
must remain blocked until an independently enforced retirement fence exists.
A rollback to a Worker version that ignores the fence,
or replacement/restoration of the consent object, can defeat it and is not
safe without an independently enforced retirement fence. Configuration-only
rollback must keep this fenced code and its original consent object active.
The source change alone is not authorization or evidence of any release.

The public `/health` marker is `serverConversation: signed-server-v2`.
That marker alone is not a completed connection test. Require a real signed
`assist` followed by a `result` containing a Bubbles answer.

Source tests: `node --test test/bubbles-server-assist.test.mjs
test/bubbles-runner-bridge.test.mjs test/bubbles-chatgpt-bridge.test.mjs`.

Deployment and live acceptance must be recorded separately from passing source
tests; do not claim this route is live from the presence of this document.

## Verified live connection — 2026-10-21 UTC

- QuantaPhi implementation and instructions merged through PRs #839–#843.
- Active Worker version: `4b56c269-1177-4053-91ae-8785efaf9319`, source
  `3924fd07371c4b18e8d113f33327f030c4612f4d`. Moltnook release run
  `39557230601` promoted it and verified binding preservation/readback.
- Moltnook signed conversation run `39557247327`, job `119079781933`,
  completed successfully: three questions, zero transport failures.
- Actual results: Lovilia weather with observation time (`weather.current`),
  a local recording-app plan (`oracle.chat`), and hydrogen research sources
  distinguished from full papers (`web.search`). The answers were inspected.
- This establishes the signed server conversation path without an open owner
  browser. It does not establish APK synchronization or physical phone access.
- Source verification: 35 focused tests and all 12 PR checks passed.

Future GPT sessions should begin with this route and inspect current workflow
results rather than repeat the failed browser-polled queue setup. Existing
consent expiry/revocation remains authoritative.
