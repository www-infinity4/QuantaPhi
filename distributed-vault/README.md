# Infinity App Shards — static GitHub + application-managed storage pilot

This is a **tested, local-only prototype** under existing [QuantaPhi #2110](https://github.com/www-infinity4/QuantaPhi/issues/2110). It is not a replacement for a live server, not a production backup, and not an active network of devices. No Cloudflare, StarQuest, Quants, wallets, credentials, DNS, or user-account records are moved by this code.

## Purpose

The repository distributes software and a **synthetic** encrypted test fragment. Installed app instances may hold encrypted file fragments inside their own sandboxed cache, like any normal app's cache. The application never needs access to people's personal photos, contacts, documents, or other applications. Cache bytes are app data, but the device owner can still inspect or erase them through ordinary app/storage controls. There is no covert background phone access or per-fragment permission dialog.

- Owner **encrypts the entire file locally** with AES-256-GCM and a randomly generated 256-bit key and IV; the key stays private.
- The ciphertext is divided into **N distinct nonempty fragments**, each indexed and SHA-256-checked. Up to 4,096 fragments are supported; default CLI example uses **1,000**.
- A coordinator can create a cryptographically shuffled **placement proposal** for online app instances that report `appCacheReady:true` and sufficient `maxShardBytes`. Each app gets no more than one fragment of that file. Replication requires more app instances.
- App-side `AppShardCache` stores only fragment records in origin-scoped IndexedDB, with an 8 MiB default cache bound, 7-day expiry, opt-out/pause, and clear. No private encryption keys, filenames, personal account records or plaintext are stored by that module.
- Recovery requires the private key and **one verified copy of every distinct fragment**. A duplicate/altered/missing shard fails closed.

**Important limitation:** this is an **N-of-N** fragment split, *not* a threshold Reed–Solomon scheme or secret sharing. If one index has no available replica, the file cannot be recovered. Thousands of unreliable phones alone do not provide reliable storage. App uninstall, OS eviction, offline peers, and users clearing app data are expected conditions. A future phase needs repair/re-replication, durable encrypted owner backups, healthy peer discovery, authenticated transfer, replay limits, and a tested error-correcting or threshold code before any live migration. The only protection against someone reading recovered plaintext is AES-GCM with the owner-held key—not the mere scattering of fragments.

## Termux / Python-independent Node 22 CLI (no npm required)

Run from the repository checkout. Example with a file you own:

```bash
node distributed-vault/vault-cli.mjs pack ~/my-video.mp4 ~/my-shards ~/my-private-vault.key.json 1000
node distributed-vault/vault-cli.mjs plan ~/my-shards/manifest.json ~/app-nodes.json 2 ~/placement.json
node distributed-vault/vault-cli.mjs restore ~/my-shards/manifest.json ~/my-shards ~/my-private-vault.key.json ~/restored-video.mp4
```

The `app-nodes.json` file is a locally supplied list of real, app-registered available nodes, for example:

```json
[
  {"id":"app-01","appCacheReady":true,"maxShardBytes":65536},
  {"id":"app-02","appCacheReady":true,"maxShardBytes":65536}
]
```

For 1,000 fragments and 2 replicas you need **at least 2,000 different eligible app instances**, not 2,000 random IDs in a file. **The planner cannot prove those nodes are real or online yet.** It makes a proposal and **does not transfer fragments**. Never publish the private key file or upload it to public GitHub, including Actions logs/artifacts. Keep the key in a private backed-up Termux directory rather than shared storage. The CLI only supports files up to 64 MiB and reads the full file into memory, so this is not suitable for large production archives yet.

The `pack` command refuses an existing fragment directory. The `restore` command refuses to overwrite an existing output. The key is written with owner-only file permissions where the OS supports them.

## App-owned browser cache pilot

The preview page `distributed-vault/index.html` runs as a static app and uses `app-cache.mjs`. On an eligible browser it fetches only the repository's bundled **synthetic test shard** into its origin's IndexedDB when opened. A visible page reports cached fragments and bytes, and provides **Pause app caching** and **Clear vault storage** controls. Pausing the setting persists in that browser where localStorage is available. Clearing vault cache leaves unrelated app cookies and other data untouched.

There is **no general phone data permission**, no access to other apps, no person-identifying data in the sample shard, no hidden uploads, no server connection, and no automatic exchange with other phones. Browser cache behavior must be verified on actual Android before declaring device acceptance.

## Source verification

```bash
node --test test/distributed-vault.test.mjs test/distributed-vault-app-cache.test.mjs test/distributed-vault-app-page.test.mjs test/distributed-vault-cli.test.mjs
```

The existing `.github/workflows/distributed-vault-tests.yml` must pass on the exact PR head. Document test-run receipts separately from merged, live web, and physical Android proof.

## Next engineering gates (not implemented)

1. Define a stable cryptographically authenticated peer identity and ownership of each app instance. Never infer a real phone from a row in the placement JSON.
2. Choose a transport and rendezvous service with explicit cost, uptime, bandwidth, battery and privacy limits; GitHub Pages serves static files, not a permanently active coordinator or TCP/WebRTC signaling server. GitHub Actions is bounded/scheduled compute.
3. Store only ciphertext on nodes; send one fragment per participating app via authenticated transport with receipts and bounded retention.
4. Support loss: encrypted backups, availability checks, error correction, dynamic replica repair, rollback and key rotation. Avoid touching financial/identity systems.
5. Verify multi-device recovery under missing/offline/evicted nodes, account separation, actual Android cache controls, origin permissions, and independent security review.
6. Only then consider moving a safe non-identity workload from Cloudflare under issue #2110's staged cutover gates.

No production migration or bill cancellation is authorized by this prototype.

## Phase 2 — owner-hosted repository mesh server (PR #2115)

`mesh-server.mjs`, `mesh-runner.mjs`, `mesh-owner.mjs`, `mesh-peer.mjs` and `mesh-app.html` add a **runnable localhost coordinator** with durable local SQLite metadata and encrypted shard copies. This is the repository-built server software; **GitHub repos do not themselves run permanent background servers**. The machine running `mesh-runner.mjs` must remain powered, online and backed up. Node 22's `node:sqlite` is experimental and must be validated on the chosen owner host.

### Run on owner-controlled Termux or computer, without npm

Generate a strong owner token once with Python; save it in a private local secret manager, not GitHub:

```bash
cd ~/QuantaPhi
export MESH_OWNER_TOKEN="$(python3 -c 'import secrets; print(secrets.token_urlsafe(48))')"
export MESH_DB="$HOME/.quantaphi-mesh/mesh.sqlite"
node distributed-vault/mesh-runner.mjs
```

In **another terminal** on that machine, with the same owner token:

```bash
export MESH_API_URL="http://127.0.0.1:8789"
node distributed-vault/mesh-owner.mjs enroll 524288
node distributed-vault/mesh-owner.mjs publish "$HOME/my-encrypted-shards"
node distributed-vault/mesh-owner.mjs status
node distributed-vault/mesh-owner.mjs repair
```

The `enroll` result is a separate private per-app credential. Provide it to that installed app **privately**; never add it to a public page, repository, log, QR screenshot, or source file. The enrolled device opens `https://YOUR-VERIFIED-OWNER-HOST/app` after a real HTTPS certificate has been installed and the hostname verified. One-time app enrollment permits automatic encryption-fragment caching while the page runs; no per-fragment storage permission is needed. A device can pause caching or clear its app fragments. The server reassigns a lost fragment to other available app caches, temporarily avoiding an app that just reported its copy missing.

The server is intentionally loopback-only by default. Binding to a real public address requires `MESH_TLS_CERT` and `MESH_TLS_KEY` for direct HTTPS, with valid certificate/hostname and network/firewall configuration. Do not expose the HTTP loopback port directly to the Internet. The served app uses same-origin APIs (no broad cross-origin permission). App/phone availability is intermittent; background work is **not** promised.

The coordinator's SQLite file holds **ciphertext only** for fragments, metadata, hash receipts and hashed per-app credentials, never plaintext D1 records or file decryption keys. That owner-hosted encrypted repository is the repair source when a phone cache is erased. Keep it privately backed up too. A cache report is not hardware attestation; cloneable tokens, malicious clients, multi-node outages, corrupted host disks and offline phones remain future security and reliability tests. Never use this as the only copy of financial or identity records.

### Private D1 migration staging

The private offline migration tool `d1-stage.py` can import a legitimate *owner-provided* D1 SQL export into a new SQLite file, check its SQLite integrity, split it into independently hashed chunks, and restore byte-identical SQLite from them. **No actual D1 account data has been exported, transferred, imported or switched by this PR.** The live D1 quota and storage exhaustion must be resolved before attempting an authorized export; use the provider's official supported export mechanism and keep all snapshots out of public GitHub.

```bash
python3 distributed-vault/d1-stage.py import-sql "$HOME/private-export.sql" "$HOME/private-mirror.sqlite"
python3 distributed-vault/d1-stage.py chunk "$HOME/private-mirror.sqlite" "$HOME/private-db-chunks" 16777216
python3 distributed-vault/d1-stage.py restore "$HOME/private-db-chunks" "$HOME/verified-mirror.sqlite"
```

**Private chunks are unencrypted.** Before any transfer to app caches, encrypt each chunk with the existing `vault-cli.mjs pack` command into its **own** fragment manifest and keep each chunk's private AES-GCM key separately. Publish only the encrypted fragment folders with `mesh-owner.mjs publish`. For a larger database, repeat across each chunk and verify every key/manifest. Never upload a raw `.sqlite`, `.sql`, private key or plain chunk to a public GitHub repo.

The current server provides a durable **encrypted backup/fragment coordinator**, not a production SQL API compatible with Cloudflare D1. To replace live D1 queries, Bubbles/StarQuest requires a verified stateful SQL host, carefully migrated tables, authenticated per-user APIs, write ordering and dual-read reconciliation, leases, backups and a reversible cutover. The user did not authorize data destruction, billing changes, token resets or DNS changes.

### Regression tests

```bash
node --test test/distributed-vault*.test.mjs
```

The CI runs the SQLite coordinator, HTTP tests, lost-phone-cache repair, credential isolation, encrypted recovery across restart, D1 SQL import and private SQLite chunk restore using **synthetic** data. Results are not physical Android/production receipts.

### App-use pattern placement

The server now uses **coarse, server-observed availability of its own enrolled app cache** to decide where newly encrypted fragments should go. A valid app heartbeat counts at most once in a one-minute activity window. Caches active in more distinct windows are preferred; caches reporting lost fragments are deprioritized. Equal scores retain stable enrollment order. The server does not request browsing history, screen time, location, contacts, or data from other apps. Heartbeat windows are capped at 100 and are **not** evidence of a genuine unique physical phone or a guarantee of future availability.

This is a lightweight heuristic. It cannot wake a phone, evade Android background limits, or restore missing ciphertext from a hash. The owner-held encrypted coordinator copy and multiple app replicas remain required until erasure coding and independent backup/recovery have been proven.


## Local Bubbles session catalog (review-stage)

`session-catalog.mjs` extends the existing explicitly exported personal archive. It does not sign in to Bubbles, retrieve protected accounts, discover devices, read other apps, execute tasks, or fetch source labels. The caller must already have lawful access to the selected records. A catalog account binding is a consistency label, not authentication.

- Append a selected session with an explicit session ID, a logical source label (letters, digits, dash or underscore), and the IDs of records already present in the archive. Each entry receives a sequential base-36 label, previous digest, and digest of the selected record contents. A duplicate identical append is idempotent; conflicting session IDs, reused records and altered entries fail.
- Seal the entire archive with its catalog using the existing AES-GCM personal backup. Choose a fresh private archive passphrase outside chat. Do not derive it from conversation words or the catalog labels. Do not publish the key, plaintext archive, or private catalog on GitHub.
- Store the last verified digest separately in trusted private storage if rollback detection is required. An internally valid older archive cannot be distinguished from a current archive without that independent checkpoint.
- Source labels are user-provided storage references, not actual geographic locations or verified remote availability. No physical location is collected.
- This is source-level local archive handling, not automatic conversation capture, a deployed login method, a Brain execution credential, or migration of live D1.

```js
import {appendSession,verifySessionCatalog,sealSessionArchive,openSessionArchive} from './session-catalog.mjs';
// archive is an existing consented personal archive, passphrase is supplied privately.
const updated = await appendSession(archive, {
  consent: true, sessionId: 'session-01', source: 'local-export-A',
  recordIds: ['message-01']
});
const checkpoint = await verifySessionCatalog(updated);
const sealed = await sealSessionArchive(updated, passphrase);
// Keep sealed and checkpoint privately; do not log the passphrase or plaintext.
const restored = await openSessionArchive(sealed, passphrase, checkpoint);
```

Focused test: `node --test test/distributed-vault-session-catalog.test.mjs`.

## Local Bubbles text-chat pilot (Cloudflare exit #2110)

On an owner-controlled computer with Node.js 22+ and a separately installed, running Ollama instance configured for local-only models, choose an already installed local model tag from `ollama list`. The repository does not download a model or start an inference runtime automatically. Verify that the inference runtime cannot forward requests externally before sending private information.

```bash
cd ~/QuantaPhi
ollama list
read -r MODEL
node distributed-vault/local-inference-probe.mjs "$MODEL"
printf '%s' 'Explain gravity in one sentence.' | node distributed-vault/local-inference-probe.mjs --chat "$MODEL"
node distributed-vault/local-chat-server.mjs "$MODEL"
```

Open `http://127.0.0.1:8790/` on the **same machine** while the server is running. The model tag entered after `read` must exactly match the installed model. The synthetic probe should return a verified local response; the second command should return a real text reply. The browser should render a new response, retain a failed message, and recover when the runtime is restarted. Stop the browser server with Ctrl+C.

The browser pilot has a same-origin restriction and binds to IPv4 loopback. It is not an owner-authenticated service: other local processes may access it. Never publish this port, reverse proxy it, or send account credentials, private source or wallet data to it. No conversation persistence or repository execution is implemented. Android/Termux compatibility of the underlying model runtime is not established; a phone cannot use a different computer's loopback address. A supported host and verified local model are still required.

Record the actual host platform, installed model tag, source SHA, probe result, successful ordinary reply, and runtime network-isolation result before considering a secure remote API. Do not publish private prompts or credentials in GitHub receipts. A passing fixture is not a real inference or deployment receipt.
