# Bubbles Independent AI · Scripts 141 and 145

## Script 145 for an existing lab

Use /exit to leave the previous chat. In Termux choose one installation command.

    python -I -B src/bubbles141 install145
    python -I -B "$HOME/storage/downloads/Bubbles145.zip" install145

This creates ~/.bubbles-141/Bubbles145.zip and adds ~/BubblesOS/brain/bubbles_145.py when the brain directory exists. It requires no database migration, new backup, network inference, or service. It leaves the previous launcher and adapter in place. A different file at either new destination stops installation. Use the explicit install145 action. The default action remains the original backup and setup.

    python -I -B "$HOME/.bubbles-141/Bubbles145.zip" chat

Try a subject name, then “What is its purpose?” or “What does it do?” The adapter searches documents and indexed statements for the named subject. It accepts a limited set of explicit purpose phrases and action verbs attached to that subject. Each answer quotes separate matching sentences. Evidence counts are distinct returned statements, not a count of independent sources. A count query checks both documents and memories for incompatible amounts. When a query has no adequate evidence the chat clears its topic.

Use “explore” before or after a group of keywords to search for those words in any order in one local sentence. There is no external search or background teaching. A gap indicates that the bounded search did not return an adequate match. Stored text can be inaccurate, and literal subject matching can miss paraphrases. The previous Script 141 commands below remain available for recovery and rollback. For Script 145 in BubblesOS import bubbles_145 instead of bubbles_141. No automatic production routing is changed.

## Script 141 setup and recovery

Run on the same private Termux account that owns the trusted Script 140 lab. Python 3.10+ with SQLite is required. Use one existing terminal. From the QuantaPhi checkout run

    python -I -B src/bubbles141

The standalone ZIP accepts the same arguments. Leave it zipped.

    python -I "$HOME/storage/downloads/Bubbles141.zip"

### While workers are running

If the exact copy stops with “Lab changed during backup”, use live setup from this revision. Choose one command according to where the code is stored.

    python -I -B src/bubbles141 live
    python -I "$HOME/storage/downloads/Bubbles141Live.zip" live

Use backup-live in place of live for a backup alone. The original setup and backup actions still require an unchanged tree.

Live mode captures each SQLite database in its own committed read transaction. A writer can advance between databases. For an exact common point across databases, use the original mode when writers are idle. Live mode folds committed changes into the database copies. It omits SQLite coordination and journal files from the result. Existing read locks may delay a capture, and rollback-mode writers can briefly wait for readers. The backup loop has a 180-second limit per database. No worker is killed. SQLite can create or refresh coordination files for read-only access.

A growing .log, .jsonl or .ndjson file is copied through its initial length. The same bytes must match on a second read. CHECK LOG TAILS means at least one saved prefix lacks a final newline. Inspect its final record before restarting a log consumer on a restored copy. Changing regular files, rewritten log prefixes, path replacements and added or removed files stop the capture. Credentials and filenames stay out of the receipt.

Treat BACKUP OK as verification of the captured files and SQLite integrity. A pre-existing damaged transaction log can prevent SQLite from seeing historical rows. Compare the aggregate counts with a trusted prior checkpoint before relying on this backup. A live backup cannot repair earlier corruption.

### Exact setup

Setup exits after it completes the following steps.

1. Copy the contents of ~/omni-index-lab into a fresh ~/.bubbles-141/ID/lab directory. The directory also has a sibling manifest.json. The printed ID selects a backup. Keep the manifest hash separately for later comparison.
2. Compare file hashes, modes, link targets and the directory tree. Run SQLite integrity checks on disposable copies with their WAL or rollback files. Read aggregate counts from atomic_memory.db and unified_index.db on those copies. Unknown means the expected schema was absent. This cannot establish that prior data was correct or that Master Hydrogen checks passed.
3. Ask about the existing synthetic Silver Atlas case. Check overview, direct count, pronoun follow-up and a fresh context. The expected value appears only in the diagnostic and test fixtures. No document is loaded or learned by the exam. An unresolved diagnostic exits 2 and still permits the opt-in adapter. An import or database failure stops setup.
4. Install the Python ZIP in ~/.bubbles-141 and add bubbles_141.py in ~/BubblesOS/brain when that directory exists. Existing different files stop installation. Nothing starts automatically. Missing BubblesOS leaves a working standalone app. Existing gateways, the interactive bubbles_unified.py loop, document intake, the mouth and workers keep their prior configuration.

## Backup and recovery

The backup is private plaintext on this device. It includes hidden files, which might contain sensitive information. Keep the entire directory out of Git, shared storage and chat. It cannot protect against losing the phone. No files outside the lab are backed up. Absolute links, escaping links and special files stop the copy. Active changes can interrupt a full snapshot. Retry during a quiet interval or choose live mode. No writer is killed. A matched copy is retained even if later SQLite checks fail. Treat only BACKUP OK as a verified snapshot. Every setup or backup creates a separate copy.

    python -I "$HOME/storage/downloads/Bubbles141.zip" backup
    python -I "$HOME/.bubbles-141/Bubbles141.zip" verify BACKUP_ID
    python -I "$HOME/.bubbles-141/Bubbles141.zip" restore BACKUP_ID

Replace BACKUP_ID with the printed ID. Use the downloaded ZIP for verification or recovery if setup did not install. Restore requires a new ~/omni-index-lab-restored-BACKUP_ID directory and never switches the live directory. A file hash detects changes relative to the manifest. Protect the original hash independently. Verification does not authenticate a changed manifest or prove that a database has every historical record.

## Local recall

    python -I "$HOME/.bubbles-141/Bubbles141.zip" exam
    python -I "$HOME/.bubbles-141/Bubbles141.zip" chat

Try “What do you know about Silver Atlas?” then “How many records does it contain?” Type /reset to clear the subject or /exit to close. The adapter carries a single explicit topic in memory. It handles a limited set of English follow-ups for counts, purpose, authorship and location. It quotes retained text and labels it unverified. Check original documents for accuracy. Keep credentials and sensitive queries out of chat. Filters cannot identify every secret.

The opt-in BubblesOS module exposes answer(question), ask(question, prior="") and request(question, prior=""). From a trusted local QuantaPhi Node process, import askLocalBrain from ../brain-unified-adapter.mjs. Both request and askLocalBrain return reply, status, evidence and topic. Pass only the preceding result's topic as prior in that same conversation. Clear it on reset or account change. No global session state, HTTP listener, visitor access, model service, cloud fallback or outbound messaging is included.

Questions pass through stdin. The child runs the installed natural_recall.answer, document_recall.recall, purpose_indexxer.terms and answer_constructor.construct in the lab, with SQLite read-only connections. SQLite may create or refresh WAL coordination files. Python audit hooks reject common network, subprocess and write attempts. These safeguards assume trusted lab code and interpreter. They do not isolate malicious native code. No signal processing or physical communications are involved.

To revert, stop using the new entry points. No database restore is necessary. Leave the private snapshots intact.

## Source checks from the repository root

    python3 -m unittest discover -s src/test -p 'test*.py'
    node --test src/test/brain-{unified-adapter,local-sqlite,mem0-adapter,langgraph-adapter}.test.mjs

The tests use isolated temporary homes, synthetic module contracts, and the repository's actual OmniIndexLab for a checkpoint and next-experiment comparison. They cannot certify a phone installation.
