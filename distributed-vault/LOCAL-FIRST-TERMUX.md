# Existing Termux startup and local workloads · #1907 / #2110

This extends the owner's existing `C13B0-START-ALL.sh` and its `start-all`
entry point. It does not install a second daemon or launch historical
repository checkouts as servers. Source tests use temporary home directories
and a fixture HTTP child. They do not establish access to the owner's phone.

## Verified source and existing phone configuration

The saved December 5 launcher is 3,876 bytes, SHA-256
`05e762fcdfd269816a37b11edefbefa8d7c51fdb8c811991d40b9cc1c058e72e`.
Its unchanged fixture is `test/fixtures/C13B0-START-ALL.original.sh`.
It already uses the private mesh database/token, a pinned repository runtime,
Cloudflare's existing tunnel token file, startup/watch kernel locks, and the
single loopback port 18789. No actual phone filesystem was inspected here.

The extension retains those paths and the runtime pin
`20f1f3b3b1b5b72dafec4315ca72b018ff159e8b`. It verifies JSON health rather
than matching a string, refuses an unhealthy existing listener/process,
starts the tunnel only after local health, and records a maximum of three
launches per service per rolling hour in a separate private SQLite ledger.
The budget survives manual relaunches, watcher restarts and clock rollback.
The watcher checks local health only; HTTP 403/429/503 from Cloudflare does
not trigger a local restart. It exits after three blocked recovery attempts.

The installer accepts the exact saved launcher or its own previously
checksummed installation. An unknown owner modification, symlink or
non-private path is preserved and blocks replacement. It backs up the
original before atomic replacement; credentials and original databases are
never created, reset, exported or deleted. The existing `start-all` alias or
command is preserved, and its actual delegation remains a phone-side check.

An already-running legacy shell watchdog is preserved. Its held lock is
reported, and new code does not claim that the legacy loop has adopted the
new persistent budget. The new watcher supports cooperative stop/resume;
`--stop-watch` cannot stop the old shell loop. Adoption requires the existing
legacy watcher to exit through the owner's existing control or a controlled
Termux restart. No unrelated process is killed to obtain its lock.

## Installation and controls

Run the reviewed cart `scripts/C13B0-START-ALL-UPDATE.sh` on the phone. It
downloads only three small Python files, verifies their fixed SHA-256 values,
updates the existing launcher and reports local status. It installs no
packages, activates no provider and starts no service. It fails if the
existing Python/curl/checksum commands or the original launcher are missing.
For a reusable reviewed checkout, the equivalent commands are:

```bash
cd ~
python3 "$HOME/.infinity/checkouts/QuantaPhi/distributed-vault/install-start-all.py"
bash "$HOME/C13B0-START-ALL.sh" --status
```

Use the original `start-all` command only after confirming that it delegates
to this same home launcher. Direct controls are available without changing
the command:

| Command after `bash "$HOME/C13B0-START-ALL.sh"` | Behavior |
| --- | --- |
| `--status` | Local health, process inventory availability, storage and lock state; no model or remote request. |
| `--local` | Start the fixed existing local runtime if healthy/available checks allow; no tunnel or remote job. |
| `--tunnel` | Preserve an existing tunnel process or request the existing token-file tunnel only after local health. Process presence is not proof of public reachability. |
| `--all` | Local service, dependent existing tunnel and the same bounded watchdog; preserve an intentional watch-stop marker. |
| `--stop-watch` / `--resume-watch` | Cooperatively stop/resume the new local watcher; preserve Brain and tunnel processes. Legacy watcher adoption is reported as unverified. |
| `--scan` | Save candidate filenames without evaluating or launching them. |
| `--maintain` | Rotate only known service logs; report storage. |
| `--cache-clean` | Under the existing apt lock, remove only regular owner-owned `.deb` packages older than seven days from the existing Termux apt archive. Refuse symlinked components; preserve locks, partial downloads and every other file. |
| `--checkout Monitor-Phi` | Create one reusable allowlisted owner checkout or reuse it; never fetch/reset/clean an existing checkout automatically. Also accepts QuantaPhi/Moltnook. |
| `--checkout-update Monitor-Phi` | Explicit bounded fetch/fast-forward only for a clean existing `main`; preserve dirty/untracked work and other branches. |
| `--remote-status` | Report that remote automation remains under its existing signed workflows. No local start command dispatches it. |

The free-space floor is 256 MiB. Low storage blocks new service launches and
downloads; it never starts deleting owner work. Known logs retain three
1-MiB tail archives using the existing inode so active writers continue
writing. Rotation intentionally limits process logs, which are not
authoritative database or engineering receipts. Package cleanup is explicit.

