---
issue: 1231
project: "Bubbles Android APK production readiness"
source_requests: ["Owner: APK finish it please; 2026-11-21"]
state: source_tested
dot: "🟡"
progress_percent: unknown
progress_basis: "Source reconciled; 13 focused APK tests passed; real signed build, emulator, release and physical-device acceptance pending."
sessions_spent: 1
sessions_remaining_estimate: unknown
agent: "GPT builder with independent Pink source review"
lease_id: null
fence: null
lease_expires_at: null
task_session_id: null
last_observed_at_utc: "2026-11-21T11:39:00Z"
repo: www-infinity4/QuantaPhi
branch: bubbles/20261023-apk-059-integrated-history-mic
head_sha: c8e594e3ddf4ddecfa5bc300aec3136ec2dfde9b
pr: "https://github.com/www-infinity4/QuantaPhi/pull/935"
merged: false
deployed: false
live_verified: false
blocker: "Exact-head Android build, signer continuity and emulator results pending"
next_action: "Verify exact-head APK build, signer compatibility and API31/API35 emulator results on PR #935"
---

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

## 2026-12-03 PR #789 cross-device history continuation

Owner-directed follow-up from PR comment [7371771626](https://github.com/www-infinity4/QuantaPhi/pull/789#issuecomment-7371771626) remains on the existing PR #789 branch; no new ticket or release authorization was created. Current pushed fix is `9f2c8f779f67e33b99a10d7f2fc9707cf39f8b6a`, based on `6ed174aeb414c26e22ca4d7ec2f615d7d7728292`, which includes the main reconciliation merge `6285914b96b06db0f523febc42c5517c1279b5d2`. The fix prevents automatic upload of local threads whose owner cannot be established: the owner explicitly imports one selected thread, uploads remain bounded to 10-message batches and pinned to the current bearer, and the success receipt requires `sessions-get` readback matching message IDs, roles and text. Unapproved owner-context requests are retrieval-only, approvals expire on token rotation, and pending memory writes are restricted to approved thread IDs. No private transcript was exported.

Local validation of the current source commit `9f2c8f7`: 145 targeted Node tests pass, including SQLite Synapse ownership/idempotency and history import/backfill regressions; the Android JVM speech-audience gate and JavaScript syntax/whitespace checks pass. Independent read-only review found no significant remaining issues after catching and closing the archive-write, token-rotation, and in-flight-save findings. Stale active threads expose explicit re-import, and import status is a polite live region with focus restored after the button is hidden. Current-head Android overlay APK run `47067393242` and Oracle Synapse/session run `47067393476` are both `action_required`, each with zero jobs started and no failed-job logs. This is not green CI evidence. The earlier local Android Gradle build remains blocked resolving Android Gradle Plugin 8.9.2. The two separate pet-speech review threads remain open. No APK installation, production deployment, or real device-to-website history round-trip is verified.

Next action: inspect exact-head checks for `9f2c8f7` after any required workflow authorization. Keep PR #789 and this checkpoint open until required CI and owner-accepted device history verification are separately evidenced; preserve all branch, security, and release gates.


### Codex reconciliation · PR #789 · 2026-12-20 UTC

🟡 source_tested · 50% of integration (one session spent, 1–2 estimated remaining). Merged main 2650e30f6 locally with ddfeff25cf and ran 4 Node test file(s) successfully. No lease claimed. Next check updated PR CI. Review, merge and release unverified.
