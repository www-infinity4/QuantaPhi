---
issue: 1841
project: "QuantaPhi creator PayPal Connect — one account, up to 500 Quick Cards"
source_requests:
  - "2026-11-07 owner PayPal merchant onboarding + Fred 500 card monetization"
state: source_tested
dot: "🔴"
progress_percent: 22
progress_basis: "22% estimated for the source draft and local tests only; exact-head CI and review, PayPal merchant authorization, platform partnership, authenticated server, money movement and live checkout are not verified."
sessions_spent: 2
sessions_remaining_estimate: unknown
agent: "Copilot source repair; no separate signed Brain lease claimed"
lease_id: null
lease_expires_at: null
fence: null
task_session_id: null
repo: www-infinity4/QuantaPhi
branch: feat/creator-paypal-studio-1841-20261107
pr: 1842
merged: false
deployed: false
live_verified: false
blocker: "Floating launcher ancestor sandbox blocks studio downloads; exact-head CI pending; PayPal sign-in, merchant eligibility, partner approval, creator consent, checkout and reconciliation absent."
next_action: "Repair and browser-test nested launcher export without broadening launcher sandbox permissions; inspect exact-head CI without bypassing maintainer approval."
---

# Ticket #1841 · PayPal creator merchant for up to 500 Quick Cards

Canonical issue: https://github.com/www-infinity4/QuantaPhi/issues/1841


## November 7, 2026 · first source stage

User wants secure PayPal Business onboarding, guided page navigation after manual sign-in, and a reusable creator monetization system. Their example is Fred attaching the same verified seller account to 500 of his owned/rights-cleared QuantaPhi cards. The direct billing sponsor program (#1315) and customer Cash Wallet (#1773) are separate.

**User-controlled browser:** a distinct TinyFish browser profile was created with target official PayPal Business signup. The setup URL was sent to the owner in the ChatGPT session. Profile cookies, credentials and callback secret were *not* committed. Sign-in/save status not yet confirmed, therefore no authenticated form automation, merchant onboarding, payout or bank linking performed.

**Source created in PR #1842:**
- `creator-paypal-studio-core.mjs`: max 500 per manifest, exact price parsing, rejects extra privileged fields/duplicates, explicitly blocks checkout.
- `creator-paypal-studio.html` and `creator-paypal-studio.js`: real Android-first pricing form, local JSON preview/copy/download, no vendor API, no bank/private data and no false merchant connected UI. The original `quick-card-builder.html` links it.
- `workers/creator-paypal/merchant-schema.sql`: **unapplied** D1 design for creator merchant connection, individual card permissions, one-use onboarding state, verified provider payment/refund event reconciliation.
- `docs/PAYPAL-CREATOR-MONETIZATION-PLAYBOOK.md`: official PayPal standalone merchant signup, first payment links/invoices, and partner-approved seller onboarding for creator platform.
- `test/creator-paypal-studio.test.mjs` and `test/creator-paypal-studio.browser.spec.mjs`: source and 360px Playwright draft/export/security specs wired to existing card-quality workflow.

**No financial side effects:** source only. No password, OTP, tax ID, PayPal token, bank number, owner or Fred merchant ID stored. No user payouts, commission splits, wallet mutations, purchased licenses, content-owner authorization or live PayPal Checkout. A seller handles their own PayPal login and payment/terms consent. Do not assume Fred owns third-party X/YouTube content rights.

**Further gates:** exact-head CI, independent code review, signed in-app creator identity, approved PayPal platform partner/Partner Referrals API, per-creator consents and status, official server-generated order/capture, rights/terms review, signed payment webhook idempotency, creator settlement reporting, Android and provider sandbox receipts, approved merge/deploy and live UI readback.

**Source links:**
https://developer.paypal.com/platforms/seller-onboarding/
https://www.paypal.com/us/business/open-business-account
https://developer.paypal.com/payment-links-buttons/create-payment-link/
https://developer.paypal.com/invoicing/about/

Status remains RED until exact-head CI and the external PayPal partner requirements are verified.

## December 3, 2026 · integration repair

- At 22:55 UTC, integrated fresh main `f52d6422ad69dd24e9a1f82572d5362ca13c96a6` in merge `79f0644ee94388a98b17b683f52801db2ff00947`, preserving both builder sections, workflow test lists and unfinished-work entries.
- CI run [42447796574](https://github.com/www-infinity4/QuantaPhi/actions/runs/42447796574) failed because the public creator studio was missing from the gateway's same-origin frame allowlist. Repair `4181c7600d3efecc89522abf046890634861c96a` adds only the exact HTML route and preserves restrictions for private pages and scripts.
- Independent review identified that the Bubbles sandbox blocked the draft download. Repair `c6f3dd2a384ef813169b05553b19bf09e758c1cc` enables downloads only for the registered studio in card mode; a browser regression verifies the actual downloaded draft and another card's unchanged sandbox. A follow-up also handles the studio's same-URL webpage mode.
- Local receipts on the integrated source: housing gate plus studio Node tests 60/60; merged interactive-card Node tests 190/190; Bubbles workspace/action, studio and gateway Node tests 33/33; creator and housing browser tests 6/6, including the embedded download. These are local results, not exact-head GitHub CI or Android device acceptance.
- **Unresolved independent review finding:** the floating launcher adds an ancestor iframe sandbox without `allow-downloads`, so its nested studio export remains blocked. The tests above do not establish launcher export; do not mark this finding resolved. A narrowly scoped solution and nested browser regression are still needed without loosening the launcher sandbox globally.
- PR #1842 remains draft; GitHub workflow runs observed on an earlier repair head required action, with no approval bypassed. Final-head CI remains pending. No merge to main, deployment, provider connection, payment or Android-device operation was performed.


### Codex reconciliation · PR #1842 · 2026-12-20 UTC

🟡 source_tested · 50% of integration (one session spent, 1–2 estimated remaining). Merged main 15d8d1ea3 locally with 3502df11ca and ran 3 Node test file(s) successfully. No lease claimed. Next check updated PR CI. Review, merge and release unverified.
