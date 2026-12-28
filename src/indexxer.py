"""Indexxer repair packet (Dec 27).

Preserved API names: OriginKind, AppendageKind, ConstructionError,
ProvenanceRecord, RegisterMachine, KnowledgeVault,
RecursiveAppendageSystem, build_tree, manifest_digest,
PrimaryIndexxerEngine, MetaIndexxerEngine.  The earlier containment
API (add_root / spawn_child / contains_direct / contains_transitive /
expand_recursive) is preserved on RecursiveContainmentIndexxer, which
RecursiveAppendageSystem extends.

Repairs:
1. Manifest fingerprints (manifest_digest) cover the full graph:
   node ids/values/parents/ordered children/payloads/branching
   factors/roles/origin+appendage kinds/full provenance (including
   source_ref and config)/dependency edges/roots, canonical JSON,
   SHA-256.  Different graphs do not share a fingerprint input.
2. Branching factors and budgets must be non-negative integers;
   bool/float/str/negative rejected.  Branching factor caps direct
   children (None = unbounded, 0 = leaf), enforced atomically.
3. Provenance is strict: exact schema incl. source_ref and config,
   nonempty source/actor/source_ref, timezone-aware ISO-8601
   timestamp, derived_from refs that exist (no self/duplicate/cycle),
   and the digest is bound to the subject payload -- a manually
   forged digest that does not recompute from source/actor/time/
   derived_from/source_ref/config/subject is rejected.  (Binding is
   integrity, not authority: anyone can recompute a digest, so this
   detects mismatch/tampering, it does not prove who recorded it.)
4. Dependency edges and children can never disagree: children are
   the single stored structure, edges are derived, mutations are
   validate-then-apply, and manifest import requires the edge set
   to equal the derived set exactly (subset, superset/extra_edges,
   reversed, parent/children mismatch all rejected).
   verify_inventory() re-checks all of this on demand.

PrimaryIndexxerEngine indexes source documents/records: exact
(case-sensitive) inverted index with token positions + char offsets,
term/phrase search, reindex without stale postings, provenance,
manifest export.  MetaIndexxerEngine indexes manifests themselves:
fingerprint/structure validation on intake, cross-manifest
node/document/provenance lookup, dependency closure/impact,
duplicate/collision detection, re-ingest replaces without
double-counting coverage or leaving a stale digest.  Meta has no
term/phrase search over source text; Primary has no closure/impact.

Containment rule (Kris, Dec 27): contains(holder, payload) implies
holder value < payload value.  Implication, not equivalence: only
recorded edges contain.  Deterministic, offline, stdlib only.

Latest repair: supplied numerical values are never silently replaced
or generated.  In particular expand_atomic(root_value=12,
root_payloads=(13, 25)) stores and retrieves exactly (13, 25), never
a generated (112,).  Payload offsets are used only when explicitly
supplied, only for newly generated descendants, and never overwrite
supplied payloads.  Duplicate payload values are rejected explicitly.
Expansion node requirements are precomputed with cap-safe arithmetic
before plan/child allocation.  Committed collections are exposed only
as mapping proxies / tuples / deep copies.
"""

from __future__ import annotations

import copy
import hashlib
import json
import math
import re
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
from types import MappingProxyType
from typing import Dict, Iterable, List, Mapping, Optional, Set, Tuple

CONTAINMENT_SCHEMA = "recursive-containment-indexxer/1"
PRIMARY_SCHEMA = "primary-indexxer/1"
ALLOWED_ROLES = frozenset({"generic", "primary", "meta"})
_DIGEST_RE = re.compile(r"[0-9a-fA-F]{64}\Z")
_TOKEN_RE = re.compile(r"\S+")


class ConstructionError(ValueError):
    """Base error for all Indexxer construction/validation failures."""


class ContainmentInvariantError(ConstructionError):
    """Containment structure violates holder < payload or capacity."""


class ProvenanceError(ConstructionError):
    """Provenance record fails strict validation or digest binding."""


class ManifestError(ConstructionError):
    """Manifest fails strict structural or fingerprint validation."""


class FingerprintCollisionError(ManifestError):
    """Same fingerprint presented for different manifest content."""


class OriginKind(str, Enum):
    ROOT = "root"
    SPAWNED = "spawned"


class AppendageKind(str, Enum):
    BRANCH = "branch"
    ARM = "arm"
    LEG = "leg"


# --------------------------------------------------------------------------
# Strict scalar validators
# --------------------------------------------------------------------------

def _is_int(value) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def _require_id(value, what="node_id") -> str:
    if not isinstance(value, str) or not value.strip():
        raise ConstructionError(f"{what} must be a nonempty string")
    return value


def _require_value(value, what="value") -> int:
    if not _is_int(value):
        raise ConstructionError(f"{what} must be an integer, got {value!r}")
    return value


def validate_branching_factor(branching_factor) -> Optional[int]:
    """None (unbounded) or int >= 0; caps direct children."""
    if branching_factor is None:
        return None
    if not _is_int(branching_factor):
        raise ConstructionError(
            f"branching_factor must be a non-negative integer or None, "
            f"got {branching_factor!r}"
        )
    if branching_factor < 0:
        raise ConstructionError(
            f"branching_factor must not be negative, got {branching_factor}"
        )
    return branching_factor


def validate_budget(budget, what="budget") -> Optional[int]:
    """Budgets: None (unbounded) or int >= 0. Bool/float rejected."""
    if budget is None:
        return None
    if not _is_int(budget):
        raise ConstructionError(
            f"{what} must be a non-negative integer or None, got {budget!r}"
        )
    if budget < 0:
        raise ConstructionError(f"{what} must not be negative, got {budget}")
    return budget


def _validate_payloads(value: int, payloads: Iterable[int]) -> Tuple[int, ...]:
    if isinstance(payloads, (str, bytes)) or not isinstance(payloads, Iterable):
        raise ConstructionError("payloads must be an iterable of integers")
    result = tuple(payloads)
    for payload in result:
        if not _is_int(payload):
            raise ConstructionError(f"payload values must be integers, got {payload!r}")
        if not value < payload:
            raise ConstructionError(
                f"Invalid payload containment: holder {value} must be < payload {payload}"
            )
    if len(set(result)) != len(result):
        raise ConstructionError("payload values must not contain duplicates")
    return result


def _validate_role(role) -> Optional[str]:
    if role is None:
        return None
    if role not in ALLOWED_ROLES:
        raise ConstructionError(
            f"role must be one of {sorted(ALLOWED_ROLES)} or None, got {role!r}"
        )
    return role


def _coerce_enum(enum_cls, value, what):
    if isinstance(value, enum_cls):
        return value
    try:
        return enum_cls(value)
    except (ValueError, TypeError):
        raise ConstructionError(
            f"{what} must be one of {[e.value for e in enum_cls]}, got {value!r}"
        )


def _validate_config(config) -> dict:
    if not isinstance(config, dict):
        raise ProvenanceError("provenance config must be an object")
    for key, val in config.items():
        if not isinstance(key, str) or not key.strip():
            raise ProvenanceError("provenance config keys must be nonempty strings")
        lowered = key.lower()
        if "budget" in lowered or lowered == "branching_factor":
            # bool/float budgets inside config are rejected, same as API.
            try:
                validate_budget(val, what=f"config {key}")
            except ConstructionError as exc:
                raise ProvenanceError(str(exc))
            if val is None:
                raise ProvenanceError(f"config {key} must be a non-negative integer")
        _validate_json_value(val, f"config {key}")
    return copy.deepcopy(config)


def _validate_json_value(val, what: str) -> None:
    if val is None or isinstance(val, (str, bool)):
        return
    if _is_int(val):
        return
    if isinstance(val, float):
        if not math.isfinite(val):
            raise ProvenanceError(f"{what} must be finite JSON, got {val!r}")
        return
    if isinstance(val, list):
        for item in val:
            _validate_json_value(item, what)
        return
    if isinstance(val, dict):
        for key, item in val.items():
            if not isinstance(key, str) or not key.strip():
                raise ProvenanceError(f"{what} keys must be nonempty strings")
            _validate_json_value(item, what)
        return
    raise ProvenanceError(f"{what} must be JSON data, got {type(val).__name__}")


def _freeze_json(value):
    """Recursively freeze JSON data: dict -> mapping proxy, list -> tuple."""
    if isinstance(value, Mapping):
        return MappingProxyType({
            key: _freeze_json(item) for key, item in value.items()
        })
    if isinstance(value, (list, tuple)):
        return tuple(_freeze_json(item) for item in value)
    return value


def _thaw_json(value):
    """Deep-copy frozen JSON data back to plain dicts/lists."""
    if isinstance(value, Mapping):
        return {key: _thaw_json(item) for key, item in value.items()}
    if isinstance(value, tuple):
        return [_thaw_json(item) for item in value]
    return copy.deepcopy(value)


# --------------------------------------------------------------------------
# Canonical fingerprint / manifest digest
# --------------------------------------------------------------------------

def canonical_fingerprint(payload: dict) -> str:
    canonical = json.dumps(
        payload, sort_keys=True, separators=(",", ":"), ensure_ascii=True
    ).encode("utf-8")
    return hashlib.sha256(canonical).hexdigest()


def _canonical_manifest_body(manifest: dict) -> dict:
    """Canonical form for digesting.

    Semantically equivalent listing order does not change identity:
    containment nodes/children/payloads/edges/roots and provenance
    derived_from sort; Primary documents/fields/postings sort.  A
    missing structural entry canonicalizes like an explicit empty
    one.  Values themselves are never altered, only listing order.
    """
    # Shallow top-level copy only: canonicalization replaces every
    # container it reorders and json.dumps never mutates the rest.
    # (Deep-copying the whole manifest here made fingerprinting the
    # dominant cost in the 10,000-operation randomized test.)
    body = {k: v for k, v in manifest.items() if k != "fingerprint"}
    if body.get("schema") == CONTAINMENT_SCHEMA and isinstance(
            body.get("nodes"), list):
        nodes = []
        for node in body["nodes"]:
            if isinstance(node, dict):
                node = dict(node)
                if isinstance(node.get("children"), list):
                    node["children"] = sorted(node["children"])
                else:
                    node.setdefault("children", [])
                if isinstance(node.get("payloads"), list):
                    node["payloads"] = sorted(node["payloads"])
                else:
                    node.setdefault("payloads", [])
                provenance = node.get("provenance")
                if isinstance(provenance, dict) and isinstance(
                        provenance.get("derived_from"), list):
                    provenance = dict(provenance)
                    provenance["derived_from"] = sorted(
                        provenance["derived_from"])
                    node["provenance"] = provenance
            nodes.append(node)
        nodes.sort(key=lambda n: n.get("node_id", "") if isinstance(n, dict) else "")
        body["nodes"] = nodes
        edges = body.get("dependency_edges") or []
        if isinstance(edges, list):
            body["dependency_edges"] = sorted(
                [list(edge) for edge in edges
                 if isinstance(edge, (list, tuple)) and len(edge) == 2]
            ) if all(isinstance(e, (list, tuple)) and len(e) == 2
                     for e in edges) else edges
        if "roots" not in body or body["roots"] is None:
            body["roots"] = sorted(
                node["node_id"] for node in nodes
                if isinstance(node, dict) and node.get("parent_id") is None
                and isinstance(node.get("node_id"), str)
            )
        elif isinstance(body["roots"], list):
            body["roots"] = sorted(body["roots"])
    elif body.get("schema") == PRIMARY_SCHEMA:
        documents = body.get("documents")
        if isinstance(documents, list):
            canonical_documents = []
            for document in documents:
                if isinstance(document, dict):
                    document = dict(document)
                    if isinstance(document.get("fields"), list):
                        document["fields"] = sorted(document["fields"])
                    provenance = document.get("provenance")
                    if isinstance(provenance, dict) and isinstance(
                            provenance.get("derived_from"), list):
                        provenance = dict(provenance)
                        provenance["derived_from"] = sorted(
                            provenance["derived_from"])
                        document["provenance"] = provenance
                canonical_documents.append(document)
            canonical_documents.sort(
                key=lambda d: d.get("doc_id", "") if isinstance(d, dict) else "")
            body["documents"] = canonical_documents
        postings = body.get("postings")
        if isinstance(postings, dict):
            canonical_postings = {}
            for term in sorted(postings):
                entries = postings[term]
                if isinstance(entries, list):
                    entries = sorted(
                        entries,
                        key=lambda e: (
                            e.get("doc_id", ""), e.get("field", ""))
                        if isinstance(e, dict) else ("", ""),
                    )
                canonical_postings[term] = entries
            body["postings"] = canonical_postings
    return body

