# Bubbles on Termux

Run bash tools/C13B0-INDEXXER-2110.sh with authenticated gh and Python 3.10+.
Default chat skips live backup and replica access. Choose only one option.
Use --backup-live for a local copy and readback or --check-replicas for private
recovery verification. Each exits after the selected action.

    bash tools/C13B0-INDEXXER-2110.sh --network-check

This standalone diagnostic needs Python only. It checks PATH and verifies a
random UDP packet on an ephemeral loopback port using busybox nc, nc, then
Python as needed. It skips downloads, chat, recovery, and the real queue.
A loopback pass says nothing about LAN delivery, IRC, or Android sleep.

Check free space first. For answers alone, from a trusted checkout run

    python3 -I -B -S src/indexxer_brain.py responses

Try “What is 15 percent of 80?” or “Tell me about North Star” followed by
“How many records does it have?” Use /reset between topics and /exit to quit.
For programs, pipe a JSON object with question and optional prior into the
respond subcommand. Keep the returned topic within that chat. No hosted model.
Only trusted local lab modules may be installed. Python process separation
does not sandbox malicious modules. Library evidence is unverified.

The Node askLocalBrain adapter uses Indexxer first with Script 141 fallback
only on a knowledge gap. Unavailable lookup stays local and returns unavailable. Owner-only chat, ask and
askIndexxer retain file-building privileges. Never expose these to web users.

## Optional local wake queue

Leave disabled unless you have mu (Maildir Utils), a dedicated soju account
and a trusted private Termux home. This path uses an already running phone.
It cannot wake suspended Android hardware. No boot service is installed.

    wake() { python3 -I -B -S src/indexxer_wake.py "$@"; }
    wake init

Use a dedicated soju instance with two non-admin accounts, bubbles and
modcore. Use the actual absolute home path. The first listener is for
clients. The second is for local administration only. Protect the enclosing
directory with mode 700.

    listen unix:///data/data/com.termux/files/home/.bubbles-wake/soju.sock
    listen unix+admin:///data/data/com.termux/files/home/.bubbles-wake/admin.sock
    auth internal

This setup requires a separate running private IRC server. Configure its
Unix listener at ~/.bubbles-wake/upstream.sock with access limited to this
account. Never use the soju downstream or admin socket as the upstream.
If your server lacks Unix listener support, stop here. No public fallback.

Check the installed soju version and network help first. In the dedicated
instance's administrative console, for accounts without this network, run

    user run bubbles network create -addr irc+unix:///data/data/com.termux/files/home/.bubbles-wake/upstream.sock -name mod-core -nick bubbles
    user run modcore network create -addr irc+unix:///data/data/com.termux/files/home/.bubbles-wake/upstream.sock -name mod-core -nick modcore

Keep the two downstream passwords in ~/.bubbles-wake/soju.pass and
~/.bubbles-wake/modcore.pass respectively (mode 600, printable ASCII,
no spaces). Never paste credentials into logs or shell history. Run

    wake probe

Require PASS in both directions before testing the queue. The probe
authenticates two downstream users and exchanges a fresh random challenge
and acknowledgment by direct PRIVMSG. It never calls the answer process.
A successful probe proves delivery between the configured accounts. Check
the upstream server logs independently to establish the server path.
No real phone installation or Muse mod integration has been verified.

    printf '%s\n' 'What is 6 times 7?' | wake queue
    wake once

Read the printed ID's JSON under ~/.bubbles-wake/answers. Expect 42.
For loopback testing use two terminals in the same checkout.

    wake listen 127.0.0.1 02:00:00:00:00:01

    printf '%s\n' 'What is 9 plus 4?' | wake queue
    wol -i 127.0.0.1 -p 40009 02:00:00:00:00:01

For LAN use bind the specific phone IPv4 and send unicast to it.
A 102-byte magic packet requests one scan per 30 seconds. It carries no
authority. mu selects up to 32 candidates per pass. Local HMAC, ID and
24-hour expiry checks precede paired IRC delivery.
Only a successful check opens the response subprocess pipe for Indexxer.
No received PRIVMSG payload, mail header, network text or shell command becomes a job.
Questions are independent. Keep the private answer files for deduplication.
Inspect failed or expired entries in mail/new if the queue stalls. Mail,
mu indexes and answers are private plaintext. Same-account processes are
trusted. Stop the listener with Ctrl-C. Exit the cart to roll back.
