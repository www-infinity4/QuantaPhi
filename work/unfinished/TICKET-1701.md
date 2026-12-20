---
issue: 1701
project: "QuantaPhi viewer and edge framing security"
source_requests:
  - "Owner security request, 2026-11-05; unexpected Android pop-up/keyboard behavior has not been linked to QuantaPhi"
state: ci_passed
dot: "🟡"
progress_percent: 66
progress_basis: "4/6 milestones: source audit, regression test, bounded patch and focused/broad CI. Independent review plus live/mobile acceptance remain."
sessions_spent: 1
sessions_remaining_estimate: unknown
agent: "ChatGPT assistant — scoped source patch"
lease_id: null
lease_expires_at: null
task_session_id: null
fence: null
last_observed_at_utc: null
repo: www-infinity4/QuantaPhi
branch: security/viewer-frame-boundaries-1701
head_sha: null
pr: 1702
tests:
  - "test/viewer-external-boundaries.test.mjs passed at CI exact head fd3b668d564c4241478ac99889f18572195c2d85"
ci:
  - "Infinity viewer external boundaries success: run 42090405310"
  - "Ledger and ShopLC previous regressions corrected: runs 42090405298, 42090405161 success"
merged: false
deployed: false
live_verified: false
blocker: "Independent security review, CI and live Android/headers verification not yet established; phone itself cannot be inspected remotely"
next_action: "Obtain independent review of PR #1702 and verify live Cloudflare headers plus Android safety before promotion"
---

# TICKET-1701 · External viewer framing and permission security

Canonical issue: https://github.com/www-infinity4/QuantaPhi/issues/1701

## Source audit (2026-11-05)
- Main `index.html` loads Google Analytics and AdSense. This does not prove malicious software or an advertising-source infection. Review ad supply chain separately; avoid accidentally removing revenue without evidence.
- Existing `quanta-official-viewer.mjs` granted `clipboard-write; microphone` to an embedded third-party site, with no sandbox. The preview was opt-in and origin-pinned to `https://chatgpt.com/`.
- Cloudflare edge Worker applied framing protection to some pages, but not main QuantaPhi homepage or `website-viewer.html`.

## Proposed source changes
- Official-site iframe: `sandbox="allow-scripts allow-forms allow-same-origin"` with no top navigation, popups, downloads, mic or clipboard delegation. Retain explicit click and known provider allowlist.
- Edge Worker: `X-Frame-Options: DENY` plus `Content-Security-Policy: frame-ancestors 'none'` and `X-Content-Type-Options: nosniff` for homepage and standalone viewer; preserve intentionally embedded Bubbles subpages.
- Regression test: inspect iframe permission boundary and execute mocked Worker responses. Focused security CI succeeded at exact-head fd3b668d564c4241478ac99889f18572195c2d85; earlier regressions in ledger and strict DENY framing were corrected. Independent review and live header/mobile verification remain.

## Boundaries
- No claim about the Android device being infected, Google being responsible, actual phone remediation, global site safety, revenue/payout changes or all external content isolation.
- A dark/black screen is not effective against OS-level malware, screen capture or physical cameras. Require server-side authenticated data access, not client-side obscurity.
- Do not bypass owner APK security hold, change wallet, merge into production or grant access based solely on these source tests.


## 2026-12-03 · Owner-authorized PR reconciliation

- Session `review-wallet-media/1702-20261203`, state `source_tested` pending exact updated-head CI and independent root review; overall acceptance percentage and remaining sessions unknown.
- Reconciled the single unfinished-work INDEX conflict with main `b7e84ca5bbb2fbe3da36abfc20f0d1cef15b502c`, preserving all current rows and the existing #1701 entry. No frame, wallet, credential or Bubbles embed policy was weakened.
- Source security regressions are rerun on the reconciled tree; results recorded in the PR session comment. No coordinator lease/fence is claimed and no production deployment or real Android acceptance has been performed.
- Next executable action: independent review and exact updated-head GitHub CI, then an owner-authorized guarded source merge. Deployment/header/browser readback remains separate.

## 2026-12-03 · Homepage analytics and framing integration

- Session `resume-wallet/1702-ga4`, continuing the same owner-authorized PR. Current source started at `5de18b164ffd62e5a58c84815120afef2c2feed3`; no competing active branch writer was observed and no coordinator lease/fence is claimed.
- Hosted run `47063732203`, job `144105305697`, failed because the new framing-only CSP caused analytics admission to suppress the existing homepage click instrumentation. The existing test reproduced before repair; its assertion now also preserves DENY and `frame-ancestors 'none'`.
- Preserve the upstream header policy for analytics admission before adding the entrypoint framing restriction. Final response headers retain the framing protection, strict upstream CSP still blocks instrumentation, and private-page exclusions are unchanged.
- Focused viewer, public Bubbles embed, AdSense fallback/public files, GA4, source and suite routing tests pass 34/34 locally. Updated-head CI and independent root review remain required; no production deployment, live headers or Android acceptance claimed. Overall acceptance estimate remains unknown beyond these source milestones.
- Next action: verify exact updated-head GitHub checks and independent source review, then perform the owner-authorized guarded merge.


### Codex reconciliation · PR #1702 · 2026-12-20 UTC

🟡 source_tested · 50% of integration (one session spent, 1–2 estimated remaining). Merged main 2650e30f6 locally with 893403fceb and ran 3 Node test file(s) successfully. No lease claimed. Next check updated PR CI. Review, merge and release unverified.


### Codex reconciliation · PR #1702 · 2026-12-20 UTC

🟡 source_tested · 50% of integration (one session spent, 1–2 estimated remaining). Merged main 15d8d1ea3 locally with 27dc0a5e1f and ran 3 Node test file(s) successfully. No lease claimed. Next check updated PR CI. Review, merge and release unverified.
