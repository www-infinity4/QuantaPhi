# Indexxer repair (Dec 27)

Kris's rule, exact: containment means the holder is numerically
smaller than its payload — `contains(holder, payload)` implies
`holder < payload`. It is an implication, not an equivalence:
12 < 25 alone does not make 12 contain 25. Only an explicitly
constructed edge contains. The chain 12 -> 13 -> 25 is consistent,
and an unconnected 25 in the same index is not contained by 12.

## Components

- `RecursiveContainmentIndexxer` — preserved API (`add_root`,
  `spawn_child`, `contains_direct`, `contains_transitive`,
  `expand_recursive`), immutable nodes, atomic validate-then-swap
  mutations. Failed expansion (budget, invalid edge, branching cap,
  injected failure) leaves the original node table object unchanged.
- `RecursiveAppendageSystem` — Guido integration: arm/leg templates
  (`AppendageTemplate`, integer reach/payload budgets), grasp/release
  simulation receipts, physical motion disabled.
- `build_tree(spec, budget=...)` — nested spec to system, atomic.
- `PrimaryIndexxerEngine` — exact inverted index over documents and
  records: token positions + char offsets, term/phrase search,
  reindex with no stale postings, provenance-bound manifest export.
- `MetaIndexxerEngine` — indexes manifests, not source text:
  fingerprint/structure validation, cross-manifest node/document/
  provenance lookup, dependency closure/impact, duplicate and
  fingerprint-collision detection. Re-ingest of an identical
  manifest is a no-op; an updated manifest under the same id
  replaces atomically, so coverage never double-counts and the
  digest is never stale.
- `RegisterMachine`, `KnowledgeVault`, `ProvenanceRecord`,
  `OriginKind`, `AppendageKind`, `ConstructionError`,
  `manifest_digest` — preserved pasted API names.

## The four repairs

1. Fingerprints cover the full graph (ids, values, parents,
   children, payloads, branching factors, roles, origin/appendage
   kinds, full provenance including `source_ref` and `config`,
   dependency edges, roots), canonical JSON + SHA-256. Listing
   order does not change the fingerprint; missing-vs-empty
   structural entries canonicalize identically.
2. Branching factors and budgets are non-negative integers only —
   bool, float, string, and negative values are rejected, including
   budget keys inside provenance config. A branching factor caps
   direct children; `None` is unbounded, `0` is a leaf.
3. Provenance is strict: exact schema, nonempty
   source/actor/source_ref, timezone-aware ISO-8601 timestamp,
   `derived_from` references that exist with no self/duplicate/
   cycle, and the digest recomputes from the record fields plus the
   subject payload — a manually forged digest is rejected. Digest
   binding is integrity, not authority: it detects mismatch and
   tampering, it does not prove who recorded anything.
4. Dependency edges are derived from children (single stored
   structure) and manifest import requires exact agreement —
   subsets, supersets, reversed edges, `extra_edges`, and
   parent/children disagreement are all rejected.
   `verify_inventory()` re-checks unique IDs, key/id match,
   parent/children/edge agreement, no dangling/duplicate/self/
   cycle, holder<payload on every explicit edge, roots and depth
   consistency, and provenance validity.

## Limits

Deterministic offline model. Not autonomous code generation, not
proven Omni S0, no awake claim. Payload values are stored and
queryable (`payload_values`, `contains_payload_value`) as explicit
enclosures, distinct from node containment edges. Phone run and
Kris tap owed before anything is called live or accepted.

## Latest exact-value repair

- `expand_atomic(root_id="n12", root_value=12,
  root_payloads=(13, 25))` stores and retrieves exactly `(13, 25)`,
  never a generated `(112,)`. Supplied payload order is preserved
  through retrieval, serialization (`serialize()`), and restoration
  (`restore()`); canonical fingerprints sort only for identity.
- Generated descendants receive payloads only from explicitly
  supplied `payload_offsets`; the default is no generated payloads.
  The old silent `value + 10` payload generation in
  `expand_recursive` is removed. Offsets never overwrite supplied
  root/existing payloads. Duplicate payload values are rejected;
  bool/float/str/None are never coerced to integers.
- Deep immutability: frozen nodes and provenance records, tuple-only
  children/payloads/derived_from, recursively frozen provenance
  config, mapping-proxy views of committed tables, and deep-copy
  exports. External mutation cannot alter committed state.
- Every dictionary key is verified against its node/document/
  manifest/vault/template/machine identity in `verify_inventory()`
  and manifest import.
- Expansion budgets are precomputed with cap-safe arithmetic before
  plan/child allocation; an allocation-hook regression test proves
  over-budget expansions allocate no child nodes.
- Fingerprints are canonical under equivalent node/children/
  payload/edge/root/document/posting listing order, while different
  graphs still differ.
- Verification includes 10,000 deterministic randomized containment
  operations (seed 20261227) against an independent dict reference
  model in the test file: valid/invalid insertion, expansion,
  queries, serialization/restoration, and rollback, with state
  compared after every operation.