def manifest_digest(manifest: dict) -> str:
    """Digest of a manifest's full canonical content."""
    if not isinstance(manifest, dict):
        raise ManifestError("manifest must be an object")
    return canonical_fingerprint(_canonical_manifest_body(manifest))


def _check_manifest_fingerprint(manifest: dict) -> str:
    fingerprint = manifest.get("fingerprint")
    if not isinstance(fingerprint, str) or not _DIGEST_RE.fullmatch(fingerprint):
        raise ManifestError(
            "manifest fingerprint must be a 64-character SHA-256 hex string"
        )
    expected = manifest_digest(manifest)
    if fingerprint.lower() != expected:
        raise ManifestError(
            "manifest fingerprint mismatch: content does not match its fingerprint"
        )
    return expected


# --------------------------------------------------------------------------
# Provenance: strict schema, digest bound to subject payload
# --------------------------------------------------------------------------

_PROVENANCE_KEYS = {
    "source", "actor", "recorded_at", "digest",
    "derived_from", "source_ref", "config",
}


def _provenance_digest(source, actor, recorded_at, derived_from,
                       source_ref, config, subject) -> str:
    return canonical_fingerprint({
        "source": source,
        "actor": actor,
        "recorded_at": recorded_at,
        "derived_from": list(derived_from),
        "source_ref": source_ref,
        "config": config,
        "subject": subject,
    })


def make_provenance(source, actor, recorded_at, derived_from=(),
                    source_ref="", config=None, subject=None) -> dict:
    """Build a provenance record with digest bound to ``subject``."""
    if subject is None:
        raise ProvenanceError("provenance subject is required for digest binding")
    record = {
        "source": source,
        "actor": actor,
        "recorded_at": recorded_at,
        "derived_from": list(derived_from),
        "source_ref": source_ref,
        "config": {} if config is None else config,
    }
    # Validate everything except digest first, then bind.
    normalized = _validate_provenance_fields(record)
    normalized["digest"] = _provenance_digest(
        normalized["source"], normalized["actor"], normalized["recorded_at"],
        normalized["derived_from"], normalized["source_ref"],
        normalized["config"], subject,
    )
    return normalized


def _validate_provenance_fields(record: dict) -> dict:
    for name in ("source", "actor", "source_ref"):
        val = record.get(name)
        if not isinstance(val, str) or not val.strip():
            raise ProvenanceError(f"provenance {name} must be a nonempty string")
    recorded_at = record.get("recorded_at")
    if not isinstance(recorded_at, str) or not recorded_at.strip():
        raise ProvenanceError("provenance recorded_at must be an ISO-8601 string")
    text = recorded_at.strip()
    iso = text[:-1] + "+00:00" if text.endswith(("Z", "z")) else text
    try:
        parsed = datetime.fromisoformat(iso)
    except ValueError:
        raise ProvenanceError(f"provenance recorded_at is not ISO-8601: {recorded_at!r}")
    if parsed.tzinfo is None or parsed.utcoffset() is None:
        raise ProvenanceError(
            "provenance recorded_at must be timezone-aware (offset or Z required)"
        )
    derived_from = record.get("derived_from")
    if isinstance(derived_from, (str, bytes)) or not isinstance(
        derived_from, (list, tuple)
    ):
        raise ProvenanceError("provenance derived_from must be a list of ids")
    refs = list(derived_from)
    for ref in refs:
        if not isinstance(ref, str) or not ref.strip():
            raise ProvenanceError(
                "provenance derived_from entries must be nonempty strings"
            )
    if len(set(refs)) != len(refs):
        raise ProvenanceError("provenance derived_from must not contain duplicates")
    config = _validate_config(record.get("config"))
    return {
        "source": record["source"],
        "actor": record["actor"],
        "recorded_at": text,
        "derived_from": refs,
        "source_ref": record["source_ref"],
        "config": config,
    }


def validate_provenance(record, valid_refs: Optional[Set[str]] = None,
                        self_id: Optional[str] = None,
                        subject=None) -> dict:
    """Strict validation; digest must recompute from fields + subject."""
    if subject is None:
        raise ProvenanceError(
            "provenance subject is required: digest binding cannot be verified"
        )
    if not isinstance(record, dict):
        raise ProvenanceError(
            f"provenance must be an object, got {type(record).__name__}"
        )
    keys = set(record.keys())
    if keys != _PROVENANCE_KEYS:
        raise ProvenanceError(
            f"provenance keys must be exactly {sorted(_PROVENANCE_KEYS)}, "
            f"got {sorted(keys)}"
        )
    normalized = _validate_provenance_fields(record)
    digest = record["digest"]
    if not isinstance(digest, str) or not _DIGEST_RE.fullmatch(digest):
        raise ProvenanceError(
            "provenance digest must be a 64-character SHA-256 hex string"
        )
    expected = _provenance_digest(
        normalized["source"], normalized["actor"], normalized["recorded_at"],
        normalized["derived_from"], normalized["source_ref"],
        normalized["config"], subject,
    )
    if digest.lower() != expected:
        raise ProvenanceError(
            "provenance digest is not bound to this payload "
            "(forged or mismatched digest rejected)"
        )
    refs = normalized["derived_from"]
    if self_id is not None and self_id in refs:
        raise ProvenanceError("provenance derived_from must not reference itself")
    if valid_refs is not None:
        unknown = [ref for ref in refs if ref not in valid_refs]
        if unknown:
            raise ProvenanceError(
                f"provenance derived_from references unknown ids: {unknown}"
            )
    normalized["digest"] = expected
    # Stable key order for readability; canonical form sorts anyway.
    return {key: normalized[key] for key in (
        "source", "actor", "recorded_at", "digest",
        "derived_from", "source_ref", "config",
    )}


@dataclass(frozen=True)
class ProvenanceRecord:
    source: str
    actor: str
    recorded_at: str
    digest: str
    derived_from: Tuple[str, ...] = ()
    source_ref: str = ""
    config: Mapping = field(default_factory=dict)

    def __post_init__(self):
        for name in ("source", "actor", "recorded_at", "source_ref"):
            value = getattr(self, name)
            if not isinstance(value, str) or not value.strip():
                raise ProvenanceError(
                    f"provenance {name} must be a nonempty string")
        if not isinstance(self.digest, str) or not _DIGEST_RE.fullmatch(
                self.digest):
            raise ProvenanceError(
                "provenance digest must be a 64-character SHA-256 hex string")
        if not isinstance(self.derived_from, tuple):
            raise ProvenanceError(
                "provenance derived_from must be a tuple of ids")
        for ref in self.derived_from:
            if not isinstance(ref, str) or not ref.strip():
                raise ProvenanceError(
                    "provenance derived_from entries must be nonempty strings")
        if len(set(self.derived_from)) != len(self.derived_from):
            raise ProvenanceError(
                "provenance derived_from must not contain duplicates")
        if not isinstance(self.config, Mapping):
            raise ProvenanceError("provenance config must be an object")
        # Validate + deep-freeze a copy: later mutation of the caller's
        # dict/lists cannot alter this committed record.
        validated = _validate_config(_thaw_json(self.config))
        object.__setattr__(self, "config", _freeze_json(validated))

    @classmethod
    def create(cls, source, actor, recorded_at, derived_from=(),
               source_ref="", config=None, subject=None) -> "ProvenanceRecord":
        data = make_provenance(
            source, actor, recorded_at, derived_from, source_ref, config, subject
        )
        return cls(
            source=data["source"], actor=data["actor"],
            recorded_at=data["recorded_at"], digest=data["digest"],
            derived_from=tuple(data["derived_from"]),
            source_ref=data["source_ref"], config=data["config"],
        )

    @classmethod
    def from_dict(cls, record, valid_refs=None, self_id=None,
                  subject=None) -> "ProvenanceRecord":
        data = validate_provenance(record, valid_refs, self_id, subject)
        return cls(
            source=data["source"], actor=data["actor"],
            recorded_at=data["recorded_at"], digest=data["digest"],
            derived_from=tuple(data["derived_from"]),
            source_ref=data["source_ref"], config=data["config"],
        )

    def to_dict(self) -> dict:
        return {
            "source": self.source,
            "actor": self.actor,
            "recorded_at": self.recorded_at,
            "digest": self.digest,
            "derived_from": list(self.derived_from),
            "source_ref": self.source_ref,
            "config": _thaw_json(self.config),
        }

    def validate(self, valid_refs=None, self_id=None, subject=None) -> dict:
        return validate_provenance(self.to_dict(), valid_refs, self_id, subject)


def _coerce_provenance(provenance, valid_refs, self_id, subject) -> Optional[dict]:
    if provenance is None:
        return None
    if isinstance(provenance, ProvenanceRecord):
        provenance = provenance.to_dict()
    return validate_provenance(provenance, valid_refs, self_id, subject)


def _assert_provenance_acyclic(provenance_by_id: Dict[str, Optional[dict]]) -> None:
    WHITE, GREY, BLACK = 0, 1, 2
    color = {node_id: WHITE for node_id in provenance_by_id}

    def visit(node_id: str) -> None:
        color[node_id] = GREY
        record = provenance_by_id.get(node_id)
        if record:
            for ref in record["derived_from"]:
                if ref not in color:
                    raise ProvenanceError(
                        f"provenance derived_from references unknown id: {ref}"
                    )
                if color[ref] == GREY:
                    raise ProvenanceError(f"provenance cycle detected involving {ref}")
                if color[ref] == WHITE:
                    visit(ref)
        color[node_id] = BLACK

    for node_id in provenance_by_id:
        if color[node_id] == WHITE:
            visit(node_id)


# --------------------------------------------------------------------------
# Atomic recursive containment Indexxer
#
# Numerical ordering vs explicit containment are different things:
# holder < payload is a necessary condition on every explicit edge,
# never a sufficient one.  12 < 25 alone does not make 12 contain 25;
# only a constructed edge (spawn_child / link_child / build_tree)
# creates containment.  Nodes are immutable; every mutation builds a
# new node table and swaps it in only after full validation, so a
# failed operation leaves the original state object untouched.
# --------------------------------------------------------------------------

