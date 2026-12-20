---
issue: 1966
project: "Apple II Infinity virtual hardware software workbench"
state: source_tested
dot: "🔵"
progress_percent: 78
progress_basis: "All 8 requested review findings repaired and regression-covered; 64/64 focused local Node tests pass. Exact-head GitHub CI, independent review, permitted merge, and separate browser/Android release acceptance remain."
sessions_spent: 7
sessions_remaining_estimate: "1–2 for exact-head CI and independent source review; merge/deployment/Android acceptance remain separately gated"
agent: "GPT Green engineer, unleased GitHub connector scoped writes"
lease_id: null
fence: null
lease_expires_at: null
task_session_id: null
last_observed_at_utc: "2026-12-03T21:51:00Z"
repo: www-infinity4/QuantaPhi
branch: feat/apple2-infinity-software-1966
head_sha: 3c90739559543faca1618153bf580a0f5d109b23
pr: "https://github.com/www-infinity4/QuantaPhi/pull/1967"
tests:
  - "64/64 local Node v22 Apple II tests pass after review repairs; exact-head GitHub CI pending."
ci:
  - "Apple II workflow run 47210945626 at source head 3c90739559543faca1618153bf580a0f5d109b23 concluded action_required with zero jobs; get_job_logs found no failed jobs. No approval bypass was used."
  - "Earlier Apple II run 44660725231 failed with a test SyntaxError; the subsequent f6bec73 head passed 58/58 remotely. This historical failure predates the current fixes."
  - "Dynamic agent run 47210251027 at pre-fix head afb4e59 is still in progress; get_job_logs found zero failed jobs. It is not an Apple II test receipt."
independent_review: "pending"
merged: false
deployed: false
live_verified: false
blocker: "Exact-head Apple II workflow is action_required with zero jobs; no approval bypass. Independent source review and separate production/Android acceptance remain."
next_action: "Wait for permitted execution of Apple II workflow run 47210945626 on source head 3c90739; then verify the result and independent review"
---

# Apple II Infinity · software-only workstation · #1966

- Canonical issue: https://github.com/www-infinity4/QuantaPhi/issues/1966
- Owner request: drop Apple II physical hardware; emulate hardware components as software programs
- Repository: `www-infinity4/QuantaPhi`
- Branch: `feat/apple2-infinity-software-1966`; baseline head: `ff6a3242bcdbd75ba15511d9a3d846dda1a6631e`
- Work session: APPLE2-INF-1966-S1 · 2026-11-19T00:08:34.125Z
- State: `source_tested` locally; remote CI/review/merge/deploy unverified
- Dot: 🟡 YELLOW · estimated progress 35% toward prototype release and acceptance
- Evidence: 8/8 local focused Node tests passed before staging; exact-head GitHub CI not yet observed
- Implemented: virtual 6502 subset, slot registers, Apple bus/RAM, text/video mapping, FPGA control/IRQ/DMA/logic, CM5 computation and sparse RAM, ADC/DAC, offline networking stub, Android-readable browser controls
- Known limitations: not a full 6502/Apple IIe MMU/ROM/disk/video emulator; virtual clock is not wall-clock speed; DMA is a protected synchronous copy model
- Sessions spent: 1; sessions remaining estimate: unknown (at least review, CI, live/Android acceptance)
- Lease: none claimed or implied by chat, no independent process or runner identity
- Blockers: independent review, exact-head CI, permission-gated merge, real browser/Android tests, deployment
- Next executable action: check PR exact-head CI and independent review; repair failures on this branch before any merge or publication
- Release truth: source staged only; no hardware, customer accounts, remote system or production deployment touched

## APPLE2-INF-1966-S2 · source extension

- RED: seven new regression tests failed before CPU implementation; all were fixed in GREEN, 20/20 focused tests pass after I/O-store correction.
- Implemented: all 151 documented NMOS 6502 instruction decode/execute paths, stack, IRQ/NMI/BRK/RTI vectors, indexed and indirect addressing, binary and BCD arithmetic, relative branches with page-crossing estimates; demo-only BRK stop remains opt-in.
- Added browser hex input (max 4096 bytes), single-step, bounded 2000-instruction run, CPU/stack/flag readouts and error messages, no network/API calls.
- Safety: bounded sparse memory blocks, atomic bounds check, user-supplied ROM loader without any bundled Apple ROM, store instructions do not spuriously read their destination.
- Test evidence: 20/20 local Node v22 passing; HTML IDs unique; inline module parses with node --check. Playwright browser launch was blocked by environment policy (ERR_BLOCKED_BY_ADMINISTRATOR), so browser visuals/Android are not verified.
- No independent reviewer approval or merge/deploy authority inferred from user continuation; branch only.
- Next action: exact-head CI and independent review. No production/Android receipts.

