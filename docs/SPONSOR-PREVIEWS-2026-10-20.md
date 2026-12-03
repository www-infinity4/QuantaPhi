# QuantaPhi sponsor preview: Lazercat + Illicit SMOKOS Bruce Banner

Status: **INACTIVE – not licensed, not approved for advertising, and not a paid partnership. The concept routes are parked and are not publicly promoted.**

## Source identifiers
- Lazercat: https://lazercatcannabis.com/ . Reference brand artwork used on prototype page originates from product-assets.iheartjane.com (rights unverified).
- Illicit SMOKOS: https://www.illicitbrand.com/marijuana-flower-smokos-preroll-packs . Reference cassette-tin photograph comes from Illicit Gardens' official site (image-use permission unverified).
- Bruce Banner Smokos product listing: https://www.leafly.com/brands/illicit/products/illicit-bruce-banner-smokos-2pk-pre-rolls . The pictured cassette is a *hybrid product illustration*, not necessarily the exact two-pack edition pictured in every listing.
- Brand names and logos are their owners' trademarks. Do not represent this prototype as an authorized campaign.

## Scope
- Two existing QuantaPhi green arm positions: left -> Lazercat; right -> Illicit.
- Landing pages `/ads/lazercat/` and `/ads/illicit/` display only an inactive notice; they show no brand imagery, outbound links, or interaction tracking.
- The homepage arm positions are inert placeholders. Restore promotion only after all release prerequisites below have been verified.
- The D1 migration and event module are retained as unconnected draft artifacts. The production Worker route/binding has not been verified, and the parked pages emit no sponsor events.
- No client-side credit, payments, or payouts exist.

## Required before release
1. **BLOCKED — owner/issuer approval:** Obtain written creative and brand advertising permissions and confirm the correct imagery for each campaign, including the requested Lazercat artwork. No such approval is verified.
2. Review advertising regulations and platform/network policies for legal-age targeting and eligible jurisdictions; use a real gating/geo-compliance service rather than treating the self-confirmation as proof.
3. Complete advertiser attribution/affiliate contract with a real settlement webhook before promising purchase or Quant rewards. Never pay for unverified ad clicks or pretend that visiting a website creates revenue.
4. Clear sync/commercial rights to any **Bob Marley** recording. A YouTube consumer music embed is *not* evidence of a license to use a recording in a paid cannabis advertisement. The prototype intentionally has no autoplay track.
5. Provision D1 and bind `SPONSOR_EVENTS_DB`, apply `sponsor-events.sql`, deploy the Worker update and confirm real D1 receipts. If binding is absent, API returns 503 and no event is counted.
6. Verify real mobile viewer behavior, outbound open, accessibility and click-dedup with receipts before merge.

## Non-claims
No purchase conversion, payout, wallet mint, paid campaign, approved sponsor, licensed music, Cloudflare deployment, or live traffic is claimed by this PR.