@dataclass(frozen=True)
class ContainmentNode:
    node_id: str
    value: int
    parent_id: Optional[str] = None
    children: Tuple[str, ...] = ()
    payloads: Tuple[int, ...] = ()
    branching_factor: Optional[int] = None
    role: Optional[str] = None
    origin_kind: OriginKind = OriginKind.ROOT
    appendage_kind: AppendageKind = AppendageKind.BRANCH
    depth: int = 0
    provenance_json: Optional[str] = None

    def __post_init__(self):
        # Immutable means immutable: tuples only, validated types,
        # no duplicates -- a list passed in cannot be mutated later
        # to change the graph behind the system's back.
        _require_id(self.node_id)
        _require_value(self.value)
        if self.parent_id is not None:
            _require_id(self.parent_id, "parent_id")
        if not isinstance(self.children, tuple):
            raise ConstructionError("node children must be a tuple of ids")
        for child_id in self.children:
            _require_id(child_id, "child_id")
        if len(set(self.children)) != len(self.children):
            raise ConstructionError("node children must not contain duplicates")
        if self.node_id in self.children:
            raise ConstructionError("a node cannot contain itself")
        if not isinstance(self.payloads, tuple):
            raise ConstructionError("node payloads must be a tuple of integers")
        _validate_payloads(self.value, self.payloads)
        validate_branching_factor(self.branching_factor)
        _validate_role(self.role)
        if not isinstance(self.origin_kind, OriginKind):
            raise ConstructionError("origin_kind must be an OriginKind")
        if not isinstance(self.appendage_kind, AppendageKind):
            raise ConstructionError("appendage_kind must be an AppendageKind")
        if not _is_int(self.depth) or self.depth < 0:
            raise ConstructionError("depth must be a non-negative integer")
        if self.provenance_json is not None:
            if not isinstance(self.provenance_json, str):
                raise ConstructionError("provenance_json must be a string or None")
            try:
                parsed = json.loads(self.provenance_json)
            except ValueError:
                raise ConstructionError("provenance_json must be valid JSON")
            if not isinstance(parsed, dict):
                raise ConstructionError("provenance_json must encode an object")

    @property
    def provenance(self) -> Optional[dict]:
        if self.provenance_json is None:
            return None
        return json.loads(self.provenance_json)

    def to_manifest_dict(self) -> dict:
        return {
            "node_id": self.node_id,
            "value": self.value,
            "parent_id": self.parent_id,
            # Preserve supplied order in serialization/restoration;
            # canonical fingerprinting sorts only for identity.
            "children": list(self.children),
            "payloads": list(self.payloads),
            "branching_factor": self.branching_factor,
            "role": self.role,
            "origin_kind": self.origin_kind.value,
            "appendage_kind": self.appendage_kind.value,
            "depth": self.depth,
            "provenance": self.provenance,
        }


def _node_subject(node_id: str, value: int) -> dict:
    return {"node_id": node_id, "value": value}


def _validate_positive_int_tuple(values, what: str) -> Tuple[int, ...]:
    if isinstance(values, (str, bytes)) or not isinstance(values, Iterable):
        raise ConstructionError(f"{what} must be an iterable of positive integers")
    result = tuple(values)
    for value in result:
        if not _is_int(value) or value <= 0:
            raise ConstructionError(
                f"{what} must be positive integers, got {value!r}")
    return result


def _validate_payload_offsets(payload_offsets) -> Optional[Tuple[int, ...]]:
    """Explicit generated-descendant payload offsets, or None.

    None means no generated payloads at all.  Offsets never apply to
    a supplied root/existing node and never overwrite supplied
    payloads.
    """
    if payload_offsets is None:
        return None
    result = _validate_positive_int_tuple(payload_offsets, "payload_offsets")
    if len(set(result)) != len(result):
        raise ConstructionError("payload_offsets must not contain duplicates")
    return result


def _expansion_required(branching_factor: int, levels: int,
                        cap: Optional[int] = None) -> int:
    """Descendants in a full branching tree, cap-safe.

    Returns the exact count when it is <= cap (or cap is None and the
    count is modest); otherwise returns cap + 1 as an over-budget
    sentinel without computing an astronomical integer or allocating
    any plan/child records.
    """
    if branching_factor < 0 or levels < 0:
        raise ConstructionError("branching_factor and levels must be >= 0")
    if levels == 0 or branching_factor == 0:
        return 0
    if cap is not None and cap < 0:
        raise ConstructionError("expansion cap must be >= 0")
    # Even with no caller budget, expansion is bounded: refuse counts
    # beyond this internal ceiling before allocating anything.
    effective_cap = 100000 if cap is None else cap
    if branching_factor == 1:
        return levels if levels <= effective_cap else effective_cap + 1
    total = 0
    level_count = 1
    for _ in range(levels):
        # Check before multiplying: level_count * branching_factor
        # would exceed the remaining cap.
        remaining = effective_cap - total
        if level_count > remaining // branching_factor:
            return effective_cap + 1
        level_count *= branching_factor
        total += level_count
        if total > effective_cap:
            return effective_cap + 1
    return total


