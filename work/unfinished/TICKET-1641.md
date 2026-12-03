---
issue: 1641
project: "Classic Rock official music buttons with artist-linked releases"
state: source_tested
dot: "🟡"
progress_percent: 65
progress_basis: "Source integration and fixture-backed Node/mobile UI checks complete; exact-head CI/review and real provider/device/release acceptance outstanding (65% estimated, not live)"
sessions_spent: 4
sessions_remaining_estimate: "1–2 acceptance sessions; timing unverified"
agent: "Copilot PR #1700 source reconciliation"
lease_id: null
lease_expires_at: null
task_session_id: null
fence: null
repo: www-infinity4/QuantaPhi
branch: fix/integrate-news-radio-artist-offers-20261105
head_sha: aa434de565a42b563ddbaa6d02d686ce58a918d1
last_observed_utc: "2026-12-03"
tests: "51 focused Node tests pass; 7 Android-scroll and 4 artist-UI Chromium tests pass with synthetic provider responses"
merged: false
deployed: false
live_verified: false
blocker: "Exact-head GitHub CI, review, Cloudflare deployment, Android click/readback"
next_action: "Independently review PR #1700 exact-head source/CI; verify actual provider playback/product metadata, then separately authorize Android/Cloudflare acceptance"
---

# Canonical issue

https://github.com/www-infinity4/QuantaPhi/issues/1641

# Personal Context Skill / engineering intake

Reviewed saved project context and the repository's AGENTS.md, unfinished-work README and INDEX, and Personal Context/Bits ticket #1296 before editing. Existing 21+ shelf, Steve Miller card, Infinity Radio and music wallets are untouched. No authenticated personal record, token, Bubble Bits, purchase, merchant API or tracked user preferences were read or changed. No coordinator lease claim was made. This work is a single bounded UI module, not execution of broader unfinished tickets.

# Owner acceptance scope

Five independent official artist YouTube channel launch buttons (Pink Floyd, REO Speedwagon, Cheap Trick, Journey and Styx), each with band-specific links for official CD/vinyl/digital/apparel where a trusted artist-linked store was found. No YouTube video viewer in QuantaPhi. Playback/volume controls are handled by YouTube after a genuine click. REO's independently named reospeedwagon.shop was intentionally excluded because its relationship with the band was not verified; official REO album/catalog links are shown instead. This is not paid/sponsored advertising and no unverified prices, merchant inventory, affiliate claims or eBay resales are used.

# Source evidence (observed 2026-11-03)

- Pink Floyd YouTube official artist channel and https://www.pinkfloyd.com/store/ / https://shop.pinkfloyd.com/collections/wish-you-were-here-50
- REO official channel and https://www.reospeedwagon.com/album/hi-infidelity/ / https://www.reospeedwagon.com/music/
- Cheap Trick official channel and https://store.cheaptrick.com/ plus band-linked https://cheaptrick.tmstor.es/
- Journey official artist and https://journeymusic.com/pages/store
- Styx official channel and https://styxworld.com/collections/all

# Session 1 — 2026-11-03

- New modules: classic-rock-official-catalog.mjs; classic-rock-official-card.mjs
- Source changes: index.html / oracle-card-deck.js. Original same-node Oracle deck contract preserved.
- Targeted automated checks: five canonical band names; no resale URLs; no hidden audio/video player; link and merch panel selection; carousel placement/registration; no wallet paths.
- New regression: test/classic-rock-official-card.test.mjs; exact head CI remains separate.
- Current status is not live; merge and Android browser acceptance are separate gates.


# Session 2 — owner correction, 2026-11-03 evening (2026-11-04 UTC)

Owner clarified that music selection must be **play/pause on QuantaPhi**, not an external YouTube launch or a large album viewer in each card. Users should keep browsing the same page. This supersedes the original external-launch acceptance text in #1641.

Branch: `fix/artist-music-stays-on-quantaphi-20261103` (based on current main); unclaimed coordinator lease, no conflicting file edits on another branch.

Implemented in this branch:
- One page-level `infinity-artist-music.js` controller, loaded once, with six sourced official tracks: Steve Miller Book of Dreams playlist, Pink Floyd, REO Speedwagon, Cheap Trick, Journey, Styx.
- Steve Miller and five rock artist buttons now call shared Play/Pause. No per-card player, automatic playback, or external navigation from music buttons.
- Player stays outside Oracle stage, so selecting a new card does not destroy or pause it. Infinity Radio and the artist controller pause each other on selection; manual stop/close works.
- Official YouTube requires an **on-screen, minimum 200×200 iframe player**, so the single 220×220 pinned dock is deliberately visible and attributed. A truly invisible, audio-only YouTube player is forbidden by YouTube API policies; this part of the owner's ideal is **not delivered**. No stream extraction, proxying or unlicensed audio copies.
- Site navigation via **full page unload** (e.g. another page or a new tab) is still not continuous; a persistent SPA navigation or native Android audio service would be a separate implementation. Browser autoplay restrictions may require a second tap inside the official player.
- New test `test/infinity-artist-music.test.mjs`; updated Steve Miller and rock-card regressions, cache-busted entry scripts; no wallets, token balances, sign-in gates, ad inventory or merchant sales modified.

