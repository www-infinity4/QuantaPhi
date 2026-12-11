# Watson engineering connection — #1907

## Verified configuration, 2026-12-06 UTC

The primary account's `bubbles-tools` has `WATSON_OWNER_AI_TOKEN`.
The active Brain has neither that token nor `WATSON_WRITER_PROVIDER`.
`runWriterInference` therefore selects the original `WRITER_AI` account.
The service bindings for Bubbles, Brain, tools and their storage exist.
This discrepancy does not prove the sole cause of the owner's iteration-2 stop.

| Worker | Observed active version | Evidence |
| --- | --- | --- |
| infinity-brain-clock | ef2aefce-3068-486c-a300-a61b7133f150 | 100% deployment fc5d8253-d604-4226-bd5f-28bc3f083774; source annotation bd18b88d05a0f9ab7996fc9460309c82c7635d0f |
| bubbles-tools | 67f45a5e-3237-42cd-9f93-083d5ae53fa2 | 100% deployment abc7a45c-f432-4744-a4f7-0632754bd8c8 |

Latest source uploads or Worker `modified_on` dates do not establish the version
serving traffic. Separate GETs of deployments and exact version resources supplied
these observations. The public tools and cloud-browser health endpoints returned
200; the Brain's public `/health` returned 404. No inference was sent during this
configuration inspection.

## Source repair

The private `WatsonWriter` named WorkerEntrypoint calls the existing token's
fixed Watson account and GPT model allowlist. `entrypoint.mjs` reexports the
unchanged public tool gateway. It does not add an HTTP inference endpoint.
`runWriterInference` selects the service only with the explicit
`WATSON_WRITER_PROVIDER=watson-service` configuration. Service failures return
fixed codes; quota and throttle evidence survive RPC without retries, original
account fallback, exception text or copying credentials into the Brain.

The Brain remains responsible for owner/session authorization, repository scope,
leases before/after direct inference, current provider cooldown, durable GitHub
receipts and wallet evidence. Existing account-agnostic cooldown records still
apply until expiry; changing providers does not clear or bypass them. The current
Brain's optional embedding binding also remains intact.

## Ordered release gate

1. Review the immutable source head and passing target CI, including private
   service, owner/lease, quota, public HTTP denial and binding preservation tests.
   Obtain production release approval. This is a credential-sensitive connection.
2. Merging changes under `workers/bubbles-tools/**` can start the existing enabled
   QuantaPhi `deploy-bubbles-semantic-tools.yml` production workflow. Its ordinary
   Wrangler config resolves `entrypoint.mjs`. Account for that deployment when
   approving a merge; do not call the merge source-only.
3. Verify that tool deployment's source, exact version, existing binding identities
   and retained Watson token. Require the named `WatsonWriter` export in the
   reviewed uploaded bundle. Default public gateway health alone cannot prove it.
4. The existing `brain-clock-stage-verified.yml` stages the Brain with zero traffic.
   Its comparator admits only the exact new Watson provider/service pair and the
   previously permitted Bubble Bits flag. All original identities remain equal.
   Reject a wrong service, entrypoint, environment, extra secret or partial pair.
5. Promote that independently verified Brain candidate only after the tool
   capability is available and release approval is established. Read back the
   exact deployed source and all binding identities. No D1/DO migration is needed.
6. Use the existing authenticated owner adapter for one read-only repository task,
   requiring more than two actual model/tool steps and durable operation receipts.
   Stop on the first failure; preserve any existing cooldown. A public signed
   assist/result answer cannot establish owner engineering access. Test the
   existing signed conversation path separately if conversational acceptance is
   also claimed.

The older Moltnook `bubbles-tools-release.yml` pins a historical source and rewrites
only `main = "worker.mjs"` into an absolute path in its temporary config. Do not use
that helper for this release without a separately reviewed source-pin and path
update. The enabled QuantaPhi deploy workflow above accepts the actual config.

Before changes, record both previous versions. If Brain verification fails, restore
the recorded Brain version first. Remove/roll back the tool capability only after
the active Brain no longer references it. Never clear consent, identity, lease,
cooldown, receipt or wallet records to make a probe succeed.

## Evidence and remaining acceptance

The regression first failed on old source with original-account inference.
After the patch, 195 local checks passed. The integration fixture makes four model
calls and three read-only GitHub operations through the actual adapter, using
synthetic providers. It is not a live Bubbles or Cloudflare model receipt.
An independent local source reviewer approved source advancement and verified
24 focused checks before the final additional lease/cooldown regression.

Exact-head GitHub CI, merge, deployment, live owner engineering and Android
acceptance are separate receipts. This file does not claim any of them occurred.

Cloudflare RPC contract:
https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/rpc/
