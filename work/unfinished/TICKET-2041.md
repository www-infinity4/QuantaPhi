---
issue: 2041
project: "Bubbles AI Hub · 128 named specialist buttons"
state: blocked
dot: "🔵"
progress_percent: 40
progress_basis: "Registry and source implementation are present (2/5 milestones); integrated CI, independent browser/Android acceptance, merge and release remain incomplete."
sessions_spent: 2
sessions_remaining_estimate: unknown
agent: Copilot
lease_id: null
fence: null
lease_expires_at: null
task_session_id: null
repo: www-infinity4/QuantaPhi
branch: feat/bubbles-128-ai-buttons-2041
merged: false
deployed: false
live_verified: false
blocker: "Specialist starter prompts can still collide with tool routing and omit profile context; integrated-head Actions require action. Browser/Android acceptance and release are unverified."
next_action: "Design a non-command specialist context handoff that preserves profile metadata and bypasses unrelated tool routing, then rerun exact-head checks."
---
# TICKET-2041 — Bubbles AI Hub · 128 specialist buttons

- Canonical issue: https://github.com/www-infinity4/QuantaPhi/issues/2041
- Source PR: https://github.com/www-infinity4/QuantaPhi/pull/2042 (draft)
- Related merged reference catalog: https://github.com/www-infinity4/QuantaPhi/pull/886
- Related unmerged 56 public plugin cards: https://github.com/www-infinity4/QuantaPhi/pull/1285
- Owner request observed: 2026-11-21 (100+ real AI buttons named for plugin/workflow specialties; existing Bubbles chat)
- Repository: www-infinity4/QuantaPhi
- Base at intake: main 0e96538f4c1054c797bd1ee363eab5855a1c4b2d
- Branch: feat/bubbles-128-ai-buttons-2041
- Last source commit observed: 5c61f98edb0b1653739c74ef16e970bf54612f9c
- Color: 🔵 BLUE — specialist context/routing repair and integrated GitHub Actions remain blocked; no authenticated lease record claimed
- State: blocked (not merged or live)
- Estimated progress: 40% (2/5 tracks: registry and implementation; pending tests/review, guarded merge, browser/Android/live verification)
- Sessions spent: 2 documented
- Sessions remaining estimate: unknown (depends on CI, review, production permissions)
- Current operator: GPT Green source engineering; no independently running child bot claimed
- Lease ID / fence / expiry: not assigned, not claimed

## Actual source changes
- Test-first specification `test/bubbles-ai-specialists.test.mjs` was committed before production source
- `bubbles-ai-plugin-sources.json` snapshots only 56 public, attributed navigation metadata entries from PR #1285; no private plugin archive, credentials or account token
- `bubbles-ai-specialists.mjs`: maps 56 provider sources + 64 reference skills + 8 Bubbles capability records = 128 named profiles, search/filter, safe composer-draft handoff
- `bubbles-ai-specialists.css`: mobile-first buttons with 48px/62px controls and visible focus states
- `bubbles.html`: includes hub and assets beside existing composer

## Proof and blockers
- 2026-12-03: merged main `cb130a474eb5a0d32096d89df1d4a5cac7d5ed66` into source head `5fe0a4394f8d1b869835ea291c9c0ea2a6cb34fe` as two-parent commit `a939504a94d2ef10325a73d36a61c71d6579ba8d`; retained both workflow test groups, the newer chat script and all conflicting ledger entries.
- All 292 tests in the integrated unified workflow passed locally on that merge (Node 24); 76 targeted specialist, account, consent and color/wallet tests also passed. GitHub run https://github.com/www-infinity4/QuantaPhi/actions/runs/47211391731 reported `action_required` with no jobs; this is not passing integrated CI.
- Independent review found a microphone activation and work-intent misclassification in the original specialist handoff. This session replaces the launcher click with the existing text-only card handoff and uses question-form starter prompts; focused tests cover all 128 profiles against the Brain classifier and draft preservation. Follow-up review found remaining collisions in other tool routing and missing profile metadata in the prompt; these are **not resolved** and require a non-command context design before acceptance.
- After that handoff change, all 293 unified-workflow tests, 82 targeted specialist/consent/account/card tests and five ledger checks passed locally (Node 24). These are not GitHub CI or physical Android receipts.
- An additional media/card run passed 39/40 tests; `test/infinity-story-readers.test.mjs` expects `id="infinityStoryChannels" hidden` in `index.html`. Both files are unchanged from current main, so this is not attributed to the merge.
- CodeQL reported one unchanged test-fixture URL substring alert at `test/site-health-watch-security.test.mjs:78`; it is a mocked fetch fixture, not production URL validation. The scan timed out before all languages completed.
- GitHub commits observed; the draft PR opened successfully: #2042.
- Focused Node test and main Bubbles unified workflow passed at exact head 17cfed9923be788b136b9cb81cc7d97fe28564a2, GitHub run https://github.com/www-infinity4/QuantaPhi/actions/runs/44901019032. This earlier head does not prove a later source revision.
- Mergeability observed true at 17cfed9; mandatory checkpoint front matter failure diagnosed and repaired in this revision. All checks on the NEW exact head, independent source/security review and Android/browser testing remain pending.
- Production deployment, Bubbles tool connection of outside plugins, private-owner plugin migration and physical Android acceptance **not verified**.
- ChatGPT-private plugin access cannot be transferred by reusing metadata: provider-by-provider authorization and executable Bubbles adapters are required.

## Next executable action
Design a non-command specialist context handoff that preserves profile metadata and bypasses unrelated tool routing; then verify exact-head CI and independent browser/Android acceptance before any guarded release decision.


### Codex reconciliation · PR #2042 · 2026-12-20 UTC

🟡 source_tested · 50% of integration (one session spent, 1–2 estimated remaining). Merged main 2650e30f6 locally with 53d7ef60b2 and ran 2 Node test file(s) successfully. No lease claimed. Next check updated PR CI. Review, merge and release unverified.