class RecursiveContainmentIndexxer:
    """Explicit-edge containment tree with atomic mutations."""

    def __init__(self) -> None:
        self._nodes: Dict[str, ContainmentNode] = {}

    # -- read access ---------------------------------------------------
    @property
    def nodes(self) -> Mapping[str, ContainmentNode]:
        # Snapshot mapping proxy over frozen nodes: callers can read
        # but cannot mutate committed state through this view.
        return MappingProxyType(dict(self._nodes))

    def get_node(self, node_id: str) -> ContainmentNode:
        try:
            return self._nodes[node_id]
        except KeyError:
            raise ConstructionError(f"unknown node_id: {node_id}")

    def roots(self) -> List[str]:
        return sorted(n.node_id for n in self._nodes.values() if n.parent_id is None)

    def dependency_edges(self) -> List[List[str]]:
        """Derived from children -- the single stored structure."""
        edges = [
            [node.node_id, child_id]
            for node in self._nodes.values()
            for child_id in node.children
        ]
        return sorted(edges)

    def numerical_order(self, first_id: str, second_id: str) -> int:
        """-1/0/1 by value only. Ordering is not containment, and an
        unknown id is a ConstructionError, never a bare KeyError."""
        first = self.get_node(_require_id(first_id, "first_id"))
        second = self.get_node(_require_id(second_id, "second_id"))
        return (first.value > second.value) - (first.value < second.value)

    def payload_values(self, node_id: str) -> Tuple[int, ...]:
        """Stored payload values explicitly enclosed by a node."""
        return self.get_node(_require_id(node_id)).payloads

    def contains_payload_value(self, holder_id: str, value) -> bool:
        """Explicit payload enclosure query (stored, not inferred
        from numerical ordering)."""
        holder = self.get_node(_require_id(holder_id, "holder_id"))
        _require_value(value, "payload value")
        return value in holder.payloads

    def recursively_contains_payload_value(self, holder_id: str, value) -> bool:
        holder = self.get_node(_require_id(holder_id, "holder_id"))
        _require_value(value, "payload value")
        stack = [holder_id]
        seen: Set[str] = set()
        while stack:
            current_id = stack.pop()
            if current_id in seen:
                continue
            seen.add(current_id)
            current = self._nodes[current_id]
            if value in current.payloads:
                return True
            stack.extend(current.children)
        return False

    def contains_direct(self, holder_id: str, payload_id: str) -> bool:
        holder = self.get_node(holder_id)
        payload = self.get_node(payload_id)
        return payload_id in holder.children and holder.value < payload.value

    def contains_transitive(self, holder_id: str, payload_id: str) -> bool:
        holder = self.get_node(holder_id)
        payload = self.get_node(payload_id)
        if holder_id == payload_id:
            return False
        if not holder.value < payload.value:
            return False
        stack = list(holder.children)
        seen: Set[str] = set()
        while stack:
            current = stack.pop()
            if current == payload_id:
                return True
            if current not in seen:
                seen.add(current)
                stack.extend(self._nodes[current].children)
        return False

    # -- atomic mutation plumbing --------------------------------------
    def _swap_nodes(self, new_nodes: Dict[str, ContainmentNode]) -> None:
        self._nodes = new_nodes

    def _commit(self, new_nodes: Dict[str, ContainmentNode]) -> None:
        """Verify the candidate graph fully, then swap atomically."""
        self._verify_graph(new_nodes)
        self._swap_nodes(new_nodes)

    # -- construction ----------------------------------------------------
    def add_root(self, node_id, value, payloads=(), branching_factor=None,
                 provenance=None, role=None,
                 appendage_kind=AppendageKind.BRANCH) -> ContainmentNode:
        node_id = _require_id(node_id)
        value = _require_value(value)
        if node_id in self._nodes:
            raise ConstructionError(f"duplicate node_id: {node_id}")
        payload_tuple = _validate_payloads(value, payloads)
        branching = validate_branching_factor(branching_factor)
        role = _validate_role(role)
        kind = _coerce_enum(AppendageKind, appendage_kind, "appendage_kind")
        prov = _coerce_provenance(
            provenance, set(self._nodes), node_id, _node_subject(node_id, value)
        )
        node = ContainmentNode(
            node_id=node_id, value=value, payloads=payload_tuple,
            branching_factor=branching, role=role,
            origin_kind=OriginKind.ROOT, appendage_kind=kind, depth=0,
            provenance_json=None if prov is None else json.dumps(prov, sort_keys=True),
        )
        new_nodes = dict(self._nodes)
        new_nodes[node_id] = node
        self._commit(new_nodes)
        return node

    def spawn_child(self, parent_id, child_id, child_value, payloads=(),
                    branching_factor=None, provenance=None, role=None,
                    appendage_kind=AppendageKind.BRANCH) -> ContainmentNode:
        parent_id = _require_id(parent_id, "parent_id")
        child_id = _require_id(child_id, "child_id")
        child_value = _require_value(child_value, "child_value")
        if parent_id not in self._nodes:
            raise ConstructionError(f"unknown parent_id: {parent_id}")
        if child_id in self._nodes:
            raise ConstructionError(f"duplicate node_id: {child_id}")
        parent = self._nodes[parent_id]
        if not parent.value < child_value:
            raise ConstructionError(
                f"containment violated: holder {parent.value} must be < child {child_value}"
            )
        if (parent.branching_factor is not None
                and len(parent.children) >= parent.branching_factor):
            raise ConstructionError(
                f"branching_factor {parent.branching_factor} reached for {parent_id}"
            )
        payload_tuple = _validate_payloads(child_value, payloads)
        branching = validate_branching_factor(branching_factor)
        role = _validate_role(role)
        kind = _coerce_enum(AppendageKind, appendage_kind, "appendage_kind")
        prov = _coerce_provenance(
            provenance, set(self._nodes), child_id,
            _node_subject(child_id, child_value),
        )
        child = ContainmentNode(
            node_id=child_id, value=child_value, parent_id=parent_id,
            payloads=payload_tuple, branching_factor=branching, role=role,
            origin_kind=OriginKind.SPAWNED, appendage_kind=kind,
            depth=parent.depth + 1,
            provenance_json=None if prov is None else json.dumps(prov, sort_keys=True),
        )
        new_nodes = dict(self._nodes)
        new_nodes[child_id] = child
        new_nodes[parent_id] = _replace_node(
            parent, children=parent.children + (child_id,)
        )
        self._commit(new_nodes)
        return child

    def link_child(self, parent_id, child_id) -> ContainmentNode:
        """Create an explicit edge to an existing root (atomic).

        This is the only way an existing node gains a holder; being
        numerically larger never creates containment by itself.
        """
        parent_id = _require_id(parent_id, "parent_id")
        child_id = _require_id(child_id, "child_id")
        if parent_id not in self._nodes:
            raise ConstructionError(f"unknown parent_id: {parent_id}")
        if child_id not in self._nodes:
            raise ConstructionError(f"unknown child_id: {child_id}")
        if parent_id == child_id:
            raise ConstructionError("a node cannot contain itself")
        parent = self._nodes[parent_id]
        child = self._nodes[child_id]
        if child.parent_id is not None:
            raise ConstructionError(f"{child_id} already has holder {child.parent_id}")
        if not parent.value < child.value:
            raise ConstructionError(
                f"containment violated: holder {parent.value} must be < child {child.value}"
            )
        if (parent.branching_factor is not None
                and len(parent.children) >= parent.branching_factor):
            raise ConstructionError(
                f"branching_factor {parent.branching_factor} reached for {parent_id}"
            )
        # Child subtree depths shift by the new depth delta.
        delta = parent.depth + 1 - child.depth
        new_nodes = dict(self._nodes)
        stack = [child_id]
        while stack:
            current_id = stack.pop()
            current = new_nodes[current_id]
            updates = {"depth": current.depth + delta}
            if current_id == child_id:
                updates["parent_id"] = parent_id
                updates["origin_kind"] = OriginKind.SPAWNED
            new_nodes[current_id] = _replace_node(current, **updates)
            stack.extend(current.children)
        new_nodes[parent_id] = _replace_node(
            parent, children=parent.children + (child_id,)
        )
        self._commit(new_nodes)
        return new_nodes[child_id]

    # Dependency edge == explicit containment edge, one structure.
    def add_dependency(self, parent_id, child_id) -> ContainmentNode:
        return self.link_child(parent_id, child_id)

    def set_provenance(self, node_id, provenance) -> ContainmentNode:
        node = self.get_node(_require_id(node_id))
        prov = _coerce_provenance(
            provenance, set(self._nodes) - {node_id}, node_id,
            _node_subject(node_id, node.value),
        )
        if prov is None:
            raise ConstructionError("provenance record is required")
        new_nodes = dict(self._nodes)
        new_nodes[node_id] = _replace_node(
            node, provenance_json=json.dumps(prov, sort_keys=True)
        )
        self._commit(new_nodes)
        return new_nodes[node_id]

    def expand_recursive(self, parent_id, deltas=(1, 2, 3), depth=0,
                         max_depth=2, budget=None,
                         appendage_kind=AppendageKind.BRANCH,
                         payload_offsets=None,
                         inject_failure_at=None) -> int:
        """Bounded recursive expansion, transactional.

        The required node count is precomputed with cap-safe
        arithmetic and checked against ``budget`` before any plan
        record or child node is allocated.  Supplied values are
        preserved exactly; generated descendants receive payloads
        only from explicitly supplied ``payload_offsets`` (default:
        no generated payloads, never a silent +10 or similar).
        On any failure the original node table object is unchanged.
        Returns the number of nodes created.
        """
        parent_id = _require_id(parent_id, "parent_id")
        if parent_id not in self._nodes:
            raise ConstructionError(f"unknown parent_id: {parent_id}")
        if not _is_int(depth) or depth < 0:
            raise ConstructionError(f"depth must be a non-negative integer, got {depth!r}")
        if not _is_int(max_depth) or max_depth < 0:
            raise ConstructionError(
                f"max_depth must be a non-negative integer, got {max_depth!r}"
            )
        budget = validate_budget(budget, what="expansion budget")
        delta_tuple = _validate_positive_int_tuple(deltas, "deltas")
        if not delta_tuple:
            raise ConstructionError("deltas must not be empty")
        offsets = _validate_payload_offsets(payload_offsets)
        kind = _coerce_enum(AppendageKind, appendage_kind, "appendage_kind")
        if inject_failure_at is not None:
            inject_failure_at = _require_id(
                inject_failure_at, "inject_failure_at")

        parent = self._nodes[parent_id]
        levels = max(0, max_depth - depth)
        branching = len(delta_tuple)
        # Precompute BEFORE allocating plan records or children.
        required = _expansion_required(branching, levels, cap=budget)
        if budget is not None and required > budget:
            raise ConstructionError(
                f"expansion budget {budget} exceeded: expansion requires "
                f"more than {budget} nodes (precomputed before allocation)"
            )
        if budget is None and required > 100000:
            raise ConstructionError(
                "expansion exceeds internal bound of 100000 nodes "
                "(precomputed before allocation)"
            )
        if levels > 0 and parent.branching_factor is not None and \
                len(parent.children) + branching > parent.branching_factor:
            raise ConstructionError(
                f"branching_factor {parent.branching_factor} exceeded "
                f"for {parent_id}"
            )

        # Bounded plan: (parent_id, child_id, child_value) in preorder.
        plan: List[Tuple[str, str, int]] = []
        planned_ids: Set[str] = set()

        def collect(current_id: str, current_value: int, level: int) -> None:
            if level >= levels:
                return
            for index, delta in enumerate(delta_tuple):
                child_id = f"{current_id}.c{index}"
                if child_id in self._nodes or child_id in planned_ids:
                    raise ConstructionError(f"duplicate node_id: {child_id}")
                planned_ids.add(child_id)
                plan.append((current_id, child_id, current_value + delta))
                collect(child_id, current_value + delta, level + 1)

        collect(parent_id, parent.value, 0)
        if len(plan) != required:
            raise ConstructionError(
                "internal expansion count mismatch: "
                f"precomputed {required}, planned {len(plan)}"
            )
        if inject_failure_at is not None and inject_failure_at in planned_ids:
            raise ConstructionError(
                f"injected failure during expansion at '{inject_failure_at}'"
            )

        # Apply to a copy; swap only on complete success.
        new_nodes = dict(self._nodes)
        for plan_parent, plan_child, plan_value in plan:
            plan_parent_node = new_nodes[plan_parent]
            generated_payloads = (
                () if offsets is None
                else tuple(plan_value + offset for offset in offsets)
            )
            new_nodes[plan_child] = ContainmentNode(
                node_id=plan_child, value=plan_value, parent_id=plan_parent,
                payloads=generated_payloads, origin_kind=OriginKind.SPAWNED,
                appendage_kind=kind, depth=plan_parent_node.depth + 1,
            )
            new_nodes[plan_parent] = _replace_node(
                plan_parent_node,
                children=plan_parent_node.children + (plan_child,),
            )
        self._commit(new_nodes)
        return len(plan)

    def expand_atomic(self, *, root_id, root_value, root_payloads=(),
                      step_deltas=(1, 2, 3), payload_offsets=None,
                      depth_limit=None, branching_factor=None,
                      budget=None, max_nodes=None, extra_edges=(),
                      inject_failure_at=None,
                      appendage_kind=AppendageKind.BRANCH) -> int:
        """Atomically add a root and bounded explicit descendants.

        ``root_payloads`` are stored and retrieved exactly as
        supplied: holder 12 with root_payloads=(13, 25) stores
        (13, 25), never a generated (112,).  ``payload_offsets``
        apply only to generated descendants and only when explicitly
        supplied.  Required nodes are precomputed cap-safely and
        checked against ``budget`` (new nodes) and ``max_nodes``
        (total nodes) before any plan/child allocation.  Extra edges
        must already agree exactly with parent/children structure;
        disagreement rejects the whole expansion.  Returns the
        number of nodes created.
        """
        root_id = _require_id(root_id, "root_id")
        root_value = _require_value(root_value, "root_value")
        # Exact supplied payloads, order preserved, duplicates rejected.
        root_payload_tuple = _validate_payloads(root_value, root_payloads)
        delta_tuple = _validate_positive_int_tuple(step_deltas, "step_deltas")
        if not delta_tuple:
            raise ConstructionError("step_deltas must not be empty")
        offsets = _validate_payload_offsets(payload_offsets)
        if depth_limit is None:
            depth_limit = 0
        if not _is_int(depth_limit) or depth_limit < 0:
            raise ConstructionError(
                f"depth_limit must be a non-negative integer, got {depth_limit!r}"
            )
        branching = validate_branching_factor(branching_factor)
        if branching is None:
            branching = len(delta_tuple)
        budget = validate_budget(budget, what="expansion budget")
        max_nodes = validate_budget(max_nodes, what="max_nodes")
        kind = _coerce_enum(AppendageKind, appendage_kind, "appendage_kind")
        if inject_failure_at is not None:
            inject_failure_at = _require_id(
                inject_failure_at, "inject_failure_at")
        if isinstance(extra_edges, (str, bytes)) or not isinstance(
                extra_edges, Iterable):
            raise ConstructionError("extra_edges must be an iterable of id pairs")
        extra_edge_tuple = tuple(extra_edges)
        for edge in extra_edge_tuple:
            if (not isinstance(edge, (list, tuple)) or len(edge) != 2):
                raise ConstructionError(
                    "extra_edges entries must be [holder, payload] id pairs")
            _require_id(edge[0], "extra edge holder")
            _require_id(edge[1], "extra edge payload")

        if root_id in self._nodes:
            raise ConstructionError(f"duplicate node_id: {root_id}")

        # Precompute BEFORE allocating plan records or children.
        # Cap by the tightest applicable bound so huge branching/depth
        # reject without astronomical arithmetic or allocation.
        caps = []
        if budget is not None:
            caps.append(budget - 1)  # root itself is one new node
        if max_nodes is not None:
            caps.append(max_nodes - len(self._nodes) - 1)
        descendant_cap = min(caps) if caps else None
        if descendant_cap is not None and descendant_cap < 0:
            raise ConstructionError(
                "expansion budget exceeded before allocation: "
                "no room for the root node"
            )
        descendants = _expansion_required(
            branching, depth_limit, cap=descendant_cap)
        required = descendants + 1
        if budget is not None and required > budget:
            raise ConstructionError(
                f"expansion budget {budget} exceeded: expansion requires "
                f"more than {budget} nodes (precomputed before allocation)"
            )
        if max_nodes is not None and len(self._nodes) + required > max_nodes:
            raise ConstructionError(
                f"max_nodes {max_nodes} exceeded: expansion requires "
                f"more than the available capacity "
                f"(precomputed before allocation)"
            )
        if budget is None and max_nodes is None and required > 100001:
            raise ConstructionError(
                "expansion exceeds internal bound of 100001 nodes "
                "(precomputed before allocation)"
            )
        if depth_limit > 0 and branching > len(delta_tuple):
            raise ConstructionError(
                f"step_deltas length ({len(delta_tuple)}) < "
                f"branching_factor ({branching})"
            )

        # Bounded explicit level queue with exact supplied root payloads.
        plan: List[Tuple[str, Optional[str], int, Tuple[int, ...]]] = []
        queue: List[Tuple[str, Optional[str], int, int, Tuple[int, ...]]] = [
            (root_id, None, root_value, 0, root_payload_tuple)
        ]
        planned_ids = {root_id}
        while queue:
            node_id, parent_id, value, level, payloads = queue.pop(0)
            plan.append((node_id, parent_id, value, payloads))
            if level < depth_limit:
                for slot in range(branching):
                    child_id = f"{node_id}.c{slot}"
                    if child_id in self._nodes or child_id in planned_ids:
                        raise ConstructionError(
                            f"duplicate node_id: {child_id}")
                    planned_ids.add(child_id)
                    child_value = value + delta_tuple[slot]
                    child_payloads = (
                        () if offsets is None
                        else tuple(child_value + offset for offset in offsets)
                    )
                    queue.append((child_id, node_id, child_value,
                                  level + 1, child_payloads))
        if len(plan) != required:
            raise ConstructionError(
                "internal expansion count mismatch: "
                f"precomputed {required}, planned {len(plan)}"
            )
        if inject_failure_at is not None and inject_failure_at in planned_ids:
            raise ConstructionError(
                f"injected failure during expansion at '{inject_failure_at}'"
            )

        children_by_id: Dict[str, List[str]] = {
            node_id: [] for node_id, _p, _v, _pl in plan
        }
        for node_id, parent_id, _value, _payloads in plan:
            if parent_id is not None:
                children_by_id[parent_id].append(node_id)
        # Extra edges may only restate an exact parent/child edge.
        for holder_id, payload_id in extra_edge_tuple:
            if payload_id not in children_by_id.get(holder_id, []):
                raise ConstructionError(
                    "extra_edges disagree with node children "
                    f"({holder_id} -> {payload_id} is not an explicit "
                    "parent/child edge; whole expansion rejected)"
                )

        new_nodes = dict(self._nodes)
        depth_by_id: Dict[str, int] = {}
        for node_id, parent_id, value, payloads in plan:
            depth = 0 if parent_id is None else depth_by_id[parent_id] + 1
            depth_by_id[node_id] = depth
            new_nodes[node_id] = ContainmentNode(
                node_id=node_id, value=value, parent_id=parent_id,
                children=tuple(children_by_id[node_id]),
                payloads=payloads,
                branching_factor=branching if depth_limit > 0 else None,
                origin_kind=(OriginKind.ROOT if parent_id is None
                             else OriginKind.SPAWNED),
                appendage_kind=kind, depth=depth,
            )
        self._commit(new_nodes)
        return len(plan)

    # -- manifest ---------------------------------------------------------
    def export_manifest(self) -> dict:
        manifest = {
            "schema": CONTAINMENT_SCHEMA,
            "nodes": [
                self._nodes[node_id].to_manifest_dict()
                for node_id in sorted(self._nodes)
            ],
            "dependency_edges": self.dependency_edges(),
            "roots": self.roots(),
        }
        manifest["fingerprint"] = manifest_digest(manifest)
        return manifest

    def fingerprint(self) -> str:
        return self.export_manifest()["fingerprint"]

    @classmethod
    def from_manifest(cls, manifest) -> "RecursiveContainmentIndexxer":
        nodes = _parse_containment_manifest(manifest)
        system = cls()
        system._nodes = nodes
        return system

    def serialize(self) -> str:
        """JSON serialization preserving every supplied numerical value."""
        return json.dumps(
            self.export_manifest(), sort_keys=True, separators=(",", ":"))

    @classmethod
    def restore(cls, serialized: str) -> "RecursiveContainmentIndexxer":
        if not isinstance(serialized, str):
            raise ManifestError("serialized containment must be a JSON string")
        try:
            manifest = json.loads(serialized)
        except ValueError:
            raise ManifestError("serialized containment is not valid JSON")
        return cls.from_manifest(manifest)

    # -- integrity ---------------------------------------------------------
    def verify_inventory(self) -> dict:
        """Complete graph integrity verification; raises on any fault."""
        self._verify_graph(self._nodes)
        manifest = self.export_manifest()
        return {
            "ok": True,
            "nodes": len(self._nodes),
            "edges": len(manifest["dependency_edges"]),
            "roots": manifest["roots"],
            "fingerprint": manifest["fingerprint"],
        }

    @staticmethod
    def _verify_graph(nodes: Dict[str, ContainmentNode]) -> None:
        for node_id, node in nodes.items():
            if not isinstance(node, ContainmentNode):
                raise ConstructionError(
                    f"node table entry {node_id!r} is not a ContainmentNode")
            if node.node_id != node_id:
                raise ConstructionError(
                    f"node key/id mismatch: key {node_id!r} != "
                    f"node_id {node.node_id!r}")
            _require_value(node.value)
            validate_branching_factor(node.branching_factor)
            _validate_payloads(node.value, node.payloads)
            _validate_role(node.role)
            if len(set(node.children)) != len(node.children):
                raise ConstructionError(f"duplicate children on {node_id}")
            if node_id in node.children:
                raise ConstructionError(f"self-containment on {node_id}")
            if (node.branching_factor is not None
                    and len(node.children) > node.branching_factor):
                raise ConstructionError(
                    f"branching_factor exceeded on {node_id}"
                )
            for child_id in node.children:
                if child_id not in nodes:
                    raise ConstructionError(
                        f"dangling child {child_id} on {node_id}"
                    )
                child = nodes[child_id]
                if child.parent_id != node_id:
                    raise ConstructionError(
                        f"parent/children disagreement: {child_id} parent is "
                        f"{child.parent_id}, not {node_id}"
                    )
                if not node.value < child.value:
                    raise ConstructionError(
                        f"holder<payload violated on edge {node_id}->{child_id}"
                    )
                if child.depth != node.depth + 1:
                    raise ConstructionError(
                        f"depth inconsistency on edge {node_id}->{child_id}"
                    )
                if child.origin_kind is not OriginKind.SPAWNED:
                    raise ConstructionError(
                        f"origin_kind inconsistency on {child_id}"
                    )
            if node.parent_id is None:
                if node.depth != 0 or node.origin_kind is not OriginKind.ROOT:
                    raise ConstructionError(f"root inconsistency on {node_id}")
            else:
                if node.parent_id not in nodes:
                    raise ConstructionError(
                        f"dangling parent {node.parent_id} on {node_id}"
                    )
                if node_id not in nodes[node.parent_id].children:
                    raise ConstructionError(
                        f"parent/children disagreement: {node.parent_id} "
                        f"does not list {node_id}"
                    )
        # Acyclicity via parent chains (values strictly increase along
        # edges, so a cycle would already violate holder<payload, but
        # verify explicitly rather than relying on that alone).
        for node_id in nodes:
            seen: Set[str] = set()
            current: Optional[str] = node_id
            while current is not None:
                if current in seen:
                    raise ConstructionError(f"containment cycle involving {current}")
                seen.add(current)
                current = nodes[current].parent_id
        provenance_by_id = {}
        for node_id, node in nodes.items():
            if node.provenance is not None:
                provenance_by_id[node_id] = validate_provenance(
                    node.provenance, set(nodes) - {node_id}, node_id,
                    _node_subject(node_id, node.value),
                )
            else:
                provenance_by_id[node_id] = None
        _assert_provenance_acyclic(provenance_by_id)