State: `implementing`, 🟡, **~65% estimate** for corrected scope (source updates done, no exact-head CI/browser/Cloudflare/Android release verification). Sessions 2; remaining 1–3 acceptance/review sessions, unspecified effort. Independent review should verify player visibility, official-video embeddings, playback after card switching, shared-audio focus, no music button outbound action, browser restrictions and deployed source readback. **Never declare merged, deployed or playing on device without receipts.**

Next action: run focused Node regression suite and exact-head CI on this branch; repair failures, then independent review before any merge and Cloudflare live browser/mobile readback.

## Session 3 — 2026-11-05 · compact artist album/product offers

Owner reiterated requirements: Infinity Radio remains playing inside News Phi; compact artist product/digital full-album offers beside radio; Classic Rock Play/Pause directly on QuantaPhi without outbound YouTube navigation. A separate keyboard/voice-flicker symptom is **documentation-only** with no Android mutation authorized in this session.

- Continued **existing** draft PR [#1655](https://github.com/www-infinity4/QuantaPhi/pull/1655), preserving its shared pinned official player, artist controls and audio-focus contract. No copied audio, no hidden YouTube player.
- Added `radio-artist-offers-data.mjs`: six artist-approved release/catalog destinations for Steve Miller, Pink Floyd, REO, Cheap Trick, Journey, Styx. Strict HTTPS host allowlists and Apple provider artwork/album identity validation; no claim of paid placements or stock.
- Added `radio-artist-offers.mjs` and homepage entry point: narrow rotating two-item product rail adjacent to Infinity Radio with real Apple album covers, voluntary full-album/provider links and official artist merchandise destination. One column on small Android widths. Never creates another audio player or alters wallet, sign-in, or song-selection state. Product cards are omitted if provider identity/art is not verified.
- Test-first source: `test/radio-artist-offers.test.mjs` authored before implementing these two modules; focused Node assertions specify six source links, fake Apple lookalikes rejected, no fabricated media/checkout, and homepage loader. Dedicated read-only `.github/workflows/radio-artist-offers.yml` added to execute Node checks on PR events.
- **Verification:** GitHub file-write commit receipts exist on this branch; dedicated exact-head CI still not confirmed, independent reviewer not recorded, actual iTunes lookup / Android / Cloudflare readback not verified. PR remains open draft and GitHub currently says not mergeable; do not force merge. Source metadata tested in a browser remains outstanding.
- **Related independent work:** News Phi audio continuity draft [#1654](https://github.com/www-infinity4/QuantaPhi/pull/1654) remains open; older album-lookup draft [#1631](https://github.com/www-infinity4/QuantaPhi/pull/1631) and Alien-Radio [#41](https://github.com/www-infinity4/Alien-Radio/pull/41) remain unmerged. The compact source strip should not overwrite those workstreams.

**Status:** 🟡 `implementing`, 65% source-scope estimate, sessions 3, remaining unknown, lease/fence unclaimed. **Next:** verify exact-head CI on #1655, repair conflicts with current main safely, independent review, then separately merge and verify mobile playback and artist offer source links before declaring live.

## Nov 5 clean integration checkpoint

Prior artist player PR #1655 and separate album shelf #1631 are `mergeable_state=dirty`. Six artist buttons, one visible shared official player, source-validated album artwork, two-item low-height artist merchandise rail, and tests were ported to the clean integrated branch, preserving main's recent station and failed-track recovery logic. No unlicensed music download, audio-only hidden YouTube embed, wallet change, sold ad, retailer price or checkout claimed. Existing drafts preserved for audit. No exact-head CI, independent review, website release or Android acceptance yet.

## Session 4 — 2026-12-03 · authorized PR #1700 review repair

Request: https://github.com/www-infinity4/QuantaPhi/pull/1700#issuecomment-7371886870. Agent: Copilot; bounded source/tests only. No coordinator lease claimed; existing null lease/fence/session/expiry preserved. No production authorization inferred.

- Exact starting head `85b84b4f596300d1ccb52ac84a81aed159e6f745`; merge `e8fd041d1038c6761e30a39ce8bc470faa82f7b1` has that head and inspected current main `cb130a474eb5a0d32096d89df1d4a5cac7d5ed66` as parents. Final repair commit is the Git commit containing this checkpoint, with its exact SHA in the PR reply.
- Reconciled all five reported conflict paths. Kept shared persistent visible artist dock/no outbound music-button navigation, while carrying main's four verified Steve Miller tracks, three Pink Floyd tracks, revised REO/Cheap Trick recordings, Next/continuous queue behavior and official source fallback into the common controller. Next while paused stays paused. Delayed API/player readiness cannot restart after Stop, radio/station selection or page hiding.
- Retained current main's homepage additions/script pins, radio search/catalog/recovery and intentional no-forced-scroll behavior. Existing canonical issues, account isolation, signed receipts, wallet-asset separation, branch/release gates remain unchanged.
- Read actual failed run 42090026720/job 127465321687: 80/81 browser tests passed; the old Following-feed scroll expectation failed by 103.203125px. Main's replacement scroll tests pass unchanged. Separately reproduced a real 320px delayed-offer rail height change, fixed reserved product/status geometry with keyboard-scrollable product contents, and added delayed-response/broken-artwork regressions at 320/360/393px.
- Local receipts: **51/51 Node tests**, **7/7 Android-scroll Chromium tests**, **4/4 artist-control Chromium tests**. Existing artist source tests now assert the actual shared transport/verified queues rather than removed per-card iframe implementation. The quality workflow runs the new mobile UI spec. Provider API/iframe responses in these browser tests are synthetic; none prove real music playback, provider approval or product availability.
- Read-only code review identified missing focus reacquisition before player readiness and playlist-position bookkeeping after provider auto-advance. Both corrected with dynamic Node regressions; resume no longer reloads an automatically advanced track.
- A fine-pointer 320px exploratory check exposed an existing sponsor overflow; Android touch-mode tests pass. No unrelated sponsor code changed.

**Status:** 🟡 `source_tested`, **65% estimated** (source/contract/fixture UI milestones achieved; exact-head hosted CI, independent release approval, real provider/device/readback acceptance incomplete). Sessions spent 4; remaining estimated 1–2 acceptance sessions, effort unknown. Tickets stay open. No merge to main, deployment, credits, spending, wallet/auth change or real Android acceptance performed.

**Next single action:** independently inspect final PR #1700 head and hosted CI receipts, then run actual official-provider playback/product readback under the existing release gates. Cloudflare and Android acceptance remain separately authorized.

### Final source / unresolved gates

- Source commit: **`aa434de565a42b563ddbaa6d02d686ce58a918d1`**; following checkpoint-only commit changes no runtime or test code. Read-only review rechecked the two fixes and reported no remaining significant issues; this is not Root's release approval.
- Hosted exact-source runs: integration [47067152746](https://github.com/www-infinity4/QuantaPhi/actions/runs/47067152746), artist reliability [47067152180](https://github.com/www-infinity4/QuantaPhi/actions/runs/47067152180), quality [47067152774](https://github.com/www-infinity4/QuantaPhi/actions/runs/47067152774) all **`action_required`**, zero jobs observed. No retries, approvals, branch-gate overrides or deployment attempted.
- Broader local workflow validation during this repair: syntax and 437 pre-browser tests passed, original-card preservation passed. Existing main Playwright batch **83/87 passed, 4 failed**, Cardone **1/1 passed**, Essentials **2/2 passed**: **86/90 combined QA checks passed**, excluding the four new artist-UI tests. The four failures reproduce in a diagnostic run on source `aa434de`: `test/home-mobile-first.browser.spec.mjs:12` Google wordmark hidden after image error; `test/infinity-accepted-browser.spec.mjs:18` Framework URL expectation `/framework/` differs from actual `frame.work` asset; the same file line 93 expects Starrett thread-gaging imagery but receives logo/fallback; `test/quanta-card-browser.spec.mjs:147` GUESS photo absent. Underlying unrelated source/tests were not repaired or removed. Broad quality is **not green**.
- CodeQL completed Actions/Python only and timed out before all languages (including changed JavaScript) finished; tool explicitly prohibited rerunning this incomplete scan. Four inherited permission-hardening alerts in `.github/workflows/{bubbles-notes-legibility,media-star-x-oauth-validation,phi-image-quality,x-native-card-validation}.yml` remain unresolved and out of this repair's scope. Two URL-substring alerts at `test/test_identity_shield_public_monitor.py:37` are assertions over fixed public test URLs, not a production URL sanitizer (test-only false positives). All five files are identical to inspected main; no new alert in this repair was reported by the completed analyses. **Do not infer a complete security pass.**
- Secret scan of all repair paths passed. Runtime remains gated: real official YouTube availability, Apple product identity/artwork/CSP readback, actual Android audio and Cloudflare acceptance are unverified.
- Canonical issue-comment update is blocked: GitHub CLI access returns HTTP 403 through the sandbox proxy and available issue tools are read-only. This source checkpoint preserves the session; Root should append its accepted receipts to #1641. Neither #1641 nor #1411 is closed.
- Final post-CodeQL verification at receipt head `f44a7736ff42bc3983df878b15e3ddf5c294e2a5` (same runtime/test tree as source `aa434de`): seven syntax checks pass, **51/51 Node tests** and **11/11 mobile-width Chromium tests** pass; worktree clean. Later changes only clarify these checkpoint receipts.
