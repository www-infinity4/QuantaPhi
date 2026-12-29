# Bubbles on Termux

Run bash tools/C13B0-INDEXXER-2110.sh with authenticated gh and Python 3.10+.
The cart stages a verified private copy and attempts a local backup of the trusted lab.
Check free space first. For answers alone, from a trusted checkout run

    python3 -I -B -S src/indexxer_brain.py responses

Try “What is 15 percent of 80?” or “Tell me about North Star” followed by
“How many records does it have?” Use /reset between topics and /exit to quit.
For programs, pipe a JSON object with question and optional prior into the
respond subcommand. Keep the returned topic within that chat. No hosted model.
Only trusted local lab modules may be installed. Python process separation
does not sandbox malicious modules. Library evidence is unverified.

The Node askLocalBrain adapter uses Indexxer first with Script 141 fallback
on missing knowledge or unavailable lookup. Owner-only chat, ask and
askIndexxer retain file-building privileges. Never expose these to web users.

## Optional local wake queue

Leave disabled unless you have mu (Maildir Utils), a dedicated soju account
and a trusted private Termux home. This path uses an already running phone.
It cannot wake suspended Android hardware. No boot service is installed.

    wake() { python3 -I -B -S src/indexxer_wake.py "$@"; }
    wake init

Configure a separate soju instance with a non-admin user named bubbles,
no upstream networks and these directives, substituting the absolute path
of your home. Keep the socket inside the private directory created by init.

    listen unix:///data/data/com.termux/files/home/.bubbles-wake/soju.sock
    auth internal

Place that account's password (printable ASCII without spaces) in
~/.bubbles-wake/soju.pass with mode 600. Keep it out of shell history.
Start that instance using its private configuration. Test locally first.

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
24-hour expiry checks precede soju registration and a fresh PING/PONG.
Only a successful check opens the response subprocess pipe (the mod role).
No PRIVMSG, mail header, network text or shell command becomes a job.
Questions are independent. Keep the private answer files for deduplication.
Inspect failed or expired entries in mail/new if the queue stalls. Mail,
mu indexes and answers are private plaintext. Same-account processes are
trusted. Stop the listener with Ctrl-C. Exit the cart to roll back.
