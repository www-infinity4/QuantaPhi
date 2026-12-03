import os
import json
import urllib.request

candidate = "eb7a038a-daa3-4e1f-94c9-d271c7f51c0e"
rollback = "b7898d97-4f94-4cad-8a21-efe1beb5a94f"

base = (
    "https://api.cloudflare.com/client/v4"
    "/accounts/" + os.environ["CF_ACCOUNT"]
    + "/workers/scripts/unified-wallet"
)

def read(path):
    req = urllib.request.Request(
        base + path,
        headers={
            "Authorization":
                "Bearer " + os.environ["CF_TOKEN"]
        }
    )

    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.load(r)

    if not data.get("success"):
        raise RuntimeError("Readback failed")

    return data["result"]

def require(condition, message):
    if not condition:
        raise RuntimeError(message)

print("===== INDEPENDENT VERSION READBACK =====")

old = read("/versions/" + rollback)
new = read("/versions/" + candidate)

require(old["id"] == rollback, "Rollback mismatch")
require(new["id"] == candidate, "Candidate mismatch")

old_resources = old["resources"]
new_resources = new["resources"]

def bindings(resources):
    return {
        b["name"]: b
        for b in resources["bindings"]
    }

before = bindings(old_resources)
after = bindings(new_resources)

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

require(set(before) == set(required),
        "Rollback binding inventory mismatch")

require(set(after) == set(required),
        "Candidate binding inventory mismatch")

for name, kind in required.items():
    require(before[name]["type"] == kind,
            "Rollback binding type mismatch")

    require(after[name]["type"] == kind,
            "Candidate binding type mismatch")

    if kind == "d1":
        old_id = before[name].get(
            "database_id", before[name].get("id")
        )
        new_id = after[name].get(
            "database_id", after[name].get("id")
        )

        require(bool(old_id) and old_id == new_id,
                "Database binding mismatch")

    elif kind == "plain_text":
        require("text" in before[name],
                "Original variable unavailable")
        require("text" in after[name],
                "Candidate variable unavailable")
        require(before[name]["text"] == after[name]["text"],
                "Variable value mismatch")

    print("VERIFIED:", name, kind)

require(
    old_resources.get("script_runtime") ==
    new_resources.get("script_runtime"),
    "Runtime settings mismatch"
)

require(
    old_resources["script"].get("handlers") ==
    new_resources["script"].get("handlers"),
    "Worker handlers changed"
)

deployments = read("/deployments")

if isinstance(deployments, dict):
    deployments = deployments["deployments"]

active = deployments[0]["versions"]

require(len(active) == 1,
        "Unexpected split deployment")

require(active[0]["percentage"] == 100,
        "Unexpected traffic allocation")

require(active[0]["version_id"] == rollback,
        "Production version changed")

print("CANDIDATE:", candidate)
print("ACTIVE:", rollback)
print("ALL EIGHT CANDIDATE BINDINGS VERIFIED")
print("DATABASE TARGETS PRESERVED")
print("PLAIN TEXT SETTINGS PRESERVED")
print("RUNTIME SETTINGS PRESERVED")
print("SECRET BINDING TYPES VERIFIED")
print("PRODUCTION TRAFFIC UNCHANGED")
print("CANDIDATE READBACK COMPLETE")
