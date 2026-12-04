"""Owner-run Termux setup: private D1 token entry and existing release workflow."""
import argparse
import datetime
import getpass
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request
import uuid
import warnings

REPO = "www-infinity4/QuantaPhi"
ACCOUNT = "ef25728c096c6ba92cf510caa2058003"
WORKFLOW = "wallet-canary-release.yml"
WORKFLOW_PATH = ".github/workflows/" + WORKFLOW
SECRET = "CLOUDFLARE_D1_READ_TOKEN"
DATABASES = {
    "identity": ("a1a973b2-a37c-4e1c-b68e-a73803238206", "accounts"),
    "wallet": ("711b3e05-f318-4d30-9a67-4de2af92aa6d", "gits_commit_credits"),
}


class Stop(RuntimeError):
    pass


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def gh(arguments, secret_input=None):
    environment = dict(os.environ)
    for name in ("CF_TOKEN", "CLOUDFLARE_API_TOKEN", "CF_D1_READ_TOKEN", "GH_DEBUG"):
        environment.pop(name, None)
    environment["GH_PROMPT_DISABLED"] = "1"
    environment["GH_HOST"] = "github.com"
    result = subprocess.run(["gh", *arguments], input=secret_input, text=True,
                            stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                            env=environment, timeout=90)
    if result.returncode:
        if arguments[:2] == ["secret", "set"]:
            raise Stop("GitHub could not save the database token. Check repository secret permissions.")
        raise Stop("GitHub command failed. Check the existing Termux gh sign-in and repository access.")
    return result.stdout


def github(path):
    return json.loads(gh(["api", "repos/" + REPO + "/" + path]))


def verify_source(sha):
    if not re.fullmatch(r"[a-f0-9]{40}", sha):
        raise Stop("The reviewed release SHA is missing or invalid.")
    if github("git/ref/heads/main").get("object", {}).get("sha") != sha:
        raise Stop("Main changed after this script was prepared. Use the current reviewed release.")


def read_token():
    token = os.environ.get("CF_D1_READ_TOKEN", "")
    if not token:
        try:
            terminal = os.open("/dev/tty", os.O_RDWR)
            os.close(terminal)
            with warnings.catch_warnings():
                warnings.simplefilter("error", getpass.GetPassWarning)
                token = getpass.getpass("Paste primary Cloudflare API token (hidden), then Enter: ")
        except (OSError, EOFError, getpass.GetPassWarning):
            raise Stop("Private input is unavailable. Run the script directly in an interactive Termux terminal.") from None
    token = token.strip()
    if token.startswith("Bearer "):
        token = token[7:].strip()
    if not 20 <= len(token) <= 2048 or any(ord(char) < 33 or ord(char) > 126 for char in token):
        raise Stop("The token format is invalid. Enter only the API token at the hidden prompt.")
    return token


def probe_database(token, name):
    database, table = DATABASES[name]
    request = urllib.request.Request(
        "https://api.cloudflare.com/client/v4/accounts/" + ACCOUNT + "/d1/database/" + database + "/query",
        data=json.dumps({"sql": "SELECT EXISTS(SELECT 1 FROM " + table + " LIMIT 1) AS readable"}).encode(),
        headers={"Authorization": "Bearer " + token, "Content-Type": "application/json"}, method="POST")
    status = 200
    try:
        with urllib.request.build_opener(NoRedirect).open(request, timeout=30) as response:
            raw = response.read(65537)
    except urllib.error.HTTPError as error:
        status = error.code
        raw = error.read(65537)
    if len(raw) > 65536:
        raise Stop("Cloudflare returned an oversized database response. Nothing was saved.")
    try:
        value = json.loads(raw)
    except (ValueError, TypeError):
        raise Stop("Cloudflare returned an unreadable database response. Nothing was saved.") from None
    if not isinstance(value, dict):
        raise Stop("Cloudflare returned an invalid database envelope. Nothing was saved.")
    errors = value.get("errors", [])
    if not isinstance(errors, list):
        raise Stop("Cloudflare returned an invalid database error envelope. Nothing was saved.")
    quota = any(item.get("code") == 7500 and re.search(
        r"Your account has exceeded D1's free tier daily row read limit\b",
        str(item.get("message", "")), re.I) for item in errors if isinstance(item, dict))
    if status == 400 and value.get("success") is False and quota:
        return "daily_limit_access_unverified"
    if status in (401, 403):
        raise Stop("This token cannot read the primary account's databases. It needs D1 Read access.")
    result = value.get("result", []) if isinstance(value, dict) else []
    rows = result[0].get("results", []) if isinstance(result, list) and len(result) == 1 and isinstance(result[0], dict) else []
    if status != 200 or value.get("success") is not True or not isinstance(rows, list) or len(rows) != 1 or not isinstance(rows[0], dict) or rows[0].get("readable") not in (0, 1):
        raise Stop("The " + name + " database read failed. Nothing was saved; no release was requested.")
    return "read_verified"


