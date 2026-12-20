"""Deploy the reviewed wallet, customer-tool issuer and Brain using stdlib only.

No npm, Wrangler, balance import, secret export, database replacement or model call.
Activation requires the reviewed source to be merged and the browser assets live.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import subprocess
import sys
import urllib.error
import urllib.request
import uuid

ROOT = Path(__file__).resolve().parents[2]
ACCOUNT = "ef25728c096c6ba92cf510caa2058003"
BASELINES = {
    "unified-wallet": "b7898d97-4f94-4cad-8a21-efe1beb5a94f",
    "infinity-brain-clock": "cfedca71-b704-429d-8c00-0f0075022454",
    "bubbles-tools": "a9204932-d7bd-473f-8383-a1c28e05694d",
}
ENTRIES = {
    "unified-wallet": "workers/unified-wallet/worker.js",
    "infinity-brain-clock": "workers/infinity-brain-clock/worker.js",
    "bubbles-tools": "workers/bubbles-tools/worker.mjs",
}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def api(path, method="GET", data=None, content_type=None):
    if not path.startswith("/accounts/" + ACCOUNT + "/"):
        raise RuntimeError("Unexpected account or API path")
    token = os.environ.get("CLOUDFLARE_API_TOKEN") or os.environ.get("CF_TOKEN")
    reader = os.environ.get("CF_D1_READ_TOKEN")
    d1_query = re.fullmatch(r"/accounts/" + ACCOUNT + r"/d1/database/[a-fA-F0-9-]{36}/query", path)
    if reader and d1_query:
        if (method != "POST" or not isinstance(data, dict) or not set(data) <= {"sql", "params"}
                or not isinstance(data.get("sql"), str) or not re.match(r"\s*SELECT\b", data["sql"], re.I)
                or ";" in data["sql"] or not isinstance(data.get("params", []), list)):
            raise RuntimeError("The separate D1 credential is restricted to read-only SELECT verification")
        token = reader
    if not token:
        raise RuntimeError("CLOUDFLARE_API_TOKEN is missing in this Termux session; no production change was attempted")
    if isinstance(data, (dict, list)):
        data, content_type = json.dumps(data).encode(), "application/json"
    headers = {"Authorization": "Bearer " + token}
    if content_type:
        headers["Content-Type"] = content_type
    request = urllib.request.Request("https://api.cloudflare.com/client/v4" + path,
                                     data=data, headers=headers, method=method)
    try:
        with urllib.request.build_opener(NoRedirect).open(request, timeout=45) as response:
            result = json.load(response)
    except urllib.error.HTTPError as error:
        detail = ""
        if d1_query:
            try:
                errors = json.loads(error.read(65536)).get("errors", [])
                if any(item.get("code") == 7500 and re.search(r"Your account has exceeded D1's free tier daily row read limit\b", str(item.get("message", "")), re.I) for item in errors):
                    detail = " (D1 daily row-read quota reached)"
            except (ValueError, TypeError, AttributeError):
                pass
        raise RuntimeError("Cloudflare HTTP " + str(error.code) + detail + "; no write was automatically retried") from None
    if result.get("success") is not True:
        raise RuntimeError("Cloudflare did not confirm the operation; inspect the saved receipt before retrying")
    return result["result"]


def worker_path(name):
    return "/accounts/" + ACCOUNT + "/workers/scripts/" + name


def active(name):
    result = api(worker_path(name) + "/deployments")
    deployments = result.get("deployments", []) if isinstance(result, dict) else result
    if not deployments:
        raise RuntimeError("No existing production deployment: " + name)
    return deployments[0]["id"], deployments[0]["versions"]


def modules(entry):
    found = {}
    pending = [(ROOT / entry).resolve()]
    pattern = re.compile(r"(?:from\s*|import\s*\(\s*|import\s*)['\"](\.\.?/[^'\"\n]+)['\"]")
    while pending:
        path = pending.pop()
        name = path.relative_to(ROOT).as_posix()
        if name in found:
            continue
        data = path.read_bytes()
        if path.suffix not in (".mjs", ".js"):
            raise RuntimeError("Unsupported source module: " + name)
        found[name] = data
        pending.extend((path.parent / target).resolve() for target in pattern.findall(data.decode()))
    return found


def metadata(settings, replacements, entry, customer_secret=None):
    bindings = []
    for old in settings["bindings"]:
        if old["name"] in replacements:
            continue
        if old["type"] == "secret_text":
            bindings.append({"name": old["name"], "type": "inherit"})
        else:
            binding = dict(old)
            if binding["type"] == "d1" and "id" in binding:
                binding["database_id"] = binding.pop("id")
            bindings.append(binding)
    bindings.extend({"name": name, "type": "plain_text", "text": value} for name, value in replacements.items())
    if customer_secret:
        bindings.append({"name": "CUSTOMER_BIT_SECRET", "type": "secret_text", "text": customer_secret})
    return {"main_module": entry, "bindings": bindings,
            "compatibility_date": settings["compatibility_date"],
            "compatibility_flags": settings.get("compatibility_flags", []),
            "annotations": {"workers/message": "Reviewed C13B0 production wallet #1296; existing ledgers and namespaces retained"}}


def multipart(meta, source):
    boundary = "C13B0" + uuid.uuid4().hex
    parts = [("metadata", "application/json", json.dumps(meta).encode())]
    parts.extend((name, "application/javascript+module", value) for name, value in sorted(source.items()))
    body = bytearray()
    for name, kind, data in parts:
        body.extend(("--" + boundary + '\r\nContent-Disposition: form-data; name="' + name + '"; filename="' + name + '"\r\nContent-Type: ' + kind + "\r\n\r\n").encode())
        body.extend(data)
        body.extend(b"\r\n")
    body.extend(("--" + boundary + "--\r\n").encode())
    return bytes(body), "multipart/form-data; boundary=" + boundary


def bindings_by_name(settings):
    return {binding["name"]: binding for binding in settings["bindings"]}


def verify_preserved_bindings(before, actual, replacements):
    for name, binding in bindings_by_name(before).items():
        if actual.get(name, {}).get("type") != binding["type"]:
            raise RuntimeError("Binding preservation readback failed: " + name)
        for key in ["text", "service", "environment", "entrypoint", "namespace_id", "class_name"]:
            if key == "text" and name in replacements:
                continue
            if key in binding and actual[name].get(key) != binding[key]:
                raise RuntimeError("Binding target changed: " + name)
        if binding["type"] == "d1" and actual[name].get("database_id", actual[name].get("id")) != binding.get("database_id", binding.get("id")):
            raise RuntimeError("Database target changed: " + name)
    for name, value in replacements.items():
        if actual.get(name, {}).get("type") != "plain_text" or actual[name].get("text") != value:
            raise RuntimeError("Production variable readback failed: " + name)


def require_approved_source():
    subprocess.run(["git", "fetch", "origin", "main"], cwd=ROOT, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    subprocess.run(["git", "merge-base", "--is-ancestor", "HEAD", "origin/main"], cwd=ROOT, check=True)
    paths = {"bubbles-ai.js", "cloud-wallet-client.js"}
    for entry in ENTRIES.values():
        paths.update(modules(entry))
    for name in paths:
        committed = subprocess.check_output(["git", "show", "HEAD:" + name], cwd=ROOT)
        if committed != (ROOT / name).read_bytes():
            raise RuntimeError("Uncommitted runtime source: " + name)
    sha = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    prs = json.loads(subprocess.check_output(["gh", "api", "repos/www-infinity4/QuantaPhi/commits/" + sha + "/pulls"], cwd=ROOT, text=True))
    if not any(pr.get("merged_at") and pr.get("head", {}).get("sha") == sha for pr in prs):
        raise RuntimeError("No merged PR authorizes this exact source head")
    checks = json.loads(subprocess.check_output(["gh", "api", "repos/www-infinity4/QuantaPhi/commits/" + sha + "/check-runs?per_page=100"], cwd=ROOT, text=True))
    runs = checks.get("check_runs", [])
    if not runs or checks.get("total_count") != len(runs) or any(run.get("head_sha") != sha or run.get("status") != "completed" or run.get("conclusion") not in ["success", "neutral", "skipped"] for run in runs):
        raise RuntimeError("Exact-head GitHub CI has not passed")


def verify_public_asset(path, source, marker):
    if path not in ("bubbles-ai.js", "cloud-wallet-client.js", "wallet-runtime.js"):
        raise RuntimeError("Unexpected public asset: " + path)
    # Identify the same public release checker used by the site's existing smoke test.
    # No credentials, redirects, challenge solving, alternate origin, or relaxed comparison.
    request = urllib.request.Request(
        "https://quantaphi.org/" + path + "?wallet_release=" + uuid.uuid4().hex,
        headers={"User-Agent": "QuantaPhi-Bubbles-Release-Smoke/1.0",
                 "Accept": "application/javascript, text/javascript",
                 "Accept-Encoding": "identity", "Cache-Control": "no-cache"})
    try:
        with urllib.request.build_opener(NoRedirect).open(request, timeout=20) as response:
            if response.status != 200:
                raise RuntimeError("Browser asset unavailable: " + path + " HTTP " + str(response.status))
            published = response.read(len(source) + 1)
    except urllib.error.HTTPError as error:
        raise RuntimeError("Browser asset unavailable: " + path + " HTTP " + str(error.code)) from None
    if marker not in published or len(published) != len(source) or hashlib.sha256(published).digest() != hashlib.sha256(source).digest():
        raise RuntimeError("Browser release pending: " + path + ". Exact published bytes differ; no production activation attempted")
    print("PUBLIC ASSET VERIFIED:", path, hashlib.sha256(published).hexdigest(), flush=True)


def require_browser_release():
    for path, marker in [("bubbles-ai.js", b"queueBitVoucher"), ("cloud-wallet-client.js", b"infinity_pending_bit_vouchers_v2:")]:
        verify_public_asset(path, (ROOT / path).read_bytes(), marker)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--stage", action="store_true", help="Upload candidates without changing traffic or databases")
    args = parser.parse_args()
    os.umask(0o077)
    if not args.stage:
        require_approved_source()
        # This blocks old browser code from creating misattributed or unsigned credits.
        require_browser_release()
    snapshots = {}
    for name in ENTRIES:
        settings = api(worker_path(name) + "/settings")
        deployment = active(name)
        if deployment[1] != [{"version_id": BASELINES[name], "percentage": 100}]:
            raise RuntimeError("Production changed for " + name + "; preserve the current release and reconcile before updating")
        snapshots[name] = (settings, deployment)
    wallet = bindings_by_name(snapshots["unified-wallet"][0])
    for name in ["DB", "IDENTITY_DB", "BOT_WORK_SECRET", "WALLET_MASK_SECRET", "RECOVERY_OWNER_ACCOUNT_ID"]:
        if name not in wallet:
            raise RuntimeError("Required existing wallet binding missing: " + name)
    owner = wallet["RECOVERY_OWNER_ACCOUNT_ID"].get("text")
    if not owner:
        raise RuntimeError("Original owner wallet mapping unavailable")
    if wallet.get("PRODUCTION_OWNER_ACCOUNT_ID", {}).get("text", owner) != owner:
        raise RuntimeError("Production owner mapping conflict")
    identity_db = wallet["IDENTITY_DB"].get("database_id", wallet["IDENTITY_DB"].get("id"))
    owner_check = api("/accounts/" + ACCOUNT + "/d1/database/" + identity_db + "/query", "POST", {"sql": "SELECT id FROM accounts WHERE id=?1", "params": [owner]})
    if not owner_check or not owner_check[0].get("results"):
        raise RuntimeError("Original owner account was not verified")
    secret_presence = ["CUSTOMER_BIT_SECRET" in bindings_by_name(snapshots[name][0]) for name in ["unified-wallet", "bubbles-tools"]]
    if any(secret_presence) and not all(secret_presence):
        raise RuntimeError("Customer signing secret is present on only one service; preserve it and reconcile the incomplete release")
    customer_secret = None if all(secret_presence) else secrets.token_urlsafe(48)
    receipt = {"source_sha": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip(), "candidates": {}, "previous": {name: state[1][1] for name, state in snapshots.items()}, "activated": []}
    receipt_path = Path.home() / ".infinity" / "wallet-production" / ("release-" + uuid.uuid4().hex + ".json")
    receipt_path.parent.mkdir(parents=True, exist_ok=True)
    save = lambda: receipt_path.write_text(json.dumps(receipt, indent=2) + "\n")
    save()
    print("RECEIPT:", receipt_path)
    for name, entry in ENTRIES.items():
        values = {"BUBBLE_BITS_ENABLED": "1"}
        if name == "unified-wallet":
            values.update({"GITS_ENABLED": "1", "PRODUCTION_OWNER_ACCOUNT_ID": owner})
        meta = metadata(snapshots[name][0], values, entry,
                        customer_secret if name in ["unified-wallet", "bubbles-tools"] else None)
        if name == "unified-wallet":
            existing_verifier = bindings_by_name(snapshots[name][0]).get("GITS_VERIFIER")
            verifier = {"name": "GITS_VERIFIER", "type": "service", "service": "infinity-brain-clock", "environment": "production"}
            if existing_verifier and any(existing_verifier.get(key) != value for key, value in verifier.items() if key != "environment"):
                raise RuntimeError("Private commit verifier binding conflict")
            meta["bindings"] = [binding for binding in meta["bindings"] if binding["name"] != "GITS_VERIFIER"] + [verifier]
        body, content_type = multipart(meta, modules(entry))
        result = api(worker_path(name) + "/versions", "POST", body, content_type)
        version = result["id"]
        receipt["candidates"][name] = version
        save()
        proof = api(worker_path(name) + "/versions/" + version)
        actual = {binding["name"]: binding for binding in proof["resources"]["bindings"]}
        verify_preserved_bindings(snapshots[name][0], actual, values)
        if name == "unified-wallet":
            verifier = actual.get("GITS_VERIFIER", {})
            if verifier.get("type") != "service" or verifier.get("service") != "infinity-brain-clock" or verifier.get("entrypoint") or verifier.get("environment", "production") != "production":
                raise RuntimeError("Private commit verifier target readback failed")
        print("CANDIDATE VERIFIED:", name, version)
    if args.stage:
        print("CANDIDATES UPLOADED. Production traffic and balances unchanged.")
        return
    raise RuntimeError("Production promotion is held by the unresolved cross-writer release race in QuantaPhi PR #2197. Candidates are saved; no traffic or balance change was made. Resolve the exclusive release mechanism before promotion")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print("STOP:", str(error), file=sys.stderr)
        sys.exit(1)