## APPLE2-INF-1966-S3 · IIe MMU and 80-column software video

- Built auxiliary 64 KiB RAM alongside main RAM, with independent RAMRD/RAMWRT, ALTZP overrides for zero page/stack, 80STORE+PAGE2/HIRES priority, write-only C00X bank controls and C05X read/write display switching.
- Text rendering supports 40/80 columns, two 40-column text pages and alternating auxiliary/main banks for even/odd 80-column characters. Status registers expose bit 7 only. Not a full IIe firmware, language card or raster display.
- Browser controls for columns, text page and 80STORE use the virtual I/O addresses, not DOM-only mock values.
- TDD: seven new bank/video tests initially failed, then passed after implementation; one new browser-controls contract test failed RED, then passed; an end-to-end 6502-to-auxiliary-text test passed. 29/29 local Node 22 tests pass.
- Chromium localhost smoke blocked with ERR_BLOCKED_BY_ADMINISTRATOR, no browser execution claim. Exact-head GitHub Actions and independent PR review must be checked separately.
- Sources: https://github.com/frozen-signal/Apple_IIe_MMU_IOU/blob/master/Documentation/Understanding_IOU_MMU/mmu-soft-switches.md ; https://github-wiki-see.page/m/mikedaley/web-a2e/wiki/Memory-System
- No lease claimed; no merge, site deployment, physical Android acceptance or Apple ROM distribution.
- Next action: verify exact-head CI, secure independent code review and obey approved merge/deploy gates.

## APPLE2-INF-1966-S4 · Language Card + main reconciliation