def _replace_node(node: ContainmentNode, **updates) -> ContainmentNode:
    data = {
        "node_id": node.node_id, "value": node.value,
        "parent_id": node.parent_id, "children": node.children,
        "payloads": node.payloads, "branching_factor": node.branching_factor,
        "role": node.role, "origin_kind": node.origin_kind,
        "appendage_kind": node.appendage_kind, "depth": node.depth,
        "provenance_json": node.provenance_json,
    }
    data.update(updates)
    return ContainmentNode(**data)


_NODE_MANIFEST_KEYS = {
    "node_id", "value", "parent_id", "children", "payloads",
    "branching_factor", "role", "origin_kind", "appendage_kind",
    "depth", "provenance",
}


def _parse_containment_manifest(manifest) -> Dict[str, ContainmentNode]:
    if not isinstance(manifest, dict):
        raise ManifestError("manifest must be an object")
    expected_keys = {"schema", "nodes", "dependency_edges", "roots", "fingerprint"}
    # dependency_edges/roots may be omitted only when they canonicalize
    # to the derived value (missing == empty); unknown keys such as
    # extra_edges are never accepted.
    if not {"schema", "nodes", "fingerprint"} <= set(manifest.keys()) \
            or not set(manifest.keys()) <= expected_keys:
        raise ManifestError(
            f"manifest keys must be within {sorted(expected_keys)} with "
            f"schema/nodes/fingerprint required, got {sorted(manifest.keys())} "
            f"(extra_edges and other side channels are not accepted)"
        )
    if manifest["schema"] != CONTAINMENT_SCHEMA:
        raise ManifestError(f"unknown manifest schema: {manifest['schema']!r}")
    _check_manifest_fingerprint(manifest)
    raw_nodes = manifest["nodes"]
    if not isinstance(raw_nodes, list):
        raise ManifestError("manifest nodes must be a list")
    nodes: Dict[str, ContainmentNode] = {}
    for raw in raw_nodes:
        if not isinstance(raw, dict) \
                or not set(raw.keys()) <= _NODE_MANIFEST_KEYS \
                or not (_NODE_MANIFEST_KEYS - {"children", "payloads"}) <= set(raw.keys()):
            raise ManifestError(
                f"manifest node keys must be within {sorted(_NODE_MANIFEST_KEYS)} "
                f"(children/payloads may be omitted only as empty)"
            )
        raw = {**raw, "children": raw.get("children", []),
               "payloads": raw.get("payloads", [])}
        node_id = _require_id(raw["node_id"])
        if node_id in nodes:
            raise ManifestError(f"duplicate node_id in manifest: {node_id}")
        value = _require_value(raw["value"])
        parent_id = raw["parent_id"]
        if parent_id is not None:
            parent_id = _require_id(parent_id, "parent_id")
        children = raw["children"]
        if (isinstance(children, (str, bytes))
                or not isinstance(children, list)
                or any(not isinstance(c, str) or not c.strip() for c in children)):
            raise ManifestError(f"children of {node_id} must be a list of ids")
        if not _is_int(raw["depth"]) or raw["depth"] < 0:
            raise ManifestError(f"depth of {node_id} must be a non-negative integer")
        provenance = raw["provenance"]
        prov_json = None
        if provenance is not None:
            # Full validation (incl. refs) happens in _verify_graph once
            # every node id is known; here just require an object.
            if not isinstance(provenance, dict):
                raise ManifestError(f"provenance of {node_id} must be an object or null")
            prov_json = json.dumps(provenance, sort_keys=True)
        if not isinstance(raw["payloads"], list):
            raise ManifestError(f"payloads of {node_id} must be a list")
        nodes[node_id] = ContainmentNode(
            node_id=node_id, value=value, parent_id=parent_id,
            children=tuple(children),
            payloads=_validate_payloads(value, raw["payloads"]),
            branching_factor=validate_branching_factor(raw["branching_factor"]),
            role=_validate_role(raw["role"]),
            origin_kind=_coerce_enum(OriginKind, raw["origin_kind"], "origin_kind"),
            appendage_kind=_coerce_enum(
                AppendageKind, raw["appendage_kind"], "appendage_kind"),
            depth=raw["depth"], provenance_json=prov_json,
        )
    # Edges must equal the derived set exactly: no subset, no extras.
    raw_edges = manifest.get("dependency_edges", [])
    if not isinstance(raw_edges, list):
        raise ManifestError("dependency_edges must be a list of [holder, payload] pairs")
    edges = []
    for edge in raw_edges:
        if (not isinstance(edge, list) or len(edge) != 2
                or any(not isinstance(part, str) or not part.strip() for part in edge)):
            raise ManifestError("dependency_edges entries must be [holder, payload] id pairs")
        edges.append([edge[0], edge[1]])
    if len({tuple(edge) for edge in edges}) != len(edges):
        raise ManifestError("dependency_edges contains duplicates")
    derived = sorted(
        [node.node_id, child_id]
        for node in nodes.values() for child_id in node.children
    )
    if sorted(edges) != derived:
        raise ManifestError(
            "dependency_edges disagree with node children "
            "(exact agreement required; subsets and extra edges rejected)"
        )
    expected_roots = sorted(
        node.node_id for node in nodes.values() if node.parent_id is None
    )
    roots = manifest.get("roots", expected_roots)
    if (not isinstance(roots, list)
            or any(not isinstance(root, str) or not root.strip()
                   for root in roots)
            or len(set(roots)) != len(roots)
            or sorted(roots) != expected_roots):
        raise ManifestError("manifest roots disagree with node parents")
    RecursiveContainmentIndexxer._verify_graph(nodes)
    return nodes


