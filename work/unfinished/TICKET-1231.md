---
issue: 1231
project: "Bubbles shared composer: 16 images, 20 videos, uncapped text entry"
source_requests: ["Owner chat request, 2026-11-21"]
state: review_pending
dot: "🔵"
progress_percent: 60
progress_basis: "Estimated scoped milestone: source and focused regressions complete; approval-gated exact-head CI, release, live browser and physical Android outstanding. Parent readiness issue remains open."
sessions_spent: 3
sessions_remaining_estimate: "1–2 for this subset"
agent: "Codex GPT Brain; independent Pink source and regression review"
lease_id: null
lease_expires_at: null
task_session_id: null
fence: null
last_observed_at_utc: "2026-12-03T08:20:00Z"
repo: www-infinity4/QuantaPhi
branch: fix/bubbles-media-composer-1231
head_sha: d6b2cc0d393ae368206127ae3eb75a3012806bee
pr: 2033
tests: ["59 focused Node regressions passed", "115 related Bubbles contracts passed", "127 targeted merge regressions passed", "218 current focused Node regressions passed; browser execution unavailable locally"]
ci: ["Merge-head browser workflow 47065030056 action_required; not passed"]
merged: false
deployed: false
live_verified: false
blocker: "Exact-head GitHub Actions require approval; local browser test lacks Playwright; physical Android acceptance remains outstanding."
next_action: "After Actions approval, inspect exact-head Android and browser results, including the 36-file mixed-batch test."
---

