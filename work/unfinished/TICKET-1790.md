---
issue: 1790
project: "Developer carousel — scalable source-backed building cards"
state: implementing
dot: "🟡"
progress_percent: 55
progress_basis: "Estimate: source-backed search, official references, in-card proposal preview, moderation-boundary tests and reviewed-data importer implemented on PR; exact-head CI, review, merge, approved 1,000+ data snapshot and Android live acceptance pending"
sessions_spent: 3
sessions_remaining_estimate: unknown
agent: "GPT · Red source review, Green implementation, Pink CI review, Black release verification pending"
lease_id: null
lease_expires_at: null
task_session_id: null
fence: null
repo: www-infinity4/QuantaPhi
branch: feat/developer-library-1790
head_sha: null
last_observed_at_utc: "2026-11-07"
pr: "https://github.com/www-infinity4/QuantaPhi/pull/1814"
tests: "Prior source/run on PR #1814: 10/11 tests succeeded, older fixed-five slide test corrected; exact-head checks pending"
merged: false
deployed: false
live_verified: false
blocker: "Exact-head CI, independent code review, safe PR merge, approved catalog data PR, and live Android/Cloudflare verification"
next_action: "Inspect latest exact-head Developer source and Android CI; repair any failures and merge reviewed source-only PR if permitted"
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