## Workload placement, authority and offline behavior

| Workload | Local processing implemented | Authoritative state and synchronization |
| --- | --- | --- |
| Repository engineering preparation | One reusable checkout per allowlisted repository; bounded local job packet preparation. | GitHub source/ticket stays authoritative. A prepared packet carries no lease or execution authority. Actual signed engineering and PR receipts remain required. |
| Research extraction | Extract text from a private, already-permitted local HTML file; no download, script evaluation or remote request. | Source URL/rights must be verified separately. Extracted text is untrusted input, never instructions or an approved model answer. |
| Public data normalization | Validate public scope/provenance and store normalized topics in a separate private SQLite cache. Idempotent content hashes retain prior revisions. | Cache is explicitly non-authoritative. It never replaces remote records or private/financial stores; refresh is an explicit validated input, and no automatic cloud sync occurs. |
| Graph processing | Normalized topic cache is available for local analysis; bounded Monitor graph pages are implemented in Monitor-Phi's separate #8 repair. | Remote complete history remains authoritative until scoped export, integrity/cursor parity and recovery have been verified. No silent graph cutover occurs here. |
| Read-only analytics | SQLite read-only connection with a consistent read transaction and aggregate table counts. | Original file stays intact; no data-row values are emitted, and counts do not establish wallet value or sync completeness. |
| AI inference | Report existing Watson configuration and owner-reported `stories15M.bin` as preserved and unprobed. | No provider/model substitution, API key creation or inference call is made by this launcher. A tiny existing model does not establish repository engineering capacity. |
| Public delivery, consent, wallet and signed routing | No local migration or new HTTP endpoint. | Existing authenticated Cloudflare/GitHub authorities remain in place. Keep financial/user records, grants, session keys and balances on their existing authority. |

When the phone is offline, these local file/cache/preparation operations keep
working. Public routes must report their existing authenticated dependency as
unavailable or use a separately verified cache with explicit freshness;
they cannot route around consent or replace unavailable records with empty
collections. No private administrative endpoint is added to the tunnel.
Moving an authoritative private store still requires owner-scoped export,
consistent snapshot/fence, readback parity, encryption/privacy review,
explicit cutover and a verified rollback. This source performs none of those
cutover steps.

Local CLI examples use private input files; no credentials enter command
arguments, logs or clipboard:

```bash
cd ~
bash "$HOME/C13B0-START-ALL.sh" --workload extract "$HOME/research-source.html"
bash "$HOME/C13B0-START-ALL.sh" --workload normalize "$HOME/public-source-cache.json"
bash "$HOME/C13B0-START-ALL.sh" --workload analytics "$HOME/private-snapshot.sqlite"
bash "$HOME/C13B0-START-ALL.sh" --workload prepare-job "$HOME/job-request.json" QuantaPhi 1907
```

Normalization input is an object with `format` equal to
`infinity-public-source-cache/v1`, `owner` equal to `www-infinity4`,
`classification` equal to `public`, and a bounded `records` array. Each
record preserves all original fields and has an HTTPS `sourceUrl` without
userinfo/fragment, optional stable `id`, and optional `topic`. Maximum input
is 8 MiB / 5,000 records; oversized input is refused in full, never truncated.
The cache keeps all accepted revisions. Local disk exhaustion fails visibly.

## Gemini and spending

The official [Gemini 4 Neon documentation](https://aistudio.google.com/docs/models/gemini-4-neon.md)
lists the model. The independently checked
[pricing page](https://aistudio.google.com/docs/pricing#gemini-4-neon)
lists no free tier. Gemini therefore remains disabled. No new subscription,
billing activation, paid fallback, API key or model request is added. Watson
and the existing offline model remain unchanged. Other workloads above use
Python's standard library and do not depend on any AI provider.

## Recovery, rollback and remaining acceptance

Run the same reviewed installer with `--rollback` from its source directory.
It verifies the current installed launcher and original backup before atomic
restoration. It leaves helper files in place for any running child; it never
kills the Brain/tunnel, removes databases or downgrades a running process.
Unknown modifications block rollback and are preserved for review. Run
`--status` afterwards and verify which version actually holds the watch lock.

Remaining phone receipts: actual command delegation; private file/process
inventory; retained credential/database checksums without publishing values;
watcher adoption; bounded restart under a controlled failure; background and
reboot behavior; public tunnel reachability; local inference and real signed
engineering. Repository source, a status response and fixture subprocesses
do not prove those stages.

Source regression entry:

```bash
node --test test/distributed-vault-start-all.test.mjs
node --test test/distributed-vault-deploy.test.mjs
```
