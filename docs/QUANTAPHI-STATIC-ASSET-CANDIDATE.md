# Existing site static-delivery candidate · #1110 / #1907

The public `quantaphi-site` gateway currently executes a Worker and usually a
GitHub fetch for each requested page/resource. A cached response inside the
Worker still requires that Worker invocation. Cloudflare documents static asset
requests as free and unlimited when the Worker is not invoked:
https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/

This source change builds a **candidate only**, using Node's standard library,
the exact local Git commit and no network requests or package installation:

```sh
cd ~/QuantaPhi
node --test test/site-static-assets.test.mjs test/quantaphi-text-proxy.test.mjs
node scripts/build-site-static-assets.mjs --source "$(git rev-parse HEAD)" --output "$HOME/.infinity/quantaphi-assets-$(date -u +%Y%m%dT%H%M%SZ)"
```

The output directory must be new and its parent must already exist. The command
does not fetch, reset, clean or overwrite the checkout or an earlier candidate.
Uncommitted work is preserved; candidate bytes come from the pinned commit.
The output contains `assets/`, `manifest.json` and a partial `assets-config.json`.
Only `assets/` is a possible public upload. The manifest/config are not included
in that upload. Every admitted file has its exact SHA-256 and byte count recorded.

Admission follows the public homepage's explicit asset references, static
module imports, stylesheet references and literal image/font paths. It rejects
symlinks, hidden/server/test/work/credential paths, private/auth/wallet resources,
untracked files, outside origins, arbitrary HTML links and oversized output.
No original database, credentials, owner data, audio or video is copied.

The existing gateway selects older immutable source versions from `v` query
parameters. In particular, its two 20261009 selectors affect nearly every JS/CSS
resource; its 20261019 selector also affects the homepage. Static asset routing
does not distinguish those queries. The builder probes every existing version
selector and **excludes** paths whose source or routing can vary. It also keeps
all HTML on the existing gateway, preserving GA4 injection, canonical behavior,
APK withdrawal, query-dependent Bubbles embedding and page security headers.
The current safe candidate is therefore public binary images/fonts only, not a
full frontend migration. It provides no claim of homepage or signed-chat
availability during the request cap, or a 95% reduction in site invocations.

Before activation, independently review the manifest and preserve the existing
Worker script, runtime, routes, custom domains, every service/storage/secret
binding and all security controls. The partial asset configuration uses
`run_worker_first=false`, `html_handling=none`, `not_found_handling=none`:
only matching admitted assets bypass script execution; other requests retain
the existing Worker. Generated host redirects retain canonical `.org` URLs,
and generated headers retain revalidation and `nosniff`.

No new site, deployment workflow or automatic production activation is added.
The existing read-only text-proxy CI job checks the builder. Deployment upload,
selected version, binding parity, real asset headers, canonical redirects,
legacy version-pin routes, dynamic auth/wallet denials and request consumption
must each be verified before claiming a release. A release must also handle
future asset refreshes so public images do not silently stop following the
published source. This repository does not yet contain the site's production
release configuration; reconstruct it from the verified current deployment.

Rollback before activation means keeping the candidate untouched or discarding
only its generated directory. After an authorized activation, promote the
recorded preceding version through the existing release procedure; retain every
original binding and all data. This build-only code performs neither action.

The next request-volume improvement needs an explicitly reviewed replacement of
the legacy query-pin contract or query-aware delivery outside the Worker. That
semantics change is deliberately not part of this candidate.
