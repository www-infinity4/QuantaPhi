---
issue: 1790
project: "Developer carousel — scalable source-backed building cards"
state: blocked
dot: "🟠"
progress_percent: 33
progress_basis: "Media Star follow-up estimate: 2 of 6 milestones (frontend draft and local focused checks); independent review repairs, exact-head CI, backend/payment verification, and live acceptance remain"
sessions_spent: 7
sessions_remaining_estimate: unknown
agent: "GPT · Red source review, Green implementation, Pink CI review, Black release verification pending"
lease_id: null
lease_expires_at: null
task_session_id: null
fence: null
repo: www-infinity4/QuantaPhi
branch: feat/media-star-creator-ledger-choices-20261107
head_sha: d07745302c0bd359bdce33d230386ee27d79d0fb (source merge before this checkpoint; exact-head CI pending)
last_observed_at_utc: "2026-12-03"
pr: "https://github.com/www-infinity4/QuantaPhi/pull/1822 (current draft); #1814 (earlier merged)"
tests: "Local at d077453: Media Star workflow 22/22, artist-radio workflow 16/16, Developer carousel source workflow 23/23; GitHub workflow runs action_required. No live browser or wallet acceptance."
merged: false
deployed: false
live_verified: false
blocker: "Independent review found paid-source URL exposure and claim/playback defects; current #1822 remains draft and exact-head CI needs action. D1 PR #130, issuer funding/identity, curator entitlement, moderation and Android/live deployment remain unverified."
next_action: "Repair and regression-test paid-source navigation exposure in #1822, then address the remaining independent review findings before merge."
---
## November 7 — thousands-scale Developer Library expansion (PR #1814)

