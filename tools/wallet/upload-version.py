import os
import json
import uuid
import hashlib
import subprocess
import urllib.request
from pathlib import Path

root = Path("workers/unified-wallet")
manifest = json.loads(
    (root / "release-manifest.json").read_text()
)

rollback = manifest["rollback_version"]

required = {
    "DB": "d1",
    "IDENTITY_DB": "d1",
    "BOT_WORK_SECRET": "secret_text",
    "WALLET_MASK_SECRET": "secret_text",
    "RECOVERY_ACCESS_AUD": "plain_text",
    "RECOVERY_ACCESS_ISSUER": "plain_text",
    "RECOVERY_OWNER_ACCOUNT_ID": "plain_text",
    "RECOVERY_OWNER_EMAIL": "plain_text"
}

base = (
    "https://api.cloudflare.com/client/v4"
    "/accounts/" + os.environ["CF_ACCOUNT"]
    + "/workers/scripts/unified-wallet"
)

def api(path, body=None, content_type=None):
    headers = {
        "Authorization": "Bearer " + os.environ["CF_TOKEN"]
    }

    if content_type:
        headers["Content-Type"] = content_type

    req = urllib.request.Request(
        base + path,
        data=body,
        headers=headers,
        method="POST" if body is not None else "GET"
    )

    with urllib.request.urlopen(req, timeout=60) as r:
        data = json.load(r)

    if not data.get("success"):
        raise RuntimeError("Cloudflare request failed")

    return data["result"]

def active_version():
    deployments = api("/deployments")

    if isinstance(deployments, dict):
        deployments = deployments["deployments"]

    active = deployments[0]["versions"]

    assert len(active) == 1
    assert active[0]["percentage"] == 100

    return active[0]["version_id"]

def latest_version():
    versions = api("/versions")

    if isinstance(versions, dict):
        versions = versions["items"]

    return max(
        versions,
        key=lambda v: v["metadata"]["created_on"]
    )["id"]

print("===== PRODUCTION GUARDS =====")

assert active_version() == rollback
assert latest_version() == rollback

settings = api("/settings")

assert settings["compatibility_date"] == "2026-10-10"
assert settings.get("compatibility_flags", []) == []

actual = {
    b["name"]: b["type"]
    for b in settings["bindings"]
}

assert actual == required

print("ALL EIGHT BINDINGS VERIFIED")

print("===== SOURCE INTEGRITY =====")

for name, digest in manifest["modules"].items():
    data = (root / name).read_bytes()
    assert hashlib.sha256(data).hexdigest() == digest

print("MODULE CHECKSUMS VERIFIED")

sha = subprocess.check_output(
    ["git", "rev-parse", "HEAD"],
    text=True
).strip()

metadata = {
    "main_module": "worker.js",
    "compatibility_date": "2026-10-10",
    "compatibility_flags": [],
    "bindings": [
        {
            "name": name,
            "type": "inherit",
            "version_id": "latest"
        }
        for name in sorted(required)
    ],
    "annotations": {
        "workers/commit_sha": sha,
        "workers/message":
            "Unified wallet privacy release"
    }
}

boundary = uuid.uuid4().hex
parts = []

def part(name, content, mime, filename=None):
    disposition = (
        'Content-Disposition: form-data; name="'
        + name + '"'
    )

    if filename:
        disposition += '; filename="' + filename + '"'

    parts.append(
        (
            "--" + boundary + "\r\n"
            + disposition + "\r\n"
            + "Content-Type: " + mime + "\r\n\r\n"
        ).encode() + content + b"\r\n"
    )

part(
    "metadata",
    json.dumps(metadata).encode(),
    "application/json"
)

for name in sorted(manifest["modules"]):
    part(
        name,
        (root / name).read_bytes(),
        "application/javascript+module",
        name
    )

body = b"".join(parts)
body += ("--" + boundary + "--\r\n").encode()

assert active_version() == rollback
assert latest_version() == rollback

print("===== UPLOAD VERSION ONLY =====")

result = api(
    "/versions",
    body,
    "multipart/form-data; boundary=" + boundary
)

version = result["id"]

print("UPLOADED VERSION:", version)

assert version != rollback
assert active_version() == rollback

print("PRODUCTION TRAFFIC UNCHANGED")
print("ROLLBACK VERSION:", rollback)
print("SOURCE COMMIT:", sha)
print("VERSION UPLOAD COMPLETE")