# --------------------------------------------------------------------------
# RecursiveAppendageSystem + build_tree (Guido integration)
# --------------------------------------------------------------------------

@dataclass(frozen=True)
class AppendageTemplate:
    """Guido arm/leg template: grasp/move limits, integer budgets."""
    name: str
    kind: AppendageKind
    reach: int
    payload_capacity: int

    def __post_init__(self):
        _require_id(self.name, "template name")
        object.__setattr__(
            self, "kind", _coerce_enum(AppendageKind, self.kind, "appendage_kind"))
        for what, val in (("reach", self.reach),
                          ("payload_capacity", self.payload_capacity)):
            if not _is_int(val) or val < 0:
                raise ConstructionError(
                    f"template {what} must be a non-negative integer, got {val!r}"
                )


class RecursiveAppendageSystem(RecursiveContainmentIndexxer):
    """Containment system whose arms/legs are Guido templates.

    Arms are added only into explicit empty slots (spawn/link);
    grasp/move are simulation operations with sealed receipts and
    physical motion disabled.
    """

    def __init__(self) -> None:
        super().__init__()
        self._templates: Dict[str, AppendageTemplate] = {}
        self._held: Dict[str, Optional[Tuple[str, int]]] = {}

    @property
    def templates(self) -> Mapping[str, AppendageTemplate]:
        return MappingProxyType(dict(self._templates))

    @property
    def held(self) -> Mapping[str, Optional[Tuple[str, int]]]:
        return MappingProxyType(dict(self._held))

    def register_template(self, template: AppendageTemplate) -> AppendageTemplate:
        if not isinstance(template, AppendageTemplate):
            raise ConstructionError("template must be an AppendageTemplate")
        existing = self._templates.get(template.name)
        if existing is not None and existing != template:
            raise ConstructionError(f"template conflict: {template.name}")
        self._templates[template.name] = template
        return template

    def spawn_appendage(self, parent_id, child_id, child_value,
                        template_name=None, **kwargs) -> ContainmentNode:
        kind = kwargs.pop("appendage_kind", AppendageKind.ARM)
        if template_name is not None:
            template = self._templates.get(template_name)
            if template is None:
                raise ConstructionError(f"unknown appendage template: {template_name}")
            kind = template.kind
        return self.spawn_child(
            parent_id, child_id, child_value, appendage_kind=kind, **kwargs
        )

    def grasp(self, appendage_id, item, item_weight=0) -> dict:
        node = self.get_node(_require_id(appendage_id, "appendage_id"))
        if node.appendage_kind not in (AppendageKind.ARM, AppendageKind.LEG):
            raise ConstructionError(f"{appendage_id} is not an arm/leg appendage")
        if not isinstance(item, str) or not item.strip():
            raise ConstructionError("item must be a nonempty string")
        if not _is_int(item_weight) or item_weight < 0:
            raise ConstructionError(
                f"item_weight must be a non-negative integer, got {item_weight!r}"
            )
        if self._held.get(appendage_id) is not None:
            raise ConstructionError(
                f"{appendage_id} already holds {self._held[appendage_id][0]}")
        # Preserve the exact supplied item weight; never replace it
        # with a generated/default value in state or receipt.
        self._held[appendage_id] = (item, item_weight)
        return {"appendage": appendage_id, "grasped": item,
                "item_weight": item_weight,
                "simulation_only": True, "physical_motion": "disabled"}

    def release(self, appendage_id) -> dict:
        self.get_node(_require_id(appendage_id, "appendage_id"))
        held = self._held.get(appendage_id)
        if held is None:
            raise ConstructionError(f"{appendage_id} holds nothing")
        item, item_weight = held
        self._held[appendage_id] = None
        return {"appendage": appendage_id, "released": item,
                "item_weight": item_weight,
                "simulation_only": True, "physical_motion": "disabled"}

    def verify_inventory(self) -> dict:
        result = super().verify_inventory()
        for name, template in self._templates.items():
            if not isinstance(template, AppendageTemplate) \
                    or template.name != name:
                raise ConstructionError(
                    f"template key/name mismatch: key {name!r}")
        for appendage_id, held in self._held.items():
            if appendage_id not in self._nodes:
                raise ConstructionError(
                    f"held key {appendage_id!r} is not a node identity")
            if held is not None:
                item, item_weight = held
                if not isinstance(item, str) or not item.strip() \
                        or not _is_int(item_weight) or item_weight < 0:
                    raise ConstructionError(
                        f"held state invalid for {appendage_id}")
        result["templates"] = len(self._templates)
        return result


_TREE_SPEC_KEYS = {
    "id", "value", "children", "payloads", "branching_factor",
    "role", "provenance", "origin_kind", "appendage_kind",
}


def build_tree(spec, budget=None) -> RecursiveAppendageSystem:
    """Build a RecursiveAppendageSystem from a nested spec, atomically.

    Spec node: {id, value, children?, payloads?, branching_factor?,
    role?, provenance?, appendage_kind?}.  ``budget`` caps total
    nodes (int >= 0; bool/float rejected).  Any failure raises and
    no partial system escapes.
    """
    budget = validate_budget(budget, what="build_tree budget")
    if not isinstance(spec, dict):
        raise ConstructionError("tree spec must be an object")

    # Precompute the node count and reject over-budget before
    # allocating any system/node/child records.  The count pass
    # stores no ids; a cyclic spec object is rejected explicitly.
    required_nodes = 0
    stack = [spec]
    seen_spec_objects: Set[int] = set()
    while stack:
        node_spec = stack.pop()
        if not isinstance(node_spec, dict):
            raise ConstructionError("tree spec nodes must be objects")
        if id(node_spec) in seen_spec_objects:
            raise ConstructionError("tree spec must not contain cycles")
        seen_spec_objects.add(id(node_spec))
        required_nodes += 1
        if budget is not None and required_nodes > budget:
            raise ConstructionError(
                f"build_tree budget {budget} exceeded: spec requires "
                f"more than {budget} nodes (precomputed before allocation)"
            )
        children = node_spec.get("children", [])
        if not isinstance(children, list):
            raise ConstructionError("spec children must be a list")
        stack.extend(children)

    # Shape/identity pass, still before building any nodes.
    all_ids: Set[str] = set()

    def collect(node_spec) -> None:
        unknown = set(node_spec.keys()) - _TREE_SPEC_KEYS
        if unknown:
            raise ConstructionError(f"unknown tree spec keys: {sorted(unknown)}")
        if "id" not in node_spec or "value" not in node_spec:
            raise ConstructionError("tree spec nodes require id and value")
        node_id = _require_id(node_spec["id"], "spec id")
        _require_value(node_spec["value"], "spec value")
        if node_id in all_ids:
            raise ConstructionError(f"duplicate node_id in spec: {node_id}")
        all_ids.add(node_id)
        for child in node_spec.get("children", []):
            collect(child)

    collect(spec)

    system = RecursiveAppendageSystem()
    pending_provenance: List[Tuple[str, dict]] = []

    def build(node_spec, parent_id) -> None:
        kwargs = {
            "payloads": node_spec.get("payloads", ()),
            "branching_factor": node_spec.get("branching_factor"),
            "role": node_spec.get("role"),
            "appendage_kind": node_spec.get("appendage_kind", AppendageKind.BRANCH),
        }
        if parent_id is None:
            system.add_root(node_spec["id"], node_spec["value"], **kwargs)
        else:
            system.spawn_child(parent_id, node_spec["id"], node_spec["value"], **kwargs)
        if node_spec.get("provenance") is not None:
            pending_provenance.append((node_spec["id"], node_spec["provenance"]))
        for child in node_spec.get("children", []):
            build(child, node_spec["id"])

    build(spec, None)
    # Provenance last, so derived_from may reference any tree node.
    for node_id, provenance in pending_provenance:
        system.set_provenance(node_id, provenance)
    system.verify_inventory()
    return system


# --------------------------------------------------------------------------
# PrimaryIndexxerEngine: indexes source documents/records
# --------------------------------------------------------------------------

def _tokenize(text: str) -> List[Tuple[str, int]]:
    return [(match.group(0), match.start()) for match in _TOKEN_RE.finditer(text)]


def _document_subject(doc_id: str, fields: Dict[str, str]) -> dict:
    return {
        "doc_id": doc_id,
        "text_sha256": canonical_fingerprint({"fields": fields}),
    }


