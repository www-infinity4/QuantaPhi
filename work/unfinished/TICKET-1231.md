---
issue: 1231
project: "Bubbles Android APK production readiness"
source_requests:
  - "Owner: APK finish it please; 2026-11-21"
  - "Owner: consented 1-second screenshot sequences; 2026-11-22"
state: implementing
dot: "🔴"
progress_percent: unknown
progress_basis: "Issue #1231 spans multiple unfinished Android and website acceptance tracks. The 1-second screenshot-series patch passed pre-integration checks; integrated-head CI, independent review, release and physical-device acceptance remain pending."
sessions_spent: 3
sessions_remaining_estimate: unknown
agent: "Copilot coding agent"
lease_id: null
fence: null
lease_expires_at: null
task_session_id: null
last_observed_at_utc: "2026-12-03T22:44:25Z"
repo: www-infinity4/QuantaPhi
branch: fix/bubbles-one-second-screen-series-1231-20261122
source_head_sha: 8ea10c9cc2781137d6c9860d4eca7f17a5449296
integrated_main_sha: f52d6422ad69dd24e9a1f82572d5362ca13c96a6
pr: "https://github.com/www-infinity4/QuantaPhi/pull/2104"
merged: false
deployed: false
live_verified: false
blocker: "Integrated-head CI and independent privacy review/physical-device acceptance are still pending."
next_action: "Run exact-head ledger, Android/JVM, APK-build and emulator checks after reconciling current main; then inspect any failures before independent review."
---

# TICKET-1231 — Bubbles / Android native readiness

Canonical issue: https://github.com/www-infinity4/QuantaPhi/issues/1231

## Session · 2026-11-21 · APK release continuation

- **Owner request:** “APK finish it please.”
- **Existing release PR:** [#935](https://github.com/www-infinity4/QuantaPhi/pull/935), branch `bubbles/20261023-apk-059-integrated-history-mic`; original PR head `6c95824fe0e19d5e1c2969ad1417c3d224dd3c6e`, reconciled main `0e96538f4c1054c797bd1ee363eab5855a1c4b2d`.
- Main already contained the original PR's history journal, microphone arbitration, TTS retry, RecordB save protection and tests. Retain current main implementations, including newer duplicate-Record protection, fresh-chat reopening, navigation contrast and search retry behavior. Advance the original Preview5 package to versionCode 59 / 0.59.0.
- Release validation compares the compiled phone APK with the checksum-verified published Preview5 binary: package, increasing version, original signing certificate, Android 12 support and both ARM ABIs. A signer mismatch blocks artifact promotion. Preserve public metadata receipts with exact checked-out source commit and SHA-256; never export signing keys or ask the owner to uninstall.
- The emulator gate covers API 31 and 35 with distinct artifacts. Request notification permission only on API 33+. The older #935 emulator run 39877062141 failed with an unresponsive-app dialog; no successful device result is inferred.
- At that checkpoint, 13 focused Node checks and syntax checks passed. Exact-head CI, real compilation/signing, emulator results, merge and release readback remained pending.
- **Next then:** run exact-head PR CI and inspect the signed APK update receipt and Android emulator results; fix failures on the same branch, then use a guarded merge only when GitHub permits it and required evidence passes.
- Physical Moto G Pure microphone/speaker quality, Start/Stop/save, provider sign-in and authenticated cross-device history remain separate acceptance checks. Infinity Platinum hold #525 concerns a different package and is untouched.

## Session · 2026-11-22 · opt-in screenshot cadence

- **Owner request:** Explain one-second snapshots in Bubbles while reviewing YouTube recommendations and supplied private screenshots.
- **Repo and branch:** `www-infinity4/QuantaPhi` / `fix/bubbles-one-second-screen-series-1231-20261122`; draft PR https://github.com/www-infinity4/QuantaPhi/pull/2104.
- **Source read:** `android/bubbles-overlay/app/src/main/java/org/quantaphi/bubbles/ScreenCaptureService.java`, `MainActivity.java`, `VoiceCaptureCommands.java`, JVM command checks and existing Android CapturePublisher/source contracts. Before the patch, all three interval clamps required at least two seconds; user-requested one-second intervals were unsupported. Recording MP4 remains a separate 24-fps mode.
- **TDD:** `c7f6c171f580fcbfc1258a2202d3bb4fc9bc78dc` first adds a Java voice regression for one-second/30-second requests and preservation of the 60-frame limit. `4af44539b24cf7829e7c9f5194257f3e56d0a573` adds a Node source guard for all three clamp sites, the 60-frame cap, time limit and MediaProjection consent. Implementations: `f28116658e0a37491128da7ab85481819b276231` voice, `fb906b2402eec019ab5966ed166e51dbe58243ba` activity, `e690382b7b1eb44ae7e7027cbff7a1d53337fd2c` capture service.
- **Safety/privacy:** At most one saved screenshot per second as supported by ImageReader callbacks, maximum 60 snapshots per authorized session, 300-second maximum session, explicit foreground Android per-session MediaProjection consent and local phone storage. No background capture, automated uploading, video piracy, scanning other people, profile inference or wallet activity. Screenshots remain private and are not included in GitHub. Exactly one image per elapsed second is **not guaranteed** if Android supplies frames more slowly.
- **Observed pre-integration CI:** exact source/ledger checks passed at `8ea10c9cc2781137d6c9860d4eca7f17a5449296`, including Android build `45030403358`, emulator smoke `45030403323`, and ledger `45030403336`. The older ledger run `45030391970` failed because the ticket was not routed from `INDEX.md`; the later exact-head ledger run passed. None of these runs validate the newly integrated main tree.
- **Outstanding acceptance:** integrated-head Java/Node/Gradle/emulator CI, independent source/privacy review, guarded merge, signed APK installation/upgrade, and actual permissioned Android 12 one-second sequence saved to Pictures/Bubbles. None is inferred from source changes or prior CI.

## Session · 2026-12-03 · reconcile PR #2104 with current main

- **Request:** Reconcile the existing PR with main while preserving source/card behavior and newer checkpoints, resolve the `INDEX.md` and `TICKET-1231.md` conflicts semantically, and verify integrated-head CI. Reuse issue #1231 and PR #2104.
- **Verified source heads:** PR source `8ea10c9cc2781137d6c9860d4eca7f17a5449296`; current remote main `f52d6422ad69dd24e9a1f82572d5362ca13c96a6` (newer than the `cb130a4` comparison named in the request).
- **Conflict resolution:** retain the #1231/#2104 routing row and all newer main index routes. Preserve the existing #935 release continuation and append the one-second screenshot work as a distinct session; broad issue progress remains unknown rather than conflating the screenshot milestone with overall Android readiness.
- **CI observed before integration:** Android build and emulator smoke passed on the prior PR source head; the integrated tree still requires exact-head checks. The current #2104 copilot check was in progress at observation. The historical ledger failure was read in detail and was specifically the missing #1231 index route, subsequently fixed and passing.
- **Next single action:** finish and commit this merge, run focused ledger and Android/JVM regressions, then inspect integrated-head CI failures if any. Independent review, merge eligibility, deployment and real-device acceptance remain separate.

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


### Codex reconciliation · PR #2104 · 2026-12-20 UTC

🟡 source_tested · 50% of integration (one session spent, 1–2 estimated remaining). Merged main 15d8d1ea3 locally with f9f7ec18f5 and ran 2 Node test file(s) successfully. No lease claimed. Next check updated PR CI. Review, merge and release unverified.