def validate_run(run, sha, action, request_id):
    if (run.get("head_sha") != sha or run.get("head_branch") != "main"
            or run.get("event") != "workflow_dispatch" or run.get("path") != WORKFLOW_PATH
            or run.get("repository", {}).get("full_name") != REPO
            or run.get("display_title") != action + " " + request_id):
        raise Stop("The workflow receipt does not match this release request.")


def dispatch(action, sha, request_id, exclusive=False):
    verify_source(sha)
    arguments = ["workflow", "run", WORKFLOW, "--repo", REPO, "--ref", "main",
                 "-f", "action=" + action, "-f", "confirmation=APPROVE", "-f", "request_id=" + request_id,
                 "-f", "expected_source_sha=" + sha]
    if action == "SETTLEMENT_ACTIVATE":
        if not exclusive:
            raise Stop("Activation requires the operator's EXCLUSIVE declaration after other deployments stop.")
        arguments += ["-f", "external_writers_paused=EXCLUSIVE"]
    elif action != "SETTLEMENT_PREFLIGHT":
        raise Stop("Unsupported release action.")
    gh(arguments)  # One dispatch only; never automatically retry an uncertain write.
    for _ in range(20):
        runs = github("actions/workflows/" + WORKFLOW + "/runs?event=workflow_dispatch&branch=main&per_page=30")
        matches = [run for run in runs.get("workflow_runs", []) if run.get("display_title") == action + " " + request_id]
        if len(matches) == 1:
            validate_run(matches[0], sha, action, request_id)
            return matches[0]["id"]
        if len(matches) > 1:
            raise Stop("Duplicate dispatch receipts found. Inspect the request ID before taking another action.")
        time.sleep(3)
    raise Stop("Dispatch outcome is unconfirmed. Inspect request " + request_id + "; do not dispatch again blindly.")


def wait_for_run(run_id, sha, action, request_id):
    deadline = time.monotonic() + 1200
    previous = None
    while time.monotonic() < deadline:
        run = github("actions/runs/" + str(run_id))
        validate_run(run, sha, action, request_id)
        state = run.get("status")
        if state != previous:
            print("STEP " + ("7" if action == "SETTLEMENT_ACTIVATE" else "6") + ": GitHub " + str(state), flush=True)
            previous = state
        if state == "completed":
            logs = gh(["run", "view", str(run_id), "--repo", REPO, "--log"])
            if run.get("conclusion") != "success":
                if "D1 daily row-read quota reached" in logs:
                    raise Stop("The daily database read limit still blocks release. Retry preflight after the limit resets.")
                if "Release credential needs D1 Read" in logs or "Cloudflare HTTP 403" in logs:
                    raise Stop("The saved database token still lacks the required D1 Read access.")
                if "Production drift:" in logs or "Reviewed source mismatch" in logs:
                    raise Stop("The production/source state changed. Release stopped before an unsafe promotion.")
                raise Stop("The release check failed. Inspect the workflow receipt; activation is not verified.")
            if "PREFLIGHT PASSED:" not in logs:
                raise Stop("A successful workflow did not contain a verified settlement preflight receipt.")
            deployments = dict(re.findall(r"VERIFIED DEPLOYMENT\s+(unified-wallet|infinity-brain-clock)\s+([a-f0-9-]{36})", logs))
            if action == "SETTLEMENT_ACTIVATE" and set(deployments) != {"unified-wallet", "infinity-brain-clock"}:
                raise Stop("The workflow lacks both deployment readbacks. Inspect actual traffic before retrying.")
            return deployments
        time.sleep(10)
    raise Stop("The workflow is still pending. Inspect its receipt before requesting another release.")