class PrimaryIndexxerEngine:
    """Exact inverted index over source documents/records."""

    def __init__(self, max_documents=None) -> None:
        self._max_documents = validate_budget(max_documents, what="max_documents")
        self._documents: Dict[str, dict] = {}
        self._postings: Dict[str, List[dict]] = {}

    @property
    def documents(self) -> Mapping[str, dict]:
        return MappingProxyType(copy.deepcopy(self._documents))

    @property
    def postings(self) -> Mapping[str, List[dict]]:
        return MappingProxyType(copy.deepcopy(self._postings))

    # -- intake ---------------------------------------------------------
    def add_document(self, doc_id, text, provenance) -> dict:
        if not isinstance(text, str):
            raise ConstructionError("document text must be a string")
        return self._add(doc_id, "document", {"body": text}, provenance)

    def add_record(self, doc_id, fields, provenance) -> dict:
        if not isinstance(fields, dict) or not fields:
            raise ConstructionError("record fields must be a nonempty object")
        for key, val in fields.items():
            if not isinstance(key, str) or not key.strip():
                raise ConstructionError("record field names must be nonempty strings")
            if not isinstance(val, str):
                raise ConstructionError("record field values must be strings")
        return self._add(doc_id, "record", dict(fields), provenance)

    def _add(self, doc_id, kind, fields, provenance) -> dict:
        doc_id = _require_id(doc_id, "doc_id")
        if doc_id in self._documents:
            raise ConstructionError(f"duplicate doc_id: {doc_id}")
        if (self._max_documents is not None
                and len(self._documents) >= self._max_documents):
            raise ConstructionError(
                f"max_documents budget {self._max_documents} reached"
            )
        prov = _coerce_provenance(
            provenance, set(self._documents), doc_id,
            _document_subject(doc_id, fields),
        )
        if prov is None:
            raise ConstructionError("document provenance is required")
        document = self._build_document(doc_id, kind, fields, prov)
        self._documents[doc_id] = document
        self._index_document(document)
        return self._document_summary(document)

    @staticmethod
    def _build_document(doc_id, kind, fields, prov) -> dict:
        tokens = {name: _tokenize(text) for name, text in fields.items()}
        return {
            "doc_id": doc_id,
            "kind": kind,
            "fields": dict(fields),
            "tokens": tokens,
            "token_count": sum(len(t) for t in tokens.values()),
            "text_sha256": _document_subject(doc_id, fields)["text_sha256"],
            "provenance": prov,
        }

    def _index_document(self, document: dict) -> None:
        for field_name, tokens in document["tokens"].items():
            positions: Dict[str, List[Tuple[int, int]]] = {}
            for index, (token, offset) in enumerate(tokens):
                positions.setdefault(token, []).append((index, offset))
            for token, hits in positions.items():
                self._postings.setdefault(token, []).append({
                    "doc_id": document["doc_id"],
                    "field": field_name,
                    "positions": [hit[0] for hit in hits],
                    "char_offsets": [hit[1] for hit in hits],
                })
        for entries in self._postings.values():
            entries.sort(key=lambda e: (e["doc_id"], e["field"]))

    def _remove_postings(self, doc_id: str) -> None:
        for token in list(self._postings):
            kept = [e for e in self._postings[token] if e["doc_id"] != doc_id]
            if kept:
                self._postings[token] = kept
            else:
                del self._postings[token]

    # -- reindex: no stale postings --------------------------------------
    def reindex_document(self, doc_id, text, provenance) -> dict:
        if not isinstance(text, str):
            raise ConstructionError("document text must be a string")
        return self._replace(doc_id, "document", {"body": text}, provenance)

    def reindex_record(self, doc_id, fields, provenance) -> dict:
        if not isinstance(fields, dict) or not fields:
            raise ConstructionError("record fields must be a nonempty object")
        return self._replace(doc_id, "record", dict(fields), provenance)

    def _replace(self, doc_id, kind, fields, provenance) -> dict:
        doc_id = _require_id(doc_id, "doc_id")
        if doc_id not in self._documents:
            raise ConstructionError(f"unknown doc_id: {doc_id}")
        # Validate fully before touching the live index (atomic).
        prov = _coerce_provenance(
            provenance, set(self._documents) - {doc_id}, doc_id,
            _document_subject(doc_id, fields),
        )
        if prov is None:
            raise ConstructionError("document provenance is required")
        document = self._build_document(doc_id, kind, fields, prov)
        self._remove_postings(doc_id)
        self._documents[doc_id] = document
        self._index_document(document)
        return self._document_summary(document)

    def reindex(self) -> dict:
        """Rebuild every posting from stored documents; verify result."""
        self._postings = {}
        for doc_id in sorted(self._documents):
            self._index_document(self._documents[doc_id])
        return self.verify_inventory()

    # -- search ------------------------------------------------------------
    def search_term(self, term) -> List[dict]:
        if not isinstance(term, str) or not term or any(c.isspace() for c in term):
            raise ConstructionError("term must be a single exact token")
        return copy.deepcopy(self._postings.get(term, []))

    def search_phrase(self, phrase) -> List[dict]:
        if not isinstance(phrase, str) or not phrase.strip():
            raise ConstructionError("phrase must be a nonempty string")
        wanted = [token for token, _ in _tokenize(phrase)]
        if len(wanted) == 1:
            return self.search_term(wanted[0])
        results = []
        for doc_id in sorted(self._documents):
            document = self._documents[doc_id]
            for field_name in sorted(document["tokens"]):
                tokens = [token for token, _ in document["tokens"][field_name]]
                starts = [
                    i for i in range(len(tokens) - len(wanted) + 1)
                    if tokens[i:i + len(wanted)] == wanted
                ]
                if starts:
                    results.append({
                        "doc_id": doc_id, "field": field_name,
                        "positions": starts,
                        "char_offsets": [
                            document["tokens"][field_name][i][1] for i in starts
                        ],
                    })
        return results

    # -- manifest / inventory ----------------------------------------------
    @staticmethod
    def _document_summary(document: dict) -> dict:
        return {
            "doc_id": document["doc_id"],
            "kind": document["kind"],
            "fields": sorted(document["fields"]),
            "token_count": document["token_count"],
            "text_sha256": document["text_sha256"],
            "provenance": copy.deepcopy(document["provenance"]),
        }

    def export_manifest(self) -> dict:
        manifest = {
            "schema": PRIMARY_SCHEMA,
            "documents": [
                self._document_summary(self._documents[doc_id])
                for doc_id in sorted(self._documents)
            ],
            "postings": {
                term: copy.deepcopy(self._postings[term])
                for term in sorted(self._postings)
            },
        }
        manifest["fingerprint"] = manifest_digest(manifest)
        return manifest

    def fingerprint(self) -> str:
        return self.export_manifest()["fingerprint"]

    def verify_inventory(self) -> dict:
        for doc_id, document in self._documents.items():
            if not isinstance(document, dict) \
                    or document.get("doc_id") != doc_id:
                raise ConstructionError(
                    f"document key/id mismatch: key {doc_id!r}")
        for term, entries in self._postings.items():
            if not isinstance(term, str) or not term \
                    or not isinstance(entries, list):
                raise ConstructionError("postings key/entries invalid")
            for entry in entries:
                if not isinstance(entry, dict) \
                        or entry.get("doc_id") not in self._documents:
                    raise ConstructionError(
                        f"posting key {term!r} references unknown document")
        rebuilt: Dict[str, List[dict]] = {}
        probe = PrimaryIndexxerEngine()
        probe._postings = rebuilt
        for doc_id in sorted(self._documents):
            probe._index_document(self._documents[doc_id])
        if rebuilt != self._postings:
            raise ConstructionError(
                "primary postings disagree with stored documents (stale index)"
            )
        for document in self._documents.values():
            validate_provenance(
                document["provenance"],
                set(self._documents) - {document["doc_id"]},
                document["doc_id"],
                _document_subject(document["doc_id"], document["fields"]),
            )
        return {
            "ok": True,
            "documents": len(self._documents),
            "terms": len(self._postings),
            "fingerprint": self.fingerprint(),
        }


PrimaryIndexxer = PrimaryIndexxerEngine


def _validate_primary_manifest(manifest) -> None:
    if not isinstance(manifest, dict):
        raise ManifestError("manifest must be an object")
    expected = {"schema", "documents", "postings", "fingerprint"}
    if set(manifest.keys()) != expected:
        raise ManifestError(
            f"primary manifest keys must be exactly {sorted(expected)}, "
            f"got {sorted(manifest.keys())}"
        )
    if manifest["schema"] != PRIMARY_SCHEMA:
        raise ManifestError(f"unknown manifest schema: {manifest['schema']!r}")
    _check_manifest_fingerprint(manifest)
    documents = manifest["documents"]
    if not isinstance(documents, list):
        raise ManifestError("primary manifest documents must be a list")
    doc_ids: Set[str] = set()
    token_counts: Dict[str, int] = {}
    provenance_by_id: Dict[str, Optional[dict]] = {}
    for document in documents:
        if not isinstance(document, dict) or set(document.keys()) != {
            "doc_id", "kind", "fields", "token_count", "text_sha256", "provenance",
        }:
            raise ManifestError("primary manifest document has wrong keys")
        doc_id = _require_id(document["doc_id"], "doc_id")
        if doc_id in doc_ids:
            raise ManifestError(f"duplicate doc_id in manifest: {doc_id}")
        doc_ids.add(doc_id)
        if document["kind"] not in ("document", "record"):
            raise ManifestError(f"unknown document kind: {document['kind']!r}")
        if not _is_int(document["token_count"]) or document["token_count"] < 0:
            raise ManifestError("token_count must be a non-negative integer")
        if not isinstance(document["text_sha256"], str) or not _DIGEST_RE.fullmatch(
            document["text_sha256"]
        ):
            raise ManifestError("text_sha256 must be a SHA-256 hex string")
        token_counts[doc_id] = document["token_count"]
        provenance_by_id[doc_id] = document["provenance"]
    for document in documents:
        validate_provenance(
            document["provenance"], doc_ids - {document["doc_id"]},
            document["doc_id"],
            {"doc_id": document["doc_id"], "text_sha256": document["text_sha256"]},
        )
    _assert_provenance_acyclic(provenance_by_id)
    postings = manifest["postings"]
    if not isinstance(postings, dict):
        raise ManifestError("primary manifest postings must be an object")
    for term, entries in postings.items():
        if not isinstance(term, str) or not term or not isinstance(entries, list):
            raise ManifestError("postings must map terms to entry lists")
        for entry in entries:
            if not isinstance(entry, dict) or set(entry.keys()) != {
                "doc_id", "field", "positions", "char_offsets",
            }:
                raise ManifestError("posting entry has wrong keys")
            if entry["doc_id"] not in doc_ids:
                raise ManifestError(
                    f"posting for {term!r} references unknown doc {entry['doc_id']}"
                )
            positions = entry["positions"]
            offsets = entry["char_offsets"]
            if (not isinstance(positions, list) or not isinstance(offsets, list)
                    or len(positions) != len(offsets) or not positions
                    or any(not _is_int(p) or p < 0 for p in positions)
                    or any(not _is_int(o) or o < 0 for o in offsets)
                    or positions != sorted(set(positions))):
                raise ManifestError(f"posting positions invalid for term {term!r}")
            if max(positions) >= max(token_counts[entry["doc_id"]], 1) and \
                    token_counts[entry["doc_id"]] > 0 and \
                    max(positions) >= token_counts[entry["doc_id"]]:
                raise ManifestError(
                    f"posting position beyond token_count for term {term!r}"
                )


# --------------------------------------------------------------------------
# MetaIndexxerEngine: indexes manifests, not source text
# --------------------------------------------------------------------------