- Owner expanded original #1790 scope: discover thousands of genuine GitHub/web development options for profiles, buttons, carousels, Power Chains, Quick Cards, design and site integration. Visitors may work on local safe previews and ask Bubbles for help, but cannot post arbitrary code or unsafe images onto the public site.
- 24 topical GitHub Search API categories, 40 results per page up to provider's 1,000-result per-query limit; only actual fetched/approved metadata becomes an interactive source card.
- Nine selected official Google/web.dev/Firebase/Android/Maps documentation entries and original idea-workshop in the same picture-first carousel; original five builders and draft state preserved.
- In-card proposal editor: compare existing partial profile (#1506) and other implemented features, safe local design preview, copy a Bubbles brief, and explicitly prepare a **review-only** GitHub issue. No visitor GitHub code writes, source execution, cross-user data, secrets, wallet actions or automatic website publishing.
- New scheduled importer searches GitHub with native Actions token and prepares a **separate data PR** for at least 1,000 real candidate source records when successful. No candidate auto-merge or third-party execution. No snapshot generated/approved yet.
- Focused source/browser tests added. Prior branch CI found a stale fixed-five-card test which was repaired. Exact-head CI and owner visual acceptance are pending.
- Production remains the previously merged picture-first carousel until separately verified deployment. Current expansion is **not yet live**.

# Developer carousel — issue #1790

- **Canonical issue:** https://github.com/www-infinity4/QuantaPhi/issues/1790
- **Owner request:** November 7, 2026: group QuantaPhi-buildable Media Star, Quick Card, 501, Infinity Brands and similar builder cards in one Developer carousel, close to the advertising area; keep ordinary content in its other carousels.
- **Repository:** `www-infinity4/QuantaPhi`
- **Branch:** `feat/developer-carousel-1790`
- **Agent:** GPT / Green implementation, Pink test stage pending independent CI
- **State:** implementing; source changes staged, unmerged
- **Dot:** 🟡 (source staged, release and Android acceptance pending)
- **Progress:** not numerically established. Five original builder entries, navigation, styling and focused tests staged; independent CI, PR review, merge, deploy, mobile browser verification pending.
- **Sessions spent:** 1 documented session
- **Sessions remaining estimate:** unknown
- **Lease ID / expiry / task session / fence:** null (no executor lease asserted)
- **Source SHA:** main head at branch creation not independently recorded; current branch commits and eventual PR head provide precise refs
- **Last observed:** 2026-11-07 (UTC)
- **Tests:** local TDD RED observed before core existed; focused test committed `tests/developer-carousel.test.mjs`; real branch execution/CI pending.
- **CI / PR:** focused `developer-carousel-checks.yml` staged; PR pending at checkpoint creation
- **Merged:** false
- **Deployed:** false
- **Live verified:** false
- **Blockers:** actual Android 320/360/393px acceptance and real Quick Card publisher iframe behavior must be verified after reviewed deployment.
- **Next executable action:** Open PR and check its exact-head developer-carousel test workflow; fix any failures on the same branch.

## Acceptance checklist

- [x] Inventory existing official Media Star, Quick Card publisher, 501, Infinity Brands, Code Phi builders
- [x] Stage dedicated Developer carousel near sponsor/advertising area, preserving original widget DOM state
- [x] Stage navigation, direct choices, horizontal swipe and 44px touch targets
- [x] Stage removal of originals from general Oracle rotation
- [x] Stage source tests and focused CI workflow
- [ ] Confirm exact-head CI and independent source review
- [ ] Merge after review, then deployment and live Android verification
- [ ] Verify actual moderation/publishing in an authorized non-production or controlled environment

No checkout, wallet mutation, public auto-publish, provider login or new payout privilege was added.

## November 7 follow-up: one-URL Quick Card creator
- Existing original Developer carousel was merged through PRs #1791 and #1805. Its live Android/edge behavior remains separately gated.
- Owner wants a visitor to enter `www.bubbleyum.com` and create a card without completing multiple required descriptions. Reuse original moderated `/api/quick-cards` publisher, not a pretend form or unauthorized provider sign-in.
- Branch `fix/one-link-quick-card-builder-1790-20261107` stages one visible website textbox, optional advanced editor, input normalization, source-only publisher defaults and explicitly honest failure states.
- Initial new helper tests were observed red with missing module and green after implementation (4/4 local). GitHub workflow updates request Android Chromium tests and original Developer regression.
- No AI remote page crawler, media-rights reviewer, live product inventory, or verified brand/content inference was added. Those are independent requirements; the default card is an honest source-link card pending richer enrichment and moderation.
- **Release status:** source committed to branch; CI, review, merge, site deployment, publisher D1 readback and live Android are **not verified**.
- **Next action:** open PR on existing #1790, check exact-head CI and independent review, then only eligible merge/deploy with separate readback.

## December 3 — PR #1809 integration repair
- **Branch / inputs:** `fix/one-link-quick-card-builder-1790-20261107`, previous head `4d08d27c449cf489f62348a3e877278f184a95b4`, main `cb130a474eb5a0d32096d89df1d4a5cac7d5ed66`; integration commit is the commit containing this checkpoint.
- **State / dot:** source testing; 🔵 pending exact-head CI and independent review. No executor lease claimed.
- **Progress estimate:** 2/7 milestones (29%) for this follow-up: source integration and focused local tests completed; exact-head CI, independent review, PR merge, deployment, and live Android/D1 acceptance remain. This is not a completion estimate for the separate Developer Library work above.
- **Sessions:** 4 documented sessions for this ticket; remaining estimate unknown.
- **Tests:** 50 combined publisher/Developer source tests and 14 source-placement tests passed locally; 17 Developer/one-link/preview Chromium fixture tests passed, including 320/360/393px Developer checks and fresh-source image permission regression. Publisher and Developer checks on the previous PR head passed, not evidence for the integration head.
- **Blockers:** exact-head CI and independent review outstanding; local live health/asset readback could not resolve `quantaphi.org`. No deployment, live Android or D1 acceptance verified.
- **Next action:** inspect exact-head publisher, Developer and site-wide CI on PR #1809 and obtain independent review before any merge decision.
- **Integration receipt:** merge commit `85589a61e92cb0e8b12dd96f110536e66794d0bc` has parents `4d08d27c449cf489f62348a3e877278f184a95b4` and `cb130a474eb5a0d32096d89df1d4a5cac7d5ed66`; this merges main into the PR branch, not the PR into main. Its publisher, Developer and interactive-card workflows returned `action_required`, not passing CI.
- **Independent review:** identified bare-domain search suggestions, invalid controls hidden in closed details and HTTPS port compatibility. Follow-up source repairs and regression tests are in the commit containing this update; independent re-review remains outstanding.
- **Follow-up local tests:** 64/64 source tests passed. Developer/one-link/preview Chromium: 18/19 passed; the GitHub artwork visibility check failed after its external image could not load (the earlier integration run passed 17/17). Site-wide Chromium at integration commit `85589a6`: 82/86 passed; four checks involving external Google, Framework, Starrett and GUESS imagery failed in this environment. No live acceptance is inferred.
- **Security evidence:** secret scan found no secrets in the feature files. CodeQL reported a missing-permissions alert in unchanged main workflow `.github/workflows/phi-image-quality.yml` and timed out before all languages finished; security review is not complete.

## November 7 — creator card pricing + two separate ledgers (PR #1822; backend PR #130)

Owner direction: Every independently verified Media Star viewing creates a **new issuer-funded Infinity 1 StarCoin award proposal** for the rightful verified creator; the viewer's wallet is never debited for that reward. A *different* optional curated paid episode charges the viewer **1 StarCoin once per new unlocked episode** for transfer to the verified card curator. Free-first configuration is creator-selectable; never treat free playback as a buyer charge or send a curator charge to the wrong recipient.

Source receipt: QuantaPhi draft [#1822](https://github.com/www-infinity4/QuantaPhi/pull/1822) implements actual creator pricing/free-first UI, multi-episode list, production registration draft, safe public HTML omission of locked URLs and Android-readable styling. CI at head `7179beefbda7a304e54c26ab3f508d1b3229a39d`: 5 workflows successful; the Media Star source suite 15 tests passed, zero failed. TV-Database [#130](https://github.com/www-infinity4/TV-Database/pull/130) stages D1 0005 separate issuer awards and curator unlocks with no account balance mutations; original CI head `72cd639938baa6ee8191338848699c244558b63e` passed TypeScript, SQLite and seven contracts. Later commits must be checked individually.

No new funded coins, actual paid entitlements, third-party verified wallet connections, new public published cards, live website, Android playback, Cloudflare deployment or monetary transactions have been verified or claimed. The production registry historically limits observed receipts to one per viewer/content/Central day, based on self-reported 30-second playback; a future independently verified actual-play session proof and abuse rules are required before paying for *every* genuine play. Fred's external X replay remains outside first-party completion telemetry. The new two-ledger schema keeps pending awards and curator payments independently auditable.

Next action: independent financial/security/rights review and exact-head CI; verify authorized creator identity and payout terms, apply approved migration, implement and sandbox-test auditable issuer funding + customer-to-curator transfer, then moderated public Media Star feed and actual Android readback. Do not silently mint or backfill uncertain plays.

## November 7 continuation — approved Public Oracle cards, native playback evidence, private award inquiry

- **QuantaPhi draft PR #1822** now adds `media-star-public-feed-core.mjs` (validates signed source URLs and never displays paid links), `media-star-public-cards.mjs/css` (uses verified `/apps/icons/media-star-512.png` artwork, original `#infinityAcceptedCards` DOM bank and the existing `quantaphi:source-cards-ready` Oracle registration; no fake cards if empty), and source tests. First-party HTML5 free audio/video measures 30 foreground seconds without credited seeks before sending a **self-reported pending** production observation to the authenticated StarQuest bridge, never minting. Official supported YouTube playback is embedded on explicit click, but not falsely treated as observed completed audio. Original X URLs open at provider if unsupported; no iframe bypass.
- Creator studio has a **My Infinity view awards** action; it calls existing authenticated `productionClaims()` and shows creator-scoped pending proposal receipts separately from spendable (zero until independently settled) or customer curator fees. Never claims a completed settlement.
- **TV-Database draft PR #130** now has publicly accessible but **moderation-approved-only** `GET /v1/production/media-star-cards`, masking paid URLs at SQL projection. A reviewed card's episodes and any purchased episode IDs cannot be silently overwritten on editing. Signed client `recordProductionPlay` now transports registered `contentId`. Authenticated `/v1/production/mine` adds read-only issuer-award receipt status scoped to original card publisher or independently verified credited claimant. No debits, minting, or payout mutation.
- Evidence: TV-Database head `2e11158e5d2b8148d4718fb8d18e1c7d2aba3d80` had 2/2 CI success, including D1 SQLite schema/actual query masking, Worker TypeScript compilation and source contracts. QuantaPhi frontend focused CI had passing Media Star suite at prior head `0d1688e41e490ec14e448da918fc23eb68c70236` after correcting a test-selector typo; latest head CI is pending. The separate artist-radio workflow is failing on that branch and needs independent triage; do not count all QuantaPhi workflows green.
- No new creator card was actually approved, no D1 0005 migration was deployed, no wallet recipient was verified, and no StarCoin was issued, transferred or made claimable. The current production ledger reports only **client-reported one-per-content/account/Central-day** receipts, so it DOES NOT yet satisfy one award for each genuine replay/session. Provider playback validation, fraud controls, repeat-play idempotency, funded issuer policy and creator rights verification remain blockers. Do not call source work production.
- Next safe action: verify latest CI and independent PR review, then separately design an accountable, verified per-play session receipt, approved backend issuance and creator/curator transfers. Preserve historical source receipts, no blind backfill.

## November 7 session 6 — claimant evidence, each listening-session proposal, and existing paid entitlement

Owner instruction remains the canonical separate payout model. No spendable coins issued.

- **Backend** TV-Database draft PR #130 latest tested changes through `a9986e7a4f9b95facf6ed61828d51cdaf581ed5c`: D1 creator rights claims (`media_star_creator_claims`) bound to authenticated wallet; distinct eligible native-play `media_star_session_evidence` and one `media_star_infinity_session_awards` proposal per server-issued session (instead of older one/content/account/day reports). Server checks approved content, free or viewer-owned paid entitlement, elapsed playback period, bound claimant and per-hour rate limit. Candidate proposal is still client-reported and **unfunded_unclaimed**; no viewer debit, no mint, no automated verified proof. Added signed read-only `media-star-episode-access`: paid source only with same viewer's recorded `settled` and non-null transfer receipt. **NO purchase endpoint, issuance endpoint or recipient override**. D1 migration schema and synthetic fixture assert no double proposed credit, duplicate paid episode receipt rejection, claimant isolation and zero account balance changes.
- **Frontend** QuantaPhi draft PR #1822 latest through docs head `0a9cde5694cd7a8eccf1f2086c24007207768c6c`: Media Star creator studio asks for explicit creator rights confirmation/evidence; signed StarQuest bridge saves a pending claim, never an inferred creator payment. Original Public Oracle Media Star native audio/video player starts and completes per-listen session when foreground media progress is observed; official YouTube embeds do **not** pretend to expose reliable listening proof. Locked cards now offer **Check my episode access** read-only, with no purchase or charge. Creator ledger shows per-session proposals, older daily receipts, pending identity claims and zero spendable until independently approved.
- **CI readback at checkpoint**: Previous QuantaPhi Media Star production-credit workflow succeeded on head `837b63a5`, while an unrelated artist-radio workflow failed; all-job green not claimed. Backend `a9986e7a` run had YouTube job success, production credit check queued. Later exact-head source/docs commits must be checked. No migration or Worker/site deployment, approved public creator card, authorized X/YouTube listen telemetry, Android acceptance, funded mint/transfer, real curator payment receipt, or verified rights claimant.
- **Next safe action**: Review the newest exact-head two-repo CI and security acceptance, then build independent reviewer-authorized claimant verification, controlled issuer-funded settlement, and customer-confirmed **atomic** one-coin curator transfer with receipt/entitlement. Merge/deploy only after approved independent review, D1 migration plan, live browser/mobile verification and payment audit.

## December 3 session 7 — main integration and independent review

- Merged current QuantaPhi main `cb130a474eb5a0d32096d89df1d4a5cac7d5ed66` into source head `9d432ef0f15dcf4c68d5ed01fd9da06594fcd770` as merge `d07745302c0bd359bdce33d230386ee27d79d0fb`; retained the Media Star feed alongside main's Nuance script and preserved the other index entries. This is a branch integration, not a PR merge.
- The reported artist-radio run [42437840033](https://github.com/www-infinity4/QuantaPhi/actions/runs/42437840033) failed on stale track-ID and cache-version assertions. Current main already corrected those tests. At the merge tree the existing artist-radio workflow passed 16/16, the Media Star workflow passed 22/22, and the Developer carousel source workflow passed 23/23 locally. GitHub runs [47069940684](https://github.com/www-infinity4/QuantaPhi/actions/runs/47069940684) and [47069940738](https://github.com/www-infinity4/QuantaPhi/actions/runs/47069940738) reported `action_required`, not success. Browser, physical Android, deployment, backend and wallet readback remain unverified.
- Independent review identified unresolved release blockers: builder navigation includes locked episode sources in its query string (`media-star-creator.js:193-202`); a previously registered content ID survives form changes and failed registration (`media-star-creator.js:153-173,220-232`); card deactivation does not stop Media Star playback (`media-star-public-cards.mjs:57-80`, `oracle-card-deck.js:562`); replay does not reset session state (`media-star-public-cards.mjs:23-55`); and the 35-second client threshold excludes 30–34-second playback (`media-star-public-cards.mjs:27`), requiring backend-policy review. These are not fixed or accepted by the merge.
- CodeQL timed out before all languages completed; its completed Actions scan flagged missing token permissions in `.github/workflows/phi-image-quality.yml:66`, unchanged from main. Do not treat the incomplete scan as a security pass.
- No lease was claimed, and no credit, spend, PR merge, deployment or Android acceptance was performed. Issue #1790 was already closed; #317 remains open. Next action: fix and test the paid-source navigation exposure, then the remaining findings, on this same PR before independent merge review.


### Codex reconciliation · PR #1822 · 2026-12-20 UTC

🟡 source_tested · 50% of integration (one session spent, 1–2 estimated remaining). Merged main 2650e30f6 locally with def151a72c and ran 3 Node test file(s) successfully. No lease claimed. Next check updated PR CI. Review, merge and release unverified.
