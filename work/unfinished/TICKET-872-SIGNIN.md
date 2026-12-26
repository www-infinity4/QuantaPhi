# [#872](https://github.com/www-infinity4/QuantaPhi/issues/872) · Bubbles wallet and five-day approval

🟡 Source tested, review pending. 2026-12-26 02:31 UTC. Codex, one documented session for this repair. Estimated 2 of 4 milestones (50%), 1–2 sessions remaining. This tracks the web sign-in repair within #872. Broader delegation remains open.

- Branch `fix/872-bubbles-wallet-retry` starts at `853e3ae0eb7adea57cee7709c6f2f842ed5edd86`. Use the linked pull request for immutable head and CI receipts. No coordinator lease claimed or matching active handoff found.
- Completed reproduction and source repair. Verified wallet checks can proceed independently of optional iframe synchronization. Sign-in retries also recheck Brain. Changes to the selected wallet retire prior headers. Results stay visible on phones and stale permission responses are ignored. No consent renewal on restore.
- Independent source review reproduced a stale header after account switch, a pending grant race and a retained ready handle after restoration. Added regressions for all three. Node 24 focused run of 29 test files passed 320 tests, one opt-in live Free AI test skipped. A separate Quick Card navigation assertion about the unchanged deck failed outside this scope.
- Pending milestones are exact-head checks and release, then authenticated owner-device acceptance. No session secrets collected. No deployment, provider sign-in or five-day grant claimed.
- Next action is to inspect exact-head CI and review the authentication diff. After release, verify a delayed wallet restore on the phone, one explicit approval and matching readback, then confirm owner controls disappear on sign-out. Keep existing revocation and server authorization requirements.