class MetaIndexxerEngine:
    """Cross-manifest index with re-ingest replacement semantics.

    Coverage is always derived from the current store, never from
    incremented counters, so re-ingesting the same manifest cannot
    double-count and re-ingesting an updated manifest under the same
    id replaces the stale digest immediately.
    """

    def __init__(self, max_manifests=None) -> None:
        self._max_manifests = validate_budget(max_manifests, what="max_manifests")
        self._manifests: Dict[str, dict] = {}

    @property
    def manifests(self) -> Mapping[str, dict]:
        return MappingProxyType(copy.deepcopy(self._manifests))

    def add_manifest(self, manifest_id, manifest) -> dict:
        manifest_id = _require_id(manifest_id, "manifest_id")
        if not isinstance(manifest, dict):
            raise ManifestError("manifest must be an object")
        schema = manifest.get("schema")
        if schema == CONTAINMENT_SCHEMA:
            _parse_containment_manifest(manifest)
        elif schema == PRIMARY_SCHEMA:
            _validate_primary_manifest(manifest)
        else:
            raise ManifestError(f"unknown manifest schema: {schema!r}")
        fingerprint = _check_manifest_fingerprint(manifest)
        stored = copy.deepcopy(manifest)
        # Fingerprint collision: same digest, different content.
        for other_id, other in self._manifests.items():
            if other["fingerprint"] == fingerprint and other != stored:
                raise FingerprintCollisionError(
                    f"fingerprint {fingerprint} already bound to different "
                    f"content under {other_id}"
                )
        existing = self._manifests.get(manifest_id)
        if existing is not None and existing == stored:
            return {"manifest_id": manifest_id, "fingerprint": fingerprint,
                    "replaced": False, "duplicate": True}
        if existing is None and self._max_manifests is not None \
                and len(self._manifests) >= self._max_manifests:
            raise ConstructionError(
                f"max_manifests budget {self._max_manifests} reached"
            )
        self._manifests[manifest_id] = stored
        return {"manifest_id": manifest_id, "fingerprint": fingerprint,
                "replaced": existing is not None, "duplicate": False}

    # Re-ingest is the same operation: identical = no-op, updated =
    # atomic replacement, coverage/digest always current.
    def reingest_manifest(self, manifest_id, manifest) -> dict:
        return self.add_manifest(manifest_id, manifest)

    def get_manifest(self, manifest_id) -> dict:
        try:
            return copy.deepcopy(self._manifests[manifest_id])
        except KeyError:
            raise ConstructionError(f"unknown manifest_id: {manifest_id}")

    def manifest_digest_of(self, manifest_id) -> str:
        return self.get_manifest(manifest_id)["fingerprint"]

    def coverage(self) -> dict:
        containment = [m for m in self._manifests.values()
                       if m["schema"] == CONTAINMENT_SCHEMA]
        primary = [m for m in self._manifests.values()
                   if m["schema"] == PRIMARY_SCHEMA]
        return {
            "manifests": len(self._manifests),
            "containment_manifests": len(containment),
            "primary_manifests": len(primary),
            "nodes": sum(len(m["nodes"]) for m in containment),
            "documents": sum(len(m["documents"]) for m in primary),
            "terms": sum(len(m["postings"]) for m in primary),
        }

    def duplicates(self) -> Dict[str, List[str]]:
        by_fingerprint: Dict[str, List[str]] = {}
        for manifest_id, manifest in self._manifests.items():
            by_fingerprint.setdefault(manifest["fingerprint"], []).append(manifest_id)
        return {
            fingerprint: sorted(ids)
            for fingerprint, ids in by_fingerprint.items() if len(ids) > 1
        }

    def find_node(self, node_id) -> List[dict]:
        results = []
        for manifest_id in sorted(self._manifests):
            manifest = self._manifests[manifest_id]
            if manifest["schema"] != CONTAINMENT_SCHEMA:
                continue
            for node in manifest["nodes"]:
                if node["node_id"] == node_id:
                    results.append({"manifest_id": manifest_id,
                                    "node": copy.deepcopy(node)})
        return results

    def find_document(self, doc_id) -> List[dict]:
        results = []
        for manifest_id in sorted(self._manifests):
            manifest = self._manifests[manifest_id]
            if manifest["schema"] != PRIMARY_SCHEMA:
                continue
            for document in manifest["documents"]:
                if document["doc_id"] == doc_id:
                    results.append({"manifest_id": manifest_id,
                                    "document": copy.deepcopy(document)})
        return results

    def find_by_provenance(self, source=None, actor=None, digest=None,
                           source_ref=None) -> List[dict]:
        wanted = {"source": source, "actor": actor,
                  "digest": digest, "source_ref": source_ref}
        if all(value is None for value in wanted.values()):
            raise ConstructionError(
                "find_by_provenance requires at least one criterion"
            )
        results = []
        for manifest_id in sorted(self._manifests):
            manifest = self._manifests[manifest_id]
            entries = []
            if manifest["schema"] == CONTAINMENT_SCHEMA:
                entries = [(node["node_id"], node["provenance"])
                           for node in manifest["nodes"]]
            elif manifest["schema"] == PRIMARY_SCHEMA:
                entries = [(doc["doc_id"], doc["provenance"])
                           for doc in manifest["documents"]]
            for entry_id, provenance in entries:
                if provenance is None:
                    continue
                if all(value is None or provenance.get(key) == value
                       for key, value in wanted.items()):
                    results.append({
                        "manifest_id": manifest_id, "entry_id": entry_id,
                        "provenance": copy.deepcopy(provenance),
                    })
        return results

    def _containment_nodes(self, manifest_id) -> Dict[str, dict]:
        manifest = self.get_manifest(manifest_id)
        if manifest["schema"] != CONTAINMENT_SCHEMA:
            raise ConstructionError(f"{manifest_id} is not a containment manifest")
        nodes: Dict[str, dict] = {}
        for node in manifest["nodes"]:
            node_id = node["node_id"]
            if node_id in nodes:
                raise ConstructionError(
                    f"duplicate node identity in manifest: {node_id}")
            nodes[node_id] = node
        return nodes

    def dependency_closure(self, manifest_id, node_id) -> List[str]:
        nodes = self._containment_nodes(manifest_id)
        if node_id not in nodes:
            raise ConstructionError(f"unknown node_id {node_id} in {manifest_id}")
        closure: Set[str] = set()
        stack = list(nodes[node_id]["children"])
        while stack:
            current = stack.pop()
            if current not in closure:
                closure.add(current)
                stack.extend(nodes[current]["children"])
        return sorted(closure)

    def impact(self, manifest_id, node_id) -> dict:
        nodes = self._containment_nodes(manifest_id)
        if node_id not in nodes:
            raise ConstructionError(f"unknown node_id {node_id} in {manifest_id}")
        ancestors = []
        current = nodes[node_id]["parent_id"]
        while current is not None:
            ancestors.append(current)
            current = nodes[current]["parent_id"]
        also_in = sorted(
            other_id for other_id in self._manifests
            if other_id != manifest_id
            and self._manifests[other_id]["schema"] == CONTAINMENT_SCHEMA
            and any(node["node_id"] == node_id
                    for node in self._manifests[other_id]["nodes"])
        )
        return {"node_id": node_id, "ancestors": ancestors,
                "also_in_manifests": also_in}

    def verify_inventory(self) -> dict:
        for manifest_id, manifest in self._manifests.items():
            _require_id(manifest_id, "manifest_id")
            if not isinstance(manifest, dict):
                raise ConstructionError(
                    f"manifest key {manifest_id!r} does not hold a manifest")
            if manifest.get("schema") == CONTAINMENT_SCHEMA:
                _parse_containment_manifest(manifest)
            elif manifest.get("schema") == PRIMARY_SCHEMA:
                _validate_primary_manifest(manifest)
            else:
                raise ConstructionError(
                    f"manifest key {manifest_id!r} has unknown schema")
            if _check_manifest_fingerprint(manifest) != manifest["fingerprint"]:
                raise ConstructionError(
                    f"manifest key {manifest_id!r} fingerprint mismatch")
        return {"ok": True, "coverage": self.coverage(),
                "duplicates": self.duplicates()}


MetaIndexxer = MetaIndexxerEngine


# --------------------------------------------------------------------------
# KnowledgeVault + RegisterMachine
# --------------------------------------------------------------------------

class KnowledgeVault:
    """Provenance-bound payload store; digest verified on read/write."""

    def __init__(self) -> None:
        self._entries: Dict[str, dict] = {}

    @property
    def entries(self) -> Mapping[str, dict]:
        return MappingProxyType(copy.deepcopy(self._entries))

    @staticmethod
    def _subject(key: str, payload: dict) -> dict:
        return {"vault_key": key, "payload_digest": canonical_fingerprint(payload)}

    def put(self, key, payload, provenance, replace=False) -> dict:
        key = _require_id(key, "vault key")
        if not isinstance(payload, dict):
            raise ConstructionError("vault payload must be an object")
        _validate_json_value(payload, "vault payload")
        prov = _coerce_provenance(
            provenance, set(self._entries) - {key}, key,
            self._subject(key, payload),
        )
        if prov is None:
            raise ConstructionError("vault provenance is required")
        existing = self._entries.get(key)
        if existing is not None:
            if existing["payload"] == payload and existing["provenance"] == prov:
                return {"key": key, "duplicate": True, "replaced": False}
            if not replace:
                raise ConstructionError(
                    f"vault key {key} exists; pass replace=True to overwrite"
                )
        self._entries[key] = {"payload": copy.deepcopy(payload), "provenance": prov}
        return {"key": key, "duplicate": False, "replaced": existing is not None}

    def get(self, key) -> dict:
        try:
            entry = self._entries[key]
        except KeyError:
            raise ConstructionError(f"unknown vault key: {key}")
        validate_provenance(
            entry["provenance"], set(self._entries) - {key}, key,
            self._subject(key, entry["payload"]),
        )
        return copy.deepcopy(entry["payload"])

    def keys(self) -> List[str]:
        return sorted(self._entries)

    def verify_inventory(self) -> dict:
        for key, entry in self._entries.items():
            _require_id(key, "vault key")
            if not isinstance(entry, dict) \
                    or set(entry.keys()) != {"payload", "provenance"}:
                raise ConstructionError(
                    f"vault key {key!r} does not hold a valid entry")
            # get() binds provenance to this exact key + payload, so a
            # key/identity swap is detected rather than served.
            self.get(key)
        return {"ok": True, "entries": len(self._entries)}


class RegisterMachine:
    """Registry binding names to engines; kind checked, no conflicts."""

    _KINDS = (
        (PrimaryIndexxerEngine, "primary"),
        (MetaIndexxerEngine, "meta"),
        (RecursiveContainmentIndexxer, "containment"),
        (KnowledgeVault, "vault"),
    )

    def __init__(self) -> None:
        self._engines: Dict[str, Tuple[str, object]] = {}

    @property
    def engines(self) -> Mapping[str, Tuple[str, object]]:
        return MappingProxyType(dict(self._engines))

    @classmethod
    def _kind_of(cls, engine) -> str:
        for engine_type, kind in cls._KINDS:
            if isinstance(engine, engine_type):
                return kind
        raise ConstructionError(
            f"unregistrable engine type: {type(engine).__name__}"
        )

    def register(self, name, engine, kind=None):
        name = _require_id(name, "machine name")
        actual_kind = self._kind_of(engine)
        if kind is not None and kind != actual_kind:
            raise ConstructionError(
                f"kind mismatch for {name}: declared {kind}, actual {actual_kind}"
            )
        existing = self._engines.get(name)
        if existing is not None:
            if existing[1] is engine:
                return engine
            raise ConstructionError(f"machine name conflict: {name}")
        self._engines[name] = (actual_kind, engine)
        return engine

    def get(self, name):
        try:
            return self._engines[name][1]
        except KeyError:
            raise ConstructionError(f"unknown machine: {name}")

    def kind_of(self, name) -> str:
        try:
            return self._engines[name][0]
        except KeyError:
            raise ConstructionError(f"unknown machine: {name}")

    def names(self) -> List[str]:
        return sorted(self._engines)

    def verify_inventory(self) -> dict:
        for name, (kind, engine) in self._engines.items():
            _require_id(name, "machine name")
            if self._kind_of(engine) != kind:
                raise ConstructionError(
                    f"machine key/kind mismatch: {name!r}")
        return {"ok": True, "machines": len(self._engines)}


# --------------------------------------------------------------------------
# Demo
# --------------------------------------------------------------------------

def _demo() -> int:
    system = build_tree({
        "id": "n12", "value": 12, "payloads": [13, 25],
        "children": [{
            "id": "n13", "value": 13, "payloads": [25],
            "children": [{"id": "n25", "value": 25}],
        }],
    })
    print("[RED] containment 12 -> 13 -> 25 explicit edges; "
          f"direct 12->25: {system.contains_direct('n12', 'n25')}, "
          f"transitive: {system.contains_transitive('n12', 'n25')}")
    print(f"[BLACK] containment fingerprint {system.fingerprint()[:16]}... "
          f"inventory {system.verify_inventory()['nodes']} nodes")

    primary = PrimaryIndexxerEngine()
    fields = {"body": "Bubbles Indexxer bubbles exact positions"}
    primary.add_document("doc1", fields["body"], make_provenance(
        "demo", "bubbles", "2026-12-27T19:45:00-06:00",
        source_ref="demo://doc1", config={"budget": 10},
        subject=_document_subject("doc1", fields),
    ))
    print(f"[BLUE] primary exact 'Bubbles' hits {primary.search_term('Bubbles')}")
    print(f"[BLUE] primary phrase 'Indexxer bubbles' "
          f"{primary.search_phrase('Indexxer bubbles')}")

    meta = MetaIndexxerEngine()
    meta.add_manifest("containment", system.export_manifest())
    meta.add_manifest("primary", primary.export_manifest())
    print(f"[GREEN] meta coverage {meta.coverage()}")
    print(f"[GREEN] meta closure n12 {meta.dependency_closure('containment', 'n12')}")
    print("[BLACK] receipt sealed: indexxer demo complete")
    return 0


if __name__ == "__main__":
    raise SystemExit(_demo())
