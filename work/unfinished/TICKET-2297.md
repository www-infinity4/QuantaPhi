# #2297 Bubbles checkpoint replication

🟡 55% estimated. Session 1, approximately 2 remaining.
Local Python unittest and clean directory restore passed with synthetic input, missing and corrupted parts, wrong key and offline retry. See tools/omni_backup/README.md.
Pending Android runtime and independent storage access. Next verify real reader output after a clean restore and test scheduled retries. No release. Rollback by leaving original checkpoints in place and stopping flush.
