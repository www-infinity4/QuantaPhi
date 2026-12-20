# Bubbles offline checkpoint backup

Experimental CLI for opaque, closed files up to 4 MiB. Requires Python 3.10+ and cryptography (tested with 50.0.0). Run python -m unittest -v here. No network service or paid inference.

Use private app storage, a dedicated empty queue and three preconfigured directories on independent devices in stable A B C order. Confirm mounts before every flush. Different paths alone cannot prove independence. Do not use shared writable folders. Keep existing backups during testing.

    python omni_backup.py keygen recovery.key
    python omni_backup.py queue recovery.key checkpoint.bin queue
    python omni_backup.py flush queue A B C
    python omni_backup.py restore recovery.key SNAPSHOT_ID restored.bin A B C

Save the printed snapshot ID with the version and date in a trusted offline catalog. Keep a separate secure offline copy of the key. Never commit either. A lost key or missing ID prevents recovery. Queue the reader rules, dictionary and journal separately as needed. Use consistent exports for databases.

Only schedule flush with a single worker. Exit 2 means incomplete replication, retry later. Each encrypted snapshot uses AES-256-GCM with a fresh nonce and a SHA-256 ID. Two data halves plus XOR parity permit recovery from any two intact parts. Read-back checks do not guarantee durable remote writes. No automatic verification after queue retirement. Restore opens a new file only. Check it with the original reader before switching. To roll back, stop scheduling flush and leave the original files and pending queue intact.