This checkpoint covers the November 21 composer request under existing [readiness issue #1231](https://github.com/www-infinity4/QuantaPhi/issues/1231). It does not replace the broader website/APK, identity, voice or Brain acceptance work in that issue. No authenticated coordinator lease was issued to this interactive session; none is claimed.

## December 3 review-fix session

PR #2033 was merged with refreshed `main` `cb130a474eb5a0d32096d89df1d4a5cac7d5ed66` in two-parent commit `d6b2cc0d393ae368206127ae3eb75a3012806bee`; this is a branch merge, not a PR merge. Preserve both the composer and APK release checkpoints below. Source fixes preserve complete local recovery turns, keep native snapshots within the existing UTF-8 journal bound, send a single long request with separately bounded conversation/customization/screen context, and retain the full request during tool synthesis and fallback. Three initial regressions failed before the fix. Independent review additionally identified recent-context displacement, multibyte journal overflow, and excessive JSON escaping; each received a focused regression. Messages whose JSON encoding exceeds the existing body limit are rejected clearly with the draft retained, even below 32,000 characters.

Syntax checks and 218 focused tests passed locally after the fixes. The existing browser test could not start because Playwright is absent; the workflow's pinned Playwright version has an advisory affecting browser downloads, so it was not installed here. Merge-head [browser run 47065030056](https://github.com/www-infinity4/QuantaPhi/actions/runs/47065030056) requires approval and has no job logs; it is not a pass. Exact final-head CI, signed APK, merge, deployment, live browser and physical Android acceptance remain separate, outstanding receipts.

## December 3 merge-conflict session

PR #2033 head `6b00b3deeef1102f55aca93deb4db824bed9565e` was reconciled with `main` `c2968c6c2f28fb5afba79063c5c927baa6f3fa40`. The nine conflicts were cache revisions in four entry points and five contract tests; the combined script uses a new shared revision. Its syntax check and 127 targeted Node regressions passed locally. The prior-head Android workflow [run 44900813718](https://github.com/www-infinity4/QuantaPhi/actions/runs/44900813718) failed browser subtests. The merge commit, its CI, deployment and real-device acceptance are separate receipts; none is presumed by this checkpoint.

## Scoped behavior

- The existing composer accepts 16 JPEG/PNG/WebP images and 20 MP4/WebM/MOV videos together, including repeated selections. Overflow leaves the existing batch available.
- Images keep the existing 8 MB local bound. Videos keep a 100 MB per-file bound. Clips remain on the device; the existing vision adapter reads three sampled JPEG frames per ordinary clip. Labels explicitly exclude audio transcription and full-motion review. Unsupported codecs fail visibly and retain the batch.
- Text entry has no `maxlength`. The current service processes up to 32,000 characters in a turn, subject also to its existing JSON body limit; oversized text is rejected visibly with the full draft retained. Long text is sent once, not duplicated in the request envelope. Failed sends restore the cleared draft without replacing newer typing or another conversation.
- Device chat reloads preserve full text. When cloud history contains a bounded exact prefix of the same verified turn ID, reopening keeps the longer local copy. Cloud memory remains bounded; full cross-device long-text recovery is not claimed.
- Video-only drafts participate in History, new-chat and update guards. No source media bytes are persisted. Android SAF returns the selected URI array; JSON history selection stays single-file. APK source version advances to 0.59.0 (59), retaining the existing package/signing workflow.
- Four first-party chat loaders use the new shared source revision.

## Verification and remaining work

Two new source/vision regressions failed against the old four-image/2,500-character implementation before the fix. The focused suite now passes 59 tests; a separate related-contract suite passes 115. Independent Pink review identified and prompted fixes for pre-media video routing, cloud prefix replacement and duplicated long-text payloads. Added real browser tests for 16 images plus 20 clips (76 successful vision calls), overflow, failed analysis retry, uncapped 100,004-character entry, long-text failure recovery, video-only New chat cancellation and removal. Those browser tests have not yet executed successfully here: Chromium could not create its singleton socket in the local environment. CI and production acceptance must supply their own receipts.

Next: inspect exact-head PR tests and Android build/browser results; repair actual failures; merge only if GitHub permits and checks pass. Verify Pages and Bubbles tools Worker deployments separately, then inspect the live composer. A published preview APK is not evidence that a phone installed it or that physical Android video decoding passed. Keep #1231 open for remaining readiness work.

## PR CI follow-up

[PR #2033](https://github.com/www-infinity4/QuantaPhi/pull/2033) publishes the locally tested source tree `1a1add837370637b1af16e76fc40104286254089`. The first exact-head pass exposed stale asset-revision assertions, an APK version assertion, a clear-composer source assertion and a missing canonical issue hyperlink in this checkpoint. These assertions/links are updated without weakening the behaviors they check; 86 targeted correction tests passed. The semantic tools source/deployment-check workflow passed on the initial head; this PR run did not deploy production. Full mixed-batch browser execution and release are still pending.
# Bubbles Android readiness — canonical issue #1231

Canonical issue: https://github.com/www-infinity4/QuantaPhi/issues/1231

- Owner request: “APK finish it please”, 2026-11-21.
- Existing release PR: [#935](https://github.com/www-infinity4/QuantaPhi/pull/935), branch `bubbles/20261023-apk-059-integrated-history-mic`.
- Original PR head: `6c95824fe0e19d5e1c2969ad1417c3d224dd3c6e`; reconciled main: `0e96538f4c1054c797bd1ee363eab5855a1c4b2d`.
- Agent: GPT builder; state `source_tested`; dot 🟡; overall progress unknown.
- Sessions: one documented release-continuation session; historical session count and remaining effort unknown.
- Coordinator lease: not claimed; lease ID, fence, expiry and claimed task/session identity are null.

## 2026-11-21 release continuation

Main already contains the original PR's history journal, microphone arbitration, TTS retry, RecordB save protection and tests. Retain current main implementations, including newer duplicate-Record protection, fresh-chat reopening, navigation contrast and search retry behavior. Advance the original Preview5 package to versionCode 59 / 0.59.0.

New release validation compares the compiled phone APK with the checksum-verified published Preview5 binary: package, increasing version, original signing certificate, Android 12 support and both ARM ABIs. A signer mismatch blocks artifact promotion. Preserve public metadata receipts with exact checked-out source commit and SHA-256; never export signing keys or ask the owner to uninstall.

The existing emulator gate now covers API 31 and 35 with distinct artifacts. Request notification permission only on API 33+. The older #935 emulator run 39877062141 failed with an unresponsive-app dialog; no successful device result is inferred from that run.

Evidence: version-specific parity test failed against the stale 58 assertion after the version advance; new upgrade validation initially failed before implementation. All 13 focused Node checks now pass. Bash and Node syntax checks pass. Independent read-only source review confirmed preservation of current fixes and identified the missing signer-continuity gate. Exact-head CI, real compilation/signing, emulator results, merge and release readback remain pending at this checkpoint.

Next single executable action: run exact-head PR CI and inspect the signed APK update receipt and Android emulator results; fix failures on this same branch, then use a guarded merge only when GitHub permits it and required evidence passes.

Physical Moto G Pure microphone/speaker quality, Start/Stop/save, provider sign-in and authenticated cross-device history remain separate acceptance checks. This ticket stays open. Infinity Platinum hold #525 concerns a different package and is untouched.

### 2026-12-13 · #1231 · readiness greeting
🟡 Shared web and Android chat response, estimated 70% for this slice. One session spent, one acceptance session remaining. Codex on fix/owner-pair-intent from b5996624, no coordinator lease claimed. Current greetings bypass historical task inference and check ticket read access only. 32 focused tests passed including simulated voice, expired and offline paths. Local Chromium executable absent, browser test pending CI. Next verify the browser test and the actual Android spoken response after Pages deployment. No native package change or physical acceptance claimed.

### 2026-12-13 · #1231 · Android session continuity
🟡 Codex, fix/phone-session from 368e0dd7. One session spent, one device acceptance session remaining. Estimated 70% of this slice. Preview 0.66 adds opt-in Chrome launch using the website session and allows the existing StarQuest sign-in form to render in the floating profile before reopening the native bridge. Browser and WebView have independent grants. No credentials in GitHub. No coordinator lease claimed. Next verify the Android upgrade, followed by a signed-in reopen on a phone. CI and real-device receipts pending.

### 2026-12-13 · #1231 · readable floating chat
🟡 Codex on fix/chat-first from 4850fe5c, preview 0.67. One session spent, one physical acceptance session remaining. Estimated 70% for this slice. Moved connections and RecordB into Options, combined the menus and composer controls and removed duplicate footer buttons. No coordinator lease claimed. Next verify the narrow Chromium transcript, emulator launches and upgrade, then inspect a physical phone with its keyboard open.

### 2026-12-13 · #1231 · Android activity layout
🟡 Codex on fix/phone-feedback from bfa1941. One session spent, one phone acceptance session remaining. Estimated 75% for this slice. The native menu contains a shared receipts section for the live status and activity modules. Browser regression now loads both modules and checks the pending request text. Next verify the signed Android build and check a short message on the phone. No coordinator lease claimed.

### 2026-12-14 · #1231 · short chat acceptance
🟡 Codex, fix/chat-delivery from c95e8f2. One session spent, one physical check remaining, estimated 75% for this slice. Preview 0.69.0 responds to standalone greetings locally. Model failures remain in the transcript without duplicating the error above the keyboard. Next verify the short viewport after a simulated 429 and the signed upgrade. Physical Android and general inference remain separate checks. No coordinator lease claimed.

### 2026-12-17 11:03 UTC · Codex · keyboard and repository intent
🟡 Pending review, 70% estimated for this slice. One session spent, 1–2 remaining.
QuantaPhi fix/keyboard-resolver-1231 based on 90696ea. No coordinator lease issued.
Reproduced clipping at 320×260 in nativeOverlay. After limiting status height and reserving composer space, scripts/keyboard-fit.py passed four sizes with unsent text preserved. Added API 30+ overlay IME padding and activity resize. Direct GitHub suite passed 30 checks, including implicit repair verbs and explicit repository names. Server creation validation retained.
Next confirm Android CI and test the floating keyboard with a physical device. No deployment or device acceptance claimed.

### 2026-12-18 06:05 UTC · Codex · Bubbles media tools
🟡 Pending review, estimated 65% of the media slice, one session spent and 1–2 remaining.
feat/mall-media-993 from 4d720ff. No coordinator lease issued.
Owner reports keyboard repair complete. Added Bubbles links to Mine-Sweeper and Cloud Record.
Offline Chromium at 320/360/393 verified photo re-encoding, opt-in reader failure, local save,
timeline seek, fake mic capture, deduplication and encrypted backup round trip including wrong password.
Next verify Android file selection, screen capture support and cloud drive export. No unattended capture,
automatic upload or GitHub media storage. Device-specific results pending.
## 2026-12-18 09:36 UTC · staging/apk71 · a26005d
Yellow 60%, one session spent, one estimated remaining. #kivxg2. Footer, ambient guard and consent source checks passed. Next verify Android build and phone with owner connected, hidden wake, revoke and playback. No lease or release.


### Codex reconciliation · PR #2033 · 2026-12-20 UTC

🟡 source_tested · 50% of integration (one session spent, 1–2 estimated remaining). Merged main 9960fb780 locally with 370575b071 and ran 11 Node test file(s) successfully. No lease claimed. Next check updated PR CI. Review, merge and release unverified.