def verify_previous_preflight(sha):
    runs = github("actions/workflows/" + WORKFLOW + "/runs?event=workflow_dispatch&branch=main&per_page=30")
    for run in runs.get("workflow_runs", []):
        title = run.get("display_title", "")
        if title.startswith("SETTLEMENT_PREFLIGHT ") and run.get("head_sha") == sha and run.get("conclusion") == "success" and run.get("status") == "completed":
            validate_run(run, sha, "SETTLEMENT_PREFLIGHT", title.split(" ", 1)[1])
            wait_for_run(run["id"], sha, "SETTLEMENT_PREFLIGHT", title.split(" ", 1)[1])
            return run["id"]
    raise Stop("Complete a successful token-repair preflight before requesting activation.")


def save_receipt(receipt):
    directory = Path.home() / ".infinity" / "wallet-token-repair"
    directory.mkdir(parents=True, exist_ok=True, mode=0o700)
    path = directory / ("receipt-" + receipt["request_id"] + ".json")
    descriptor = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(descriptor, "w") as output:
        json.dump(receipt, output, indent=2)
        output.write("\n")


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--release", required=True)
    parser.add_argument("--activate", choices=["EXCLUSIVE"])
    args = parser.parse_args(argv)
    os.umask(0o077)
    receipt = {"request_id": uuid.uuid4().hex, "release_sha": args.release,
               "started_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
               "token_stored": False, "token_storage_attempted": False,
               "activation_requested": False, "state": "starting"}
    try:
        if not shutil.which("gh"):
            raise Stop("The existing gh command is missing. No packages or credentials were changed.")
        user = json.loads(gh(["api", "user"]))
        if user.get("login", "").casefold() != "www-infinity4":
            raise Stop("Use the existing www-infinity4 GitHub sign-in in Termux.")
        verify_source(args.release)
        if args.activate:
            receipt["preflight_run_id"] = verify_previous_preflight(args.release)
            action = "SETTLEMENT_ACTIVATE"
            receipt["activation_requested"] = True
        else:
            print("STEP 6: Checking primary Cloudflare database access", flush=True)
            token = read_token()
            receipt["database_checks"] = {name: probe_database(token, name) for name in DATABASES}
            if "daily_limit_access_unverified" in receipt["database_checks"].values():
                print("STEP 6: Daily read limit observed; actual read access remains unverified", flush=True)
            verify_source(args.release)
            receipt["token_storage_attempted"] = True
            receipt["state"] = "token_storage_intent"
            save_receipt(receipt)
            gh(["secret", "set", SECRET, "--repo", REPO], secret_input=token)
            token = None
            receipt["token_stored"] = True
            print("STEP 6: Database token saved privately; existing deployment token preserved", flush=True)
            action = "SETTLEMENT_PREFLIGHT"
        receipt["action"] = action
        receipt["state"] = "dispatch_intent"
        save_receipt(receipt)
        run_id = dispatch(action, args.release, receipt["request_id"], exclusive=bool(args.activate))
        receipt["run_id"] = run_id
        receipt["run_url"] = "https://github.com/" + REPO + "/actions/runs/" + str(run_id)
        receipt["state"] = "dispatched"
        save_receipt(receipt)
        print(receipt["run_url"], flush=True)
        receipt["deployments"] = wait_for_run(run_id, args.release, action, receipt["request_id"])
        receipt["state"] = "traffic_verified" if args.activate else "preflight_verified"
        save_receipt(receipt)
        if args.activate:
            print("STEP 7 PASSED: Wallet and Brain deployments verified. Genuine credits and wallet/chat acceptance remain to verify.")
        else:
            print("STEP 6 PASSED. After stopping all other Wallet/Brain deployments, run the same script with --activate EXCLUSIVE for Step 7.")
        return 0
    except (Stop, OSError, ValueError, subprocess.TimeoutExpired, KeyboardInterrupt) as error:
        receipt["state"] = "blocked"
        receipt["reason"] = str(error) if isinstance(error, Stop) else "Interrupted or unavailable service; inspect the receipt before retrying."
        save_receipt(receipt)
        print("STOP: " + receipt["reason"], file=sys.stderr)
        if receipt.get("run_url"):
            print(receipt["run_url"], file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