- Verified prior PR head f72fee92610201ac4848a567670f518eaa3cec7d: seven GitHub workflows successful, no independent reviews, new main acfd3c9aac055a9fd8c960851885e1da324e37f0 caused a dirty PR.
- RED: 9 additional language-card behavior tests failed before implementation. GREEN: 38/38 focused Node v22 tests locally passed after implementing two D000 4KiB switchable banks, shared E000 8KiB high memory and separate main/aux banks controlled by ALTZP. C080-C08F switch accesses, double-odd-read prewrite, ROM write-through and C011/C012 status are modeled. All 151 documented 6502 opcode dispatches remain tested.
- Browser controls now select LC bank and protected/ROM-read/write-through modes, using virtual memory-mapped I/O. Physical timing, ROM licensing and disk boot still unimplemented.
- Main reconciliation preserves three current main-only index updates (HypeStat #1974; X Spaces #1284; X intake #1210), plus Apple II ticket; overlaying branch-owned files into main tree on a two-parent merge commit. New exact-head CI and independent review required before source merge.
- Verification receipts: local 38/38 Node checks only prior to GitHub push; no production, Android or genuine browser readback; no authenticated runner lease claimed.
- Next action: inspect new exact-head CI, resolve failures and seek independent review; no release assertion.

## APPLE2-INF-1966-S5 · Disk II software controller

- Implemented separate disk2.mjs controller: virtual slot 6 C0E0-C0EF motor/phase/drive/Q6/Q7 soft switches, two independent nibble images, 35 tracks x 6656 nibbles, optional owner-supplied 256-byte slot ROM at C600-C6FF, read-only default and explicit image export.
- Browser workbench mounts local 232,960-byte .nib files without network, controls drive/motor/read/eject, allows user-supplied authorized ROM. Unlicensed firmware and other disk formats not bundled.
- Regression TDD: new disk test suite initially failed without component; nine tests now pass alongside 38 existing, total 48/48 local Node 22.
- This is an instruction-level byte-nibble stream model, not the real Disk II P6 logic state sequencer or certified DOS boot; raw DSK/WOZ and accurate flux/timing still pending.
- Prior PR head 7dcb8f0 passed 7 remote workflows; new source commit and its exact-head CI/independent approval pending. No merge, deployment, or Android acceptance claimed.
- Reviewer gate: no recorded independent review. Next action: exact-head Actions test and independent review.
- S5 regression follow-up: custom 6502 program loading no longer creates a fresh virtual machine, preserving mounted drive data and user ROM. Added red→green UI contract test, now 48/48 local tests. Actual GitHub exact-head CI must be rechecked.

## APPLE2-INF-1966-S6 · DOS/ProDOS logical disk import

- Existing PR #1967, prior exact head d33409c, prior seven CI successes, no independent reviews, repository instructions re-read; no new issue.
- Source commit: e6570ac2a7171335f959887eb83d8f448e812056 adds original 6-and-2 343-nibble GCR sector encoder/decoder, full 35×16-sector DOS and ProDOS mapping into 35×6,656-byte NIB tracks, 4-and-4 address prologues, checksums, strict validation.
- Browser file selection now accepts local .nib/.dsk/.do/.po with strict byte lengths and explicit DOS vs ProDOS sector mapping; conversion stays offline and mounting uses the existing Disk II controller. Disk export always .nib, preserving source files. No Apple ROMs or disk images bundled.
- TDD: new tests first failed with missing module. 58/58 local Node v22 tests pass after implementation (48 prior + 10 GCR/round-trip/integration checks). New exact-head CI/review pending at checkpoint creation.
- Out of scope: bit-accurate P6 logic sequencer, 13-sector/WOZ/copy protection, guaranteed OS boot, production or Android verified release.
- Next action: check exact-head CI for final checkpoint commit, independently review PR, then merge only after required gates.

## APPLE2-INF-1966-S7 · requested review repairs

- Session observed: 2026-12-03T21:49:29Z. Reused issue #1966 and PR #1967; branch `feat/apple2-infinity-software-1966`; starting committed head `afb4e591831c851e154aca552a8ddbff0f36b17b`. Source fix commit: `3c90739559543faca1618153bf580a0f5d109b23`. No lease claimed; no merge or deployment attempted.
- Repaired all eight requested findings: 40-column 80STORE/PAGE2 video fetch/write stays in main RAM; odd language-card writes preserve an enabled latch while cancelling prewrite; writes to `$C010` clear the keyboard strobe; NMOS decimal ADC handles `$79+$00+C`, `$90+$01`, and binary-Z/adjusted-NV semantics; DMA restores temporary program bytes; disk mount captures VM/drive/write permissions before awaiting and rejects a replaced VM; NIB conversion handles circular track-boundary prologues/data.
- Reference review: web-a2e video documentation says 80STORE makes PAGE2 select auxiliary memory while ignoring PAGE2 for 40-column display-page selection; Epple-II NMOS CPU source was checked against the review's low-digit-correction flag rule.
- Focused regression tests added for all eight findings, including branch-visible N/V flags and 35 rotated full-track round trips. `node --test test/apple2-infinity.test.mjs test/apple2-disk2.test.mjs test/apple2-sector-image.test.mjs`: 64/64 pass on Node v22.23.5. `node --check` on the three changed modules and `git diff --check` pass.
- GitHub Actions was checked as required: exact source-head Apple II workflow 47210945626 concluded `action_required` with zero jobs; `get_job_logs` found no failed jobs. The earlier dynamic run 47210251027 is still in progress at the starting head with zero failed jobs. Neither is a test receipt; no approval gate was bypassed.
- UI behavior received source-level regression coverage only; no genuine browser, physical hardware/sensor, Android, production deployment, or live-site acceptance is claimed. Prototype remains instruction-level, not cycle-accurate.
- Progress estimate: 78%; all 8/8 requested source fixes and local regression checks are complete, while exact-head CI, independent review, and all merge/release acceptance gates remain.
- Next single action: wait for permitted execution of run 47210945626, then verify its result without bypassing branch protection.


### Codex reconciliation · PR #1967 · 2026-12-20 UTC

🟡 source_tested · 50% of integration (one session spent, 1–2 estimated remaining). Merged main 2650e30f6 locally with 94538a4aa0 and ran 4 Node test file(s) successfully. No lease claimed. Next check updated PR CI. Review, merge and release unverified.


### Codex reconciliation · PR #1967 · 2026-12-20 UTC

🟡 source_tested · 50% of integration (one session spent, 1–2 estimated remaining). Merged main 15d8d1ea3 locally with 3b74dbcbc0 and ran 4 Node test file(s) successfully. No lease claimed. Next check updated PR CI. Review, merge and release unverified.
