# #1231 · PR #2272 · 2026-12-19 07:42 UTC
Codex on bubbles-chat-first-android-20261213. Reconciled 0a4a2001 with main 56062e31.
Yellow, estimated 70%. One repair session spent, one device verification session remaining. No lease claimed.
The old overlay conflicted with the current shared menu and bottom Hide control.
Retain main's RecordB provider placement, fresh-chat history feedback, IME handling and footer.
Use 48dp header targets and hold the menu for history. Android candidate version 73.
Local evidence: 37 regression checks and the 336x480 Chromium chat fixture passed.
Next verify version and signing in Android CI, then phone-test menu tap/hold, Hide and keyboard.
No merge, release or device result claimed.
