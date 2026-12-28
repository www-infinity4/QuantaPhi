"""Regression tests: four Indexxer repairs + atomic containment +
distinct Primary/Meta capabilities + preserved original API."""

import copy
import dataclasses
import json
import random
import unittest
from unittest import mock

try:
    from src.indexxer import (
        AppendageKind, AppendageTemplate, ConstructionError, KnowledgeVault,
        MetaIndexxerEngine, OriginKind, PrimaryIndexxerEngine,
        ProvenanceRecord, RecursiveAppendageSystem,
        RecursiveContainmentIndexxer, RegisterMachine, build_tree,
        make_provenance, manifest_digest,
    )
    from src import indexxer as ix
except ImportError:  # packet-local run with src on sys.path
    from indexxer import (  # noqa
        AppendageKind, AppendageTemplate, ConstructionError, KnowledgeVault,
        MetaIndexxerEngine, OriginKind, PrimaryIndexxerEngine,
        ProvenanceRecord, RecursiveAppendageSystem,
        RecursiveContainmentIndexxer, RegisterMachine, build_tree,
        make_provenance, manifest_digest,
    )
    import indexxer as ix

WHEN = "2026-12-27T19:45:00-06:00"


def node_prov(node_id, value, **overrides):
    kwargs = dict(
        source="test", actor="bubbles", recorded_at=WHEN,
        source_ref=f"test://{node_id}", config={"budget": 5},
        subject={"node_id": node_id, "value": value},
    )
    kwargs.update(overrides)
    return make_provenance(**kwargs)


def doc_prov(doc_id, fields, **overrides):
    kwargs = dict(
        source="test", actor="bubbles", recorded_at=WHEN,
        source_ref=f"test://{doc_id}", config={},
        subject=ix._document_subject(doc_id, fields),
    )
    kwargs.update(overrides)
    return make_provenance(**kwargs)


def chain():
    system = RecursiveContainmentIndexxer()
    system.add_root("n12", 12, payloads=[13, 25])
    system.spawn_child("n12", "n13", 13, payloads=[25])
    system.spawn_child("n13", "n25", 25)
    return system


def reseal(manifest):
    manifest = copy.deepcopy(manifest)
    manifest["fingerprint"] = manifest_digest(manifest)
    return manifest


class TestPreservedContainment(unittest.TestCase):
    def test_chain_direct_transitive_reverse(self):
        system = chain()
        self.assertTrue(system.contains_direct("n12", "n13"))
        self.assertTrue(system.contains_direct("n13", "n25"))
        self.assertFalse(system.contains_direct("n12", "n25"))
        self.assertTrue(system.contains_transitive("n12", "n25"))
        self.assertFalse(system.contains_transitive("n25", "n12"))
        with self.assertRaises(ConstructionError):
            system.spawn_child("n25", "bad", 12)

    def test_smaller_alone_does_not_contain(self):
        # Numerical ordering is not containment: explicit edge required.
        system = RecursiveContainmentIndexxer()
        system.add_root("n12", 12)
        system.add_root("n25", 25)
        self.assertFalse(system.contains_direct("n12", "n25"))
        self.assertFalse(system.contains_transitive("n12", "n25"))
        system.link_child("n12", "n25")
        self.assertTrue(system.contains_direct("n12", "n25"))

    def test_unique_ids_and_integer_only(self):
        system = chain()
        with self.assertRaises(ConstructionError):
            system.add_root("n12", 99)
        for bad in (True, 1.5, "12", None):
            with self.assertRaises(ConstructionError):
                system.add_root(f"x{bad!r}", bad)
            with self.assertRaises(ConstructionError):
                system.spawn_child("n25", f"y{bad!r}", bad)

    def test_nodes_immutable(self):
        node = chain().get_node("n12")
        self.assertIsInstance(node.children, tuple)
        with self.assertRaises(dataclasses.FrozenInstanceError):
            node.value = 99

    def test_expand_recursive_invariants(self):
        system = chain()
        created = system.expand_recursive("n25", deltas=(1, 2, 4), max_depth=2)
        self.assertEqual(created, 12)
        for node in system.nodes.values():
            for child_id in node.children:
                self.assertLess(node.value, system.get_node(child_id).value)
            for payload in node.payloads:
                self.assertLess(node.value, payload)
        self.assertTrue(system.verify_inventory()["ok"])


class TestAtomicExpansion(unittest.TestCase):
    def assert_unchanged(self, system, snapshot_manifest, snapshot_nodes):
        self.assertIs(system._nodes, snapshot_nodes)
        self.assertEqual(system.export_manifest(), snapshot_manifest)
        self.assertEqual(
            system.fingerprint(), snapshot_manifest["fingerprint"])

    def test_budget_failure_leaves_state_unchanged(self):
        system = chain()
        manifest, nodes = system.export_manifest(), system._nodes
        with self.assertRaises(ConstructionError):
            system.expand_recursive("n25", max_depth=3, budget=5)
        self.assert_unchanged(system, manifest, nodes)

    def test_invalid_edge_failure_leaves_state_unchanged(self):
        system = chain()
        system.add_root("n25.c0", 100)  # collides with planned child id
        manifest, nodes = system.export_manifest(), system._nodes
        with self.assertRaises(ConstructionError):
            system.expand_recursive("n25", max_depth=2)
        self.assert_unchanged(system, manifest, nodes)

    def test_branching_failure_leaves_state_unchanged(self):
        system = RecursiveContainmentIndexxer()
        system.add_root("r", 1, branching_factor=2)
        manifest, nodes = system.export_manifest(), system._nodes
        with self.assertRaises(ConstructionError):
            system.expand_recursive("r", deltas=(1, 2, 3), max_depth=1)
        self.assert_unchanged(system, manifest, nodes)

    def test_injected_failure_leaves_state_unchanged(self):
        system = chain()
        manifest, nodes = system.export_manifest(), system._nodes
        original_swap = system._swap_nodes

        def boom(new_nodes):
            raise RuntimeError("injected failure")

        system._swap_nodes = boom
        try:
            with self.assertRaises(RuntimeError):
                system.expand_recursive("n25", max_depth=1)
        finally:
            system._swap_nodes = original_swap
        self.assert_unchanged(system, manifest, nodes)
        # And the system still works afterwards.
        self.assertEqual(system.expand_recursive("n25", max_depth=1), 3)

    def test_bool_float_budgets_rejected(self):
        system = chain()
        for bad in (True, 1.5, "3", -1):
            with self.assertRaises(ConstructionError):
                system.expand_recursive("n25", budget=bad)
            with self.assertRaises(ConstructionError):
                build_tree({"id": "a", "value": 1}, budget=bad)
            with self.assertRaises(ConstructionError):
                PrimaryIndexxerEngine(max_documents=bad)
            with self.assertRaises(ConstructionError):
                MetaIndexxerEngine(max_manifests=bad)


class TestRepair1Fingerprint(unittest.TestCase):
    def test_different_graphs_different_fingerprints(self):
        fork = RecursiveContainmentIndexxer()
        fork.add_root("n12", 12, payloads=[13, 25])
        fork.spawn_child("n12", "n13", 13, payloads=[25])
        fork.spawn_child("n12", "n25", 25)
        self.assertNotEqual(chain().fingerprint(), fork.fingerprint())

    def test_provenance_branching_role_kind_in_fingerprint(self):
        base = chain().fingerprint()

        with_prov = chain()
        with_prov.set_provenance("n12", node_prov("n12", 12))
        self.assertNotEqual(base, with_prov.fingerprint())
        manifest = with_prov.export_manifest()
        node = [n for n in manifest["nodes"] if n["node_id"] == "n12"][0]
        self.assertEqual(node["provenance"]["source_ref"], "test://n12")
        self.assertEqual(node["provenance"]["config"], {"budget": 5})

        branched = RecursiveContainmentIndexxer()
        branched.add_root("n12", 12, payloads=[13, 25], branching_factor=3)
        branched.spawn_child("n12", "n13", 13, payloads=[25])
        branched.spawn_child("n13", "n25", 25)
        self.assertNotEqual(base, branched.fingerprint())

        roled = RecursiveContainmentIndexxer()
        roled.add_root("n12", 12, payloads=[13, 25], role="primary")
        roled.spawn_child("n12", "n13", 13, payloads=[25])
        roled.spawn_child("n13", "n25", 25)
        self.assertNotEqual(base, roled.fingerprint())

    def test_deterministic_and_roundtrip(self):
        self.assertEqual(chain().fingerprint(), chain().fingerprint())
        manifest = chain().export_manifest()
        restored = RecursiveContainmentIndexxer.from_manifest(manifest)
        self.assertEqual(restored.export_manifest(), manifest)

    def test_tampered_manifest_rejected(self):
        manifest = chain().export_manifest()
        manifest["nodes"][0]["value"] = 11
        with self.assertRaises(ConstructionError):
            RecursiveContainmentIndexxer.from_manifest(manifest)


class TestRepair2Branching(unittest.TestCase):
    def test_negative_bool_float_str_rejected(self):
        system = RecursiveContainmentIndexxer()
        for bad in (-1, True, 1.5, "2"):
            with self.assertRaises(ConstructionError):
                system.add_root(f"r{bad!r}", 1, branching_factor=bad)

    def test_zero_is_leaf_and_capacity_atomic(self):
        system = RecursiveContainmentIndexxer()
        system.add_root("leaf", 1, branching_factor=0)
        with self.assertRaises(ConstructionError):
            system.spawn_child("leaf", "c", 2)
        system.add_root("r", 1, branching_factor=1)
        system.spawn_child("r", "a", 2)
        before = system.export_manifest()
        with self.assertRaises(ConstructionError):
            system.spawn_child("r", "b", 3)
        self.assertEqual(system.export_manifest(), before)
        self.assertNotIn("b", system.nodes)


class TestRepair3Provenance(unittest.TestCase):
    def test_valid_record_and_provenance_record_class(self):
        record = ProvenanceRecord.create(
            "test", "bubbles", WHEN, source_ref="test://n12",
            config={"budget": 5}, subject={"node_id": "n12", "value": 12},
        )
        system = chain()
        system.set_provenance("n12", record)
        self.assertEqual(
            system.get_node("n12").provenance["source_ref"], "test://n12")

    def test_forged_digest_rejected(self):
        forged = node_prov("n12", 12)
        forged["digest"] = "0" * 64
        with self.assertRaises(ConstructionError):
            chain().set_provenance("n12", forged)
        # Digest bound to a different payload is also rejected.
        other = node_prov("n13", 13)
        with self.assertRaises(ConstructionError):
            chain().set_provenance("n12", other)

    def test_invalid_records_rejected(self):
        system = chain()
        good = node_prov("n12", 12)
        cases = []
        missing = dict(good); del missing["source_ref"]; cases.append(missing)
        extra = dict(good); extra["extra"] = 1; cases.append(extra)
        empty = node_prov("n12", 12)
        # Rebind digest so only the emptiness is wrong: build manually.
        cases.append({**good, "source": "  "})
        cases.append({**good, "actor": ""})
        cases.append({**good, "source_ref": ""})
        for case in cases:
            with self.assertRaises(ConstructionError):
                system.set_provenance("n12", case)
        with self.assertRaises(ConstructionError):  # naive timestamp
            node_prov("n12", 12, recorded_at="2026-12-27T19:45:00")
        with self.assertRaises(ConstructionError):  # bool budget in config
            node_prov("n12", 12, config={"budget": True})
        with self.assertRaises(ConstructionError):  # float budget in config
            node_prov("n12", 12, config={"node_budget": 1.5})
        with self.assertRaises(ConstructionError):  # unknown derived_from
            system.set_provenance(
                "n12", node_prov("n12", 12, derived_from=["ghost"]))
        with self.assertRaises(ConstructionError):  # self reference
            system.set_provenance(
                "n12", node_prov("n12", 12, derived_from=["n12"]))

    def test_provenance_cycle_in_manifest_rejected(self):
        system = chain()
        system.set_provenance("n12", node_prov("n12", 12, derived_from=["n13"]))
        manifest = system.export_manifest()
        # Forge the reverse provenance edge, reseal fingerprint: the
        # cycle check (not the fingerprint) must reject it.
        for node in manifest["nodes"]:
            if node["node_id"] == "n13":
                node["provenance"] = node_prov(
                    "n13", 13, derived_from=["n12"])
        with self.assertRaises(ConstructionError):
            RecursiveContainmentIndexxer.from_manifest(reseal(manifest))


class TestRepair4EdgeAgreement(unittest.TestCase):
    def test_edges_derived_and_agree(self):
        system = chain()
        self.assertEqual(system.dependency_edges(),
                         [["n12", "n13"], ["n13", "n25"]])
        system.add_root("n99", 99)
        system.add_dependency("n25", "n99")
        self.assertEqual(system.dependency_edges(),
                         [["n12", "n13"], ["n13", "n25"], ["n25", "n99"]])
        self.assertTrue(system.verify_inventory()["ok"])

    def test_subset_superset_reversed_extra_edges_rejected(self):
        manifest = chain().export_manifest()
        subset = copy.deepcopy(manifest)
        subset["dependency_edges"] = [["n12", "n13"]]
        superset = copy.deepcopy(manifest)
        superset["dependency_edges"] = [
            ["n12", "n13"], ["n13", "n25"], ["n12", "n25"]]
        reversed_edge = copy.deepcopy(manifest)
        reversed_edge["dependency_edges"] = [["n13", "n12"], ["n13", "n25"]]
        extra_key = copy.deepcopy(manifest)
        extra_key["extra_edges"] = [["n12", "n25"]]
        for bad in (subset, superset, reversed_edge, extra_key):
            with self.assertRaises(ConstructionError):
                RecursiveContainmentIndexxer.from_manifest(reseal(bad))

    def test_parent_children_disagreement_rejected(self):
        manifest = chain().export_manifest()
        for node in manifest["nodes"]:
            if node["node_id"] == "n25":
                node["parent_id"] = "n12"
        with self.assertRaises(ConstructionError):
            RecursiveContainmentIndexxer.from_manifest(reseal(manifest))

    def test_verify_inventory_catches_internal_tamper(self):
        system = chain()
        tampered = dict(system._nodes)
        tampered["n12"] = ix._replace_node(
            tampered["n12"], children=("n13", "n25"))
        system._nodes = tampered
        with self.assertRaises(ConstructionError):
            system.verify_inventory()


class TestPrimaryEngine(unittest.TestCase):
    def make_primary(self):
        primary = PrimaryIndexxerEngine()
        fields = {"body": "Bubbles Indexxer bubbles exact Bubbles"}
        primary.add_document("doc1", fields["body"], doc_prov("doc1", fields))
        return primary

    def test_exact_term_positions_and_case(self):
        primary = self.make_primary()
        hits = primary.search_term("Bubbles")
        self.assertEqual(hits[0]["positions"], [0, 4])
        self.assertEqual(hits[0]["char_offsets"], [0, 31])
        self.assertEqual(primary.search_term("bubbles")[0]["positions"], [2])
        self.assertEqual(primary.search_term("missing"), [])

    def test_phrase_and_record_fields(self):
        primary = self.make_primary()
        self.assertEqual(
            primary.search_phrase("Indexxer bubbles")[0]["positions"], [1])
        fields = {"title": "Omni Arms", "body": "arms grasp arms"}
        primary.add_record("rec1", fields, doc_prov("rec1", fields))
        hits = primary.search_term("arms")
        self.assertEqual(
            [(h["doc_id"], h["field"], h["positions"]) for h in hits],
            [("rec1", "body", [0, 2])])

    def test_reindex_no_stale_postings(self):
        primary = self.make_primary()
        fields = {"body": "fresh tokens here"}
        primary.reindex_document("doc1", fields["body"], doc_prov("doc1", fields))
        self.assertEqual(primary.search_term("Bubbles"), [])
        self.assertEqual(primary.search_term("fresh")[0]["positions"], [0])
        self.assertTrue(primary.verify_inventory()["ok"])
        rebuilt = primary.reindex()
        self.assertTrue(rebuilt["ok"])
        self.assertEqual(primary.search_term("tokens")[0]["positions"], [1])

    def test_duplicate_and_bad_provenance_rejected(self):
        primary = self.make_primary()
        fields = {"body": "again"}
        with self.assertRaises(ConstructionError):
            primary.add_document("doc1", "again", doc_prov("doc1", fields))
        forged = doc_prov("doc2", fields)
        forged["digest"] = "f" * 64
        with self.assertRaises(ConstructionError):
            primary.add_document("doc2", "again", forged)


class TestMetaEngine(unittest.TestCase):
    def make_meta(self):
        primary = PrimaryIndexxerEngine()
        fields = {"body": "Bubbles Indexxer"}
        primary.add_document("doc1", fields["body"], doc_prov("doc1", fields))
        meta = MetaIndexxerEngine()
        meta.add_manifest("containment", chain().export_manifest())
        meta.add_manifest("primary", primary.export_manifest())
        return meta, primary

    def test_lookup_closure_impact(self):
        meta, _ = self.make_meta()
        self.assertEqual(meta.dependency_closure("containment", "n12"),
                         ["n13", "n25"])
        impact = meta.impact("containment", "n25")
        self.assertEqual(impact["ancestors"], ["n13", "n12"])
        self.assertEqual(len(meta.find_node("n13")), 1)
        self.assertEqual(len(meta.find_document("doc1")), 1)
        self.assertTrue(meta.verify_inventory()["ok"])

    def test_reingest_no_double_count_no_stale_digest(self):
        meta, primary = self.make_meta()
        before = meta.coverage()
        result = meta.reingest_manifest("primary", primary.export_manifest())
        self.assertTrue(result["duplicate"])
        self.assertEqual(meta.coverage(), before)
        old_digest = meta.manifest_digest_of("primary")
        fields = {"body": "Bubbles Indexxer updated"}
        primary.reindex_document(
            "doc1", fields["body"], doc_prov("doc1", fields))
        result = meta.reingest_manifest("primary", primary.export_manifest())
        self.assertTrue(result["replaced"])
        self.assertNotEqual(meta.manifest_digest_of("primary"), old_digest)
        self.assertEqual(meta.coverage()["documents"], 1)
        self.assertEqual(meta.coverage()["manifests"], 2)

    def test_duplicates_and_forged_fingerprint(self):
        meta, primary = self.make_meta()
        meta.add_manifest("primary-copy", primary.export_manifest())
        self.assertEqual(len(meta.duplicates()), 1)
        forged = primary.export_manifest()
        forged["documents"][0]["token_count"] = 999
        with self.assertRaises(ConstructionError):
            meta.add_manifest("forged", forged)

    def test_distinct_capabilities(self):
        primary = PrimaryIndexxerEngine()
        meta = MetaIndexxerEngine()
        self.assertTrue(hasattr(primary, "search_term"))
        self.assertFalse(hasattr(primary, "dependency_closure"))
        self.assertTrue(hasattr(meta, "dependency_closure"))
        self.assertFalse(hasattr(meta, "search_term"))
        self.assertFalse(hasattr(meta, "search_phrase"))


class TestGuidoIntegration(unittest.TestCase):
    def test_build_tree_and_budget(self):
        system = build_tree({
            "id": "core", "value": 1, "branching_factor": 2,
            "children": [
                {"id": "arm", "value": 2, "appendage_kind": "arm"},
                {"id": "leg", "value": 3, "appendage_kind": "leg"},
            ],
        }, budget=3)
        self.assertEqual(system.get_node("arm").appendage_kind, AppendageKind.ARM)
        self.assertEqual(system.get_node("core").origin_kind, OriginKind.ROOT)
        with self.assertRaises(ConstructionError):
            build_tree({"id": "a", "value": 1,
                        "children": [{"id": "b", "value": 2}]}, budget=1)

    def test_appendage_template_grasp_release(self):
        system = RecursiveAppendageSystem()
        system.add_root("core", 1)
        with self.assertRaises(ConstructionError):
            AppendageTemplate("bad", AppendageKind.ARM, reach=True,
                              payload_capacity=1)
        system.register_template(AppendageTemplate(
            "arm-v1", AppendageKind.ARM, reach=10, payload_capacity=5))
        system.spawn_appendage("core", "arm1", 2, template_name="arm-v1")
        receipt = system.grasp("arm1", "panel", item_weight=3)
        self.assertEqual(receipt["grasped"], "panel")
        self.assertEqual(receipt["physical_motion"], "disabled")
        self.assertEqual(system.release("arm1")["released"], "panel")

    def test_register_machine_and_vault(self):
        register = RegisterMachine()
        primary = PrimaryIndexxerEngine()
        register.register("primary", primary, kind="primary")
        self.assertIs(register.get("primary"), primary)
        with self.assertRaises(ConstructionError):
            register.register("primary", MetaIndexxerEngine())
        with self.assertRaises(ConstructionError):
            register.register("wrong", MetaIndexxerEngine(), kind="primary")

        vault = KnowledgeVault()
        payload = {"fact": "43 fights meth"}
        prov = make_provenance(
            "test", "bubbles", WHEN, source_ref="test://vault",
            subject=KnowledgeVault._subject("fact1", payload))
        vault.put("fact1", payload, prov)
        self.assertEqual(vault.get("fact1"), payload)
        forged = dict(prov)
        forged["digest"] = "a" * 64
        with self.assertRaises(ConstructionError):
            vault.put("fact2", payload, forged)
        self.assertTrue(vault.verify_inventory()["ok"])


class TestPinkAuditHoles(unittest.TestCase):
    def test_payloads_stored_and_queryable(self):
        system = chain()
        self.assertEqual(system.payload_values("n12"), (13, 25))
        self.assertTrue(system.contains_payload_value("n12", 25))
        self.assertFalse(system.contains_payload_value("n12", 99))
        self.assertTrue(system.recursively_contains_payload_value("n12", 25))
        with self.assertRaises(ConstructionError):  # duplicate payloads
            system.add_root("dup", 1, payloads=[5, 5])

    def test_unconnected_25_beside_chain(self):
        system = chain()
        system.add_root("n25b", 25)  # same value, no explicit edge
        self.assertTrue(system.contains_transitive("n12", "n25"))
        self.assertFalse(system.contains_direct("n12", "n25b"))
        self.assertFalse(system.contains_transitive("n12", "n25b"))
        self.assertEqual(system.numerical_order("n12", "n25b"), -1)
        self.assertEqual(system.numerical_order("n25", "n25b"), 0)

    def test_numerical_order_unknown_id_not_keyerror(self):
        system = chain()
        with self.assertRaises(ConstructionError):
            system.numerical_order("n12", "ghost")
        with self.assertRaises(ConstructionError):
            system.contains_direct("n12", "ghost")

    def test_node_key_vs_node_id_checked(self):
        system = chain()
        tampered = dict(system._nodes)
        tampered["wrong-key"] = tampered.pop("n25")
        system._nodes = tampered
        with self.assertRaises(ConstructionError):
            system.verify_inventory()

    def test_children_payloads_mutability_type_duplicates(self):
        with self.assertRaises(ConstructionError):  # list, not tuple
            ix.ContainmentNode(node_id="a", value=1, children=["b"])
        with self.assertRaises(ConstructionError):
            ix.ContainmentNode(node_id="a", value=1, payloads=[5])
        with self.assertRaises(ConstructionError):  # duplicate children
            ix.ContainmentNode(node_id="a", value=1, children=("b", "b"))
        with self.assertRaises(ConstructionError):  # duplicate payloads
            ix.ContainmentNode(node_id="a", value=1, payloads=(5, 5))
        with self.assertRaises(ConstructionError):  # bool value
            ix.ContainmentNode(node_id="a", value=True)

    def test_fingerprint_order_and_missing_vs_empty_canonical(self):
        first = RecursiveContainmentIndexxer()
        first.add_root("r", 1)
        first.spawn_child("r", "b", 3)
        first.spawn_child("r", "a", 2)
        second = RecursiveContainmentIndexxer()
        second.add_root("r", 1)
        second.spawn_child("r", "a", 2)
        second.spawn_child("r", "b", 3)
        self.assertEqual(first.fingerprint(), second.fingerprint())
        # Missing dependency_edges/roots/children canonicalizes to empty.
        solo = RecursiveContainmentIndexxer()
        solo.add_root("only", 7)
        manifest = solo.export_manifest()
        stripped = copy.deepcopy(manifest)
        del stripped["dependency_edges"]
        del stripped["roots"]
        del stripped["nodes"][0]["children"]
        del stripped["nodes"][0]["payloads"]
        self.assertEqual(manifest_digest(stripped), manifest["fingerprint"])
        restored = RecursiveContainmentIndexxer.from_manifest(stripped)
        self.assertEqual(restored.fingerprint(), solo.fingerprint())



class TestLatestRepairExactValues(unittest.TestCase):
    def test_root_payloads_exact_never_generated_112(self):
        system = RecursiveContainmentIndexxer()
        created = system.expand_atomic(
            root_id="n12", root_value=12, root_payloads=(13, 25),
            step_deltas=(1, 13), depth_limit=1)
        self.assertEqual(created, 3)
        self.assertEqual(system.get_node("n12").value, 12)
        self.assertEqual(system.payload_values("n12"), (13, 25))
        self.assertNotEqual(system.payload_values("n12"), (112,))
        # No explicit payload_offsets -> generated descendants get
        # no invented payloads.
        self.assertEqual(system.payload_values("n12.c0"), ())
        self.assertEqual(system.payload_values("n12.c1"), ())
        restored = RecursiveContainmentIndexxer.restore(system.serialize())
        self.assertEqual(restored.payload_values("n12"), (13, 25))
        self.assertEqual(restored.export_manifest(), system.export_manifest())
        self.assertEqual(restored.fingerprint(), system.fingerprint())

    def test_explicit_offsets_only_for_generated_descendants(self):
        system = RecursiveContainmentIndexxer()
        system.expand_atomic(
            root_id="n12", root_value=12, root_payloads=(13, 25),
            step_deltas=(1,), depth_limit=2, payload_offsets=(100,))
        self.assertEqual(system.payload_values("n12"), (13, 25))
        self.assertEqual(system.payload_values("n12.c0"), (113,))
        self.assertEqual(system.payload_values("n12.c0.c0"), (114,))

        recursive = chain()
        recursive.expand_recursive("n25", deltas=(1,), max_depth=1)
        self.assertEqual(recursive.payload_values("n25.c0"), ())
        recursive.expand_recursive(
            "n25.c0", deltas=(1,), max_depth=1, payload_offsets=(100,))
        self.assertEqual(recursive.payload_values("n25.c0.c0"), (127,))
        # Existing supplied payloads remain exact after expansion.
        self.assertEqual(recursive.payload_values("n12"), (13, 25))

    def test_preservation_insertion_expansion_retrieval_serialization(self):
        system = RecursiveContainmentIndexxer()
        system.add_root("neg", -7, payloads=[-6, 0, 44], branching_factor=3)
        system.spawn_child("neg", "zero", 0, payloads=[1, 44],
                           branching_factor=2)
        system.expand_recursive(
            "zero", deltas=(5, 9), max_depth=1, payload_offsets=(100,))
        self.assertEqual(system.get_node("neg").value, -7)
        self.assertEqual(system.payload_values("neg"), (-6, 0, 44))
        self.assertEqual(system.get_node("neg").branching_factor, 3)
        self.assertEqual(system.payload_values("zero"), (1, 44))
        self.assertEqual(system.payload_values("zero.c0"), (105,))
        self.assertEqual(system.payload_values("zero.c1"), (109,))
        serialized = system.serialize()
        restored = RecursiveContainmentIndexxer.restore(serialized)
        self.assertEqual(restored.serialize(), serialized)
        for node_id, node in system.nodes.items():
            other = restored.get_node(node_id)
            self.assertEqual(
                (other.value, other.parent_id, other.children,
                 other.payloads, other.branching_factor, other.depth),
                (node.value, node.parent_id, node.children,
                 node.payloads, node.branching_factor, node.depth))
        # Duplicates policy is explicit: duplicate payloads rejected,
        # and bool/float/str are never coerced to integers.
        for bad_payloads in ([13, 13], [True], [13.0], ["13"], [None]):
            with self.assertRaises(ConstructionError):
                RecursiveContainmentIndexxer().expand_atomic(
                    root_id="x", root_value=12, root_payloads=bad_payloads)
        for bad in (True, 12.0, "12", None):
            with self.assertRaises(ConstructionError):
                RecursiveContainmentIndexxer().expand_atomic(
                    root_id="x", root_value=bad, root_payloads=(13,))

    def test_deep_immutability_external_mutation_cannot_alter_state(self):
        payload_list = [13, 25]
        system = RecursiveContainmentIndexxer()
        system.add_root("n12", 12, payloads=payload_list)
        payload_list.append(99)
        self.assertEqual(system.payload_values("n12"), (13, 25))
        with self.assertRaises(TypeError):
            system.nodes["evil"] = system.get_node("n12")
        with self.assertRaises(TypeError):
            del system.nodes["n12"]
        manifest = system.export_manifest()
        fingerprint = system.fingerprint()
        manifest["nodes"][0]["value"] = 999
        manifest["nodes"][0]["payloads"].append(1000)
        manifest["dependency_edges"].append(["n12", "evil"])
        self.assertEqual(system.fingerprint(), fingerprint)
        self.assertEqual(system.payload_values("n12"), (13, 25))

        config = {"budget": 5, "nested": {"values": [1, 2]}}
        record = ProvenanceRecord.create(
            "test", "bubbles", WHEN, source_ref="test://n12",
            config=config, subject={"node_id": "n12", "value": 12})
        config["nested"]["values"].append(3)
        self.assertEqual(record.config["nested"]["values"], (1, 2))
        with self.assertRaises(TypeError):
            record.config["budget"] = 99
        with self.assertRaises(dataclasses.FrozenInstanceError):
            record.source = "evil"
        exported = record.to_dict()
        exported["config"]["nested"]["values"].append(99)
        self.assertEqual(record.config["nested"]["values"], (1, 2))
        system.set_provenance("n12", record)
        provenance = system.get_node("n12").provenance
        provenance["config"]["nested"]["values"].append(100)
        self.assertEqual(
            system.get_node("n12").provenance["config"]["nested"]["values"],
            [1, 2])

        spec = {"id": "root", "value": 1, "payloads": [2, 3],
                "children": [{"id": "child", "value": 2, "payloads": [3]}]}
        built = build_tree(spec)
        spec["payloads"].append(99)
        spec["children"][0]["value"] = 999
        self.assertEqual(built.payload_values("root"), (2, 3))
        self.assertEqual(built.get_node("child").value, 2)

    def test_key_identity_in_all_tables(self):
        primary = PrimaryIndexxerEngine()
        fields = {"body": "exact tokens"}
        primary.add_document("doc1", fields["body"], doc_prov("doc1", fields))
        with self.assertRaises(TypeError):
            primary.documents["evil"] = {}
        primary._documents["wrong-key"] = primary._documents.pop("doc1")
        with self.assertRaises(ConstructionError):
            primary.verify_inventory()

        meta = MetaIndexxerEngine()
        meta.add_manifest("containment", chain().export_manifest())
        with self.assertRaises(TypeError):
            meta.manifests["evil"] = {}
        meta._manifests["containment"]["nodes"][0]["value"] = 999
        with self.assertRaises(ConstructionError):
            meta.verify_inventory()

        vault = KnowledgeVault()
        payload = {"fact": "exact"}
        prov = make_provenance(
            "test", "bubbles", WHEN, source_ref="test://vault",
            subject=KnowledgeVault._subject("fact1", payload))
        vault.put("fact1", payload, prov)
        with self.assertRaises(TypeError):
            vault.entries["evil"] = {}
        vault._entries["wrong-key"] = vault._entries.pop("fact1")
        with self.assertRaises(ConstructionError):
            vault.verify_inventory()

        register = RegisterMachine()
        register.register("primary", PrimaryIndexxerEngine(), kind="primary")
        with self.assertRaises(TypeError):
            register.engines["evil"] = ("primary", PrimaryIndexxerEngine())
        register._engines["primary"] = ("meta", register.get("primary"))
        with self.assertRaises(ConstructionError):
            register.verify_inventory()

        appendages = RecursiveAppendageSystem()
        appendages.register_template(AppendageTemplate(
            "arm-v1", AppendageKind.ARM, reach=10, payload_capacity=5))
        with self.assertRaises(TypeError):
            appendages.templates["evil"] = appendages.templates["arm-v1"]
        appendages._templates["wrong-key"] = appendages._templates.pop("arm-v1")
        with self.assertRaises(ConstructionError):
            appendages.verify_inventory()

    def test_expansion_budget_precomputed_before_child_allocation(self):
        system = chain()
        before_manifest = system.export_manifest()
        before_nodes = system._nodes
        with mock.patch.object(
                ix, "ContainmentNode",
                side_effect=AssertionError("child allocated too early")):
            with self.assertRaises(ConstructionError):
                system.expand_recursive(
                    "n25", deltas=(1, 2, 3), max_depth=10 ** 9, budget=5)
            with self.assertRaises(ConstructionError):
                system.expand_atomic(
                    root_id="huge", root_value=1, root_payloads=(2,),
                    step_deltas=(1,), branching_factor=10 ** 9,
                    depth_limit=10 ** 9, budget=5)
            with self.assertRaises(ConstructionError):
                system.expand_atomic(
                    root_id="huge2", root_value=1, step_deltas=(1, 2, 3),
                    depth_limit=10 ** 9, max_nodes=len(system.nodes) + 2)
            with self.assertRaises(ConstructionError):
                build_tree(
                    {"id": "a", "value": 1,
                     "children": [{"id": "b", "value": 2},
                                  {"id": "c", "value": 3}]},
                    budget=2)
        self.assertIs(system._nodes, before_nodes)
        self.assertEqual(system.export_manifest(), before_manifest)

    def test_canonical_fingerprint_equivalent_ordering(self):
        system = RecursiveContainmentIndexxer()
        system.add_root("r", 1, payloads=[9, 4, 7])
        system.spawn_child("r", "b", 3, payloads=[8, 5])
        system.spawn_child("r", "a", 2)
        system.add_root("z", 20)
        manifest = system.export_manifest()
        reordered = copy.deepcopy(manifest)
        reordered["nodes"] = list(reversed(reordered["nodes"]))
        reordered["dependency_edges"] = list(
            reversed(reordered["dependency_edges"]))
        reordered["roots"] = list(reversed(reordered["roots"]))
        for node in reordered["nodes"]:
            node["children"] = list(reversed(node["children"]))
            node["payloads"] = list(reversed(node["payloads"]))
        self.assertEqual(manifest_digest(reordered), manifest["fingerprint"])
        restored = RecursiveContainmentIndexxer.from_manifest(reordered)
        self.assertEqual(restored.fingerprint(), system.fingerprint())
        # Restoration preserves the order supplied in that manifest,
        # while fingerprint identity remains order-independent.
        self.assertEqual(restored.get_node("r").children, ("a", "b"))
        self.assertEqual(restored.payload_values("r"), (7, 4, 9))
        different = copy.deepcopy(manifest)
        different["nodes"][0]["payloads"] = [4, 7, 10]
        self.assertNotEqual(manifest_digest(different),
                            manifest["fingerprint"])


class TestRandomizedContainmentReference(unittest.TestCase):
    """10,000 deterministic operations vs an independent reference.

    The reference below is a plain dict model written for this test;
    it shares no code with the implementation.  Valid and invalid
    insertions, expansions, queries, serialization/restoration, and
    rollback are compared after every operation.
    """

    SEED = 20261227
    OPERATIONS = 10000

    def test_10000_randomized_operations_against_reference(self):
        rng = random.Random(self.SEED)
        system = RecursiveContainmentIndexxer()
        # Reference: id -> [value, parent, children(list), payloads,
        # branching_factor, depth]
        ref = {}

        def is_int(value):
            return isinstance(value, int) and not isinstance(value, bool)

        def valid_payloads(value, payloads):
            if isinstance(payloads, (str, bytes)) or not isinstance(
                    payloads, (list, tuple)):
                return None
            result = tuple(payloads)
            if any(not is_int(p) or not value < p for p in result):
                return None
            if len(set(result)) != len(result):
                return None
            return result

        def valid_branching(value):
            return value is None or (is_int(value) and value >= 0)

        def valid_offsets(offsets):
            if offsets is None:
                return ()
            if isinstance(offsets, (str, bytes)) or not isinstance(
                    offsets, (list, tuple)):
                return None
            result = tuple(offsets)
            if any(not is_int(o) or o <= 0 for o in result):
                return None
            if len(set(result)) != len(result):
                return None
            return result

        def state_of(sys_):
            return {
                node_id: [node.value, node.parent_id, list(node.children),
                          node.payloads, node.branching_factor, node.depth]
                for node_id, node in sys_.nodes.items()
            }

        def descendants_required(branching, levels):
            if levels == 0 or branching == 0:
                return 0
            if branching == 1:
                return levels
            return sum(branching ** i for i in range(1, levels + 1))

        def ref_add_root(node_id, value, payloads, branching):
            if node_id in ref or not is_int(value):
                return False
            payload_tuple = valid_payloads(value, payloads)
            if payload_tuple is None or not valid_branching(branching):
                return False
            ref[node_id] = [value, None, [], payload_tuple, branching, 0]
            return True

        def ref_spawn(parent_id, child_id, value, payloads, branching):
            if parent_id not in ref or child_id in ref or not is_int(value):
                return False
            parent = ref[parent_id]
            if not parent[0] < value:
                return False
            if parent[4] is not None and len(parent[2]) >= parent[4]:
                return False
            payload_tuple = valid_payloads(value, payloads)
            if payload_tuple is None or not valid_branching(branching):
                return False
            ref[child_id] = [value, parent_id, [], payload_tuple,
                             branching, parent[5] + 1]
            parent[2].append(child_id)
            return True

        def ref_link(parent_id, child_id):
            if parent_id not in ref or child_id not in ref:
                return False
            if parent_id == child_id:
                return False
            parent, child = ref[parent_id], ref[child_id]
            if child[1] is not None or not parent[0] < child[0]:
                return False
            if parent[4] is not None and len(parent[2]) >= parent[4]:
                return False
            delta = parent[5] + 1 - child[5]
            stack = [child_id]
            while stack:
                current_id = stack.pop()
                ref[current_id][5] += delta
                stack.extend(ref[current_id][2])
            child[1] = parent_id
            parent[2].append(child_id)
            return True

        def ref_expand_recursive(parent_id, deltas, depth, max_depth,
                                 budget, offsets):
            if parent_id not in ref:
                return False
            if not is_int(depth) or depth < 0 or not is_int(max_depth) \
                    or max_depth < 0:
                return False
            if budget is not None and (not is_int(budget) or budget < 0):
                return False
            if isinstance(deltas, (str, bytes)) or not isinstance(
                    deltas, (list, tuple)) or not deltas:
                return False
            if any(not is_int(d) or d <= 0 for d in deltas):
                return False
            offset_tuple = valid_offsets(offsets)
            if offset_tuple is None:
                return False
            levels = max(0, max_depth - depth)
            required = descendants_required(len(deltas), levels)
            if budget is not None and required > budget:
                return False
            parent = ref[parent_id]
            if levels > 0 and parent[4] is not None and \
                    len(parent[2]) + len(deltas) > parent[4]:
                return False
            plan = []
            planned = set()

            def collect(current_id, current_value, level):
                if level >= levels:
                    return True
                for index, delta in enumerate(deltas):
                    child_id = f"{current_id}.c{index}"
                    if child_id in ref or child_id in planned:
                        return False
                    planned.add(child_id)
                    plan.append((current_id, child_id,
                                 current_value + delta))
                    if not collect(child_id, current_value + delta,
                                   level + 1):
                        return False
                return True

            if not collect(parent_id, parent[0], 0):
                return False
            for plan_parent, plan_child, plan_value in plan:
                ref[plan_child] = [
                    plan_value, plan_parent, [],
                    tuple(plan_value + o for o in offset_tuple), None,
                    ref[plan_parent][5] + 1,
                ]
                ref[plan_parent][2].append(plan_child)
            return True

        def ref_expand_atomic(root_id, root_value, root_payloads, deltas,
                              offsets, depth_limit, branching, budget,
                              max_nodes, extra_edges, inject_failure_at):
            if root_id in ref or not is_int(root_value):
                return False
            root_payload_tuple = valid_payloads(root_value, root_payloads)
            if root_payload_tuple is None:
                return False
            if isinstance(deltas, (str, bytes)) or not isinstance(
                    deltas, (list, tuple)) or not deltas:
                return False
            if any(not is_int(d) or d <= 0 for d in deltas):
                return False
            offset_tuple = valid_offsets(offsets)
            if offset_tuple is None:
                return False
            if depth_limit is None:
                depth_limit = 0
            if not is_int(depth_limit) or depth_limit < 0:
                return False
            if branching is not None and not valid_branching(branching):
                return False
            if branching is None:
                branching = len(deltas)
            if budget is not None and (not is_int(budget) or budget < 0):
                return False
            if max_nodes is not None and (
                    not is_int(max_nodes) or max_nodes < 0):
                return False
            required = 1 + descendants_required(branching, depth_limit)
            if budget is not None and required > budget:
                return False
            if max_nodes is not None and len(ref) + required > max_nodes:
                return False
            if depth_limit > 0 and branching > len(deltas):
                return False
            plan = []
            planned = {root_id}
            queue = [(root_id, None, root_value, 0, root_payload_tuple)]
            while queue:
                node_id, parent_id, value, level, payloads = queue.pop(0)
                plan.append((node_id, parent_id, value, level, payloads))
                if level < depth_limit:
                    for slot in range(branching):
                        child_id = f"{node_id}.c{slot}"
                        if child_id in ref or child_id in planned:
                            return False
                        planned.add(child_id)
                        child_value = value + deltas[slot]
                        queue.append((
                            child_id, node_id, child_value, level + 1,
                            tuple(child_value + o for o in offset_tuple)))
            if inject_failure_at is not None and inject_failure_at in planned:
                return False
            children = {node_id: [] for node_id, *_ in plan}
            for node_id, parent_id, *_ in plan:
                if parent_id is not None:
                    children[parent_id].append(node_id)
            for edge in extra_edges:
                if not isinstance(edge, (list, tuple)) or len(edge) != 2:
                    return False
                if edge[1] not in children.get(edge[0], []):
                    return False
            for node_id, parent_id, value, level, payloads in plan:
                ref[node_id] = [
                    value, parent_id, list(children[node_id]), payloads,
                    branching if depth_limit > 0 else None, level,
                ]
            return True

        def ref_contains(holder_id, payload_id, transitive):
            if holder_id not in ref or payload_id not in ref:
                return None  # implementation raises ConstructionError
            if holder_id == payload_id:
                return False
            if not transitive:
                return payload_id in ref[holder_id][2]
            if not ref[holder_id][0] < ref[payload_id][0]:
                return False
            stack = list(ref[holder_id][2])
            seen = set()
            while stack:
                current = stack.pop()
                if current == payload_id:
                    return True
                if current not in seen:
                    seen.add(current)
                    stack.extend(ref[current][2])
            return False

        def maybe_bad_int(value):
            return rng.choice([value, value, value, value,
                               True, 1.5, str(value), None, -1])

        def random_payloads(value):
            choices = [
                (), (value + 1,), (value + 1, value + 13),
                [value + 2, value + 3], (value + 1, value + 1),
                (value,), (True,), (value + 1.0,), (str(value + 1),),
            ]
            return rng.choice(choices)

        def random_branching():
            return rng.choice([None, None, 0, 1, 2, 3, -1, True, 1.5, "2"])

        executed = 0
        for step in range(self.OPERATIONS):
            executed += 1
            if len(ref) > 70:
                system = RecursiveContainmentIndexxer()
                ref = {}
                self.assertEqual(state_of(system), ref)
                continue
            roll = rng.randrange(100)
            existing = sorted(ref)
            any_id = rng.choice(existing + [f"n{rng.randrange(40)}",
                                            "ghost"])
            new_id = f"n{rng.randrange(40)}"

            if roll < 18:
                value = maybe_bad_int(rng.randrange(-5, 80))
                payloads = random_payloads(value if is_int(value) else 12)
                branching = random_branching()
                expected_ref = copy.deepcopy(ref)
                # Predict on a copy so a failed prediction cannot
                # mutate the reference used for comparison.
                saved_ref = ref
                ref = expected_ref
                expected = ref_add_root(new_id, value, payloads, branching)
                before_nodes = system._nodes
                try:
                    system.add_root(new_id, value, payloads=payloads,
                                    branching_factor=branching)
                    actual = True
                except ConstructionError:
                    actual = False
                self.assertEqual(actual, expected, f"step {step} add_root")
                if not expected:
                    self.assertIs(system._nodes, before_nodes)
            elif roll < 38:
                value = maybe_bad_int(rng.randrange(-5, 100))
                payloads = random_payloads(value if is_int(value) else 12)
                branching = random_branching()
                expected = ref_spawn(any_id, new_id, value, payloads,
                                     branching)
                before_nodes = system._nodes
                try:
                    system.spawn_child(any_id, new_id, value,
                                       payloads=payloads,
                                       branching_factor=branching)
                    actual = True
                except ConstructionError:
                    actual = False
                self.assertEqual(actual, expected, f"step {step} spawn")
                if not expected:
                    self.assertIs(system._nodes, before_nodes)
            elif roll < 48:
                other_id = rng.choice(existing + [f"n{rng.randrange(40)}",
                                                  "ghost"])
                expected = ref_link(any_id, other_id)
                before_nodes = system._nodes
                try:
                    system.link_child(any_id, other_id)
                    actual = True
                except ConstructionError:
                    actual = False
                self.assertEqual(actual, expected, f"step {step} link")
                if not expected:
                    self.assertIs(system._nodes, before_nodes)
            elif roll < 63:
                deltas = rng.choice([(1,), (1, 2), (1, 2, 3), (2, 5),
                                     (0,), (-1,), (True,), (1.5,), ()])
                depth = rng.choice([0, 0, 0, 1])
                max_depth = rng.choice([0, 1, 2, 3])
                budget = rng.choice([None, None, 0, 1, 3, 7, 20, -1, True])
                offsets = rng.choice([None, None, (100,), (10, 20),
                                      (0,), (10, 10), (True,)])
                expected = ref_expand_recursive(
                    any_id, deltas, depth, max_depth, budget, offsets)
                before_nodes = system._nodes
                try:
                    system.expand_recursive(
                        any_id, deltas=deltas, depth=depth,
                        max_depth=max_depth, budget=budget,
                        payload_offsets=offsets)
                    actual = True
                except ConstructionError:
                    actual = False
                self.assertEqual(actual, expected,
                                 f"step {step} expand_recursive")
                if not expected:
                    self.assertIs(system._nodes, before_nodes)
            elif roll < 78:
                root_value = maybe_bad_int(rng.randrange(-5, 80))
                root_payloads = random_payloads(
                    root_value if is_int(root_value) else 12)
                deltas = rng.choice([(1,), (1, 13), (1, 2, 3), (0,),
                                     (True,), ()])
                offsets = rng.choice([None, None, (100,), (10, 20),
                                      (0,), (10, 10)])
                depth_limit = rng.choice([None, 0, 1, 2])
                branching = rng.choice([None, None, 0, 1, 2, 3, -1, True])
                budget = rng.choice([None, None, 0, 1, 4, 13, -1, 1.5])
                max_nodes = rng.choice([None, None, 1, 10, 80, -1, "9"])
                extra_edges = rng.choice([
                    (), (), ((new_id, f"{new_id}.c0"),),
                    ((new_id, new_id),), ((new_id, "ghost"),),
                ])
                inject = rng.choice([None, None, new_id,
                                     f"{new_id}.c0", "not-planned"])
                expected = ref_expand_atomic(
                    new_id, root_value, root_payloads, deltas, offsets,
                    depth_limit, branching, budget, max_nodes,
                    extra_edges, inject)
                before_nodes = system._nodes
                try:
                    system.expand_atomic(
                        root_id=new_id, root_value=root_value,
                        root_payloads=root_payloads, step_deltas=deltas,
                        payload_offsets=offsets, depth_limit=depth_limit,
                        branching_factor=branching, budget=budget,
                        max_nodes=max_nodes, extra_edges=extra_edges,
                        inject_failure_at=inject)
                    actual = True
                except ConstructionError:
                    actual = False
                self.assertEqual(actual, expected,
                                 f"step {step} expand_atomic")
                if not expected:
                    self.assertIs(system._nodes, before_nodes)
            elif roll < 88:
                other_id = rng.choice(existing + [f"n{rng.randrange(40)}",
                                                  "ghost"])
                transitive = rng.choice([False, True])
                expected = ref_contains(any_id, other_id, transitive)
                if expected is None:
                    with self.assertRaises(ConstructionError):
                        if transitive:
                            system.contains_transitive(any_id, other_id)
                        else:
                            system.contains_direct(any_id, other_id)
                else:
                    actual = system.contains_transitive(any_id, other_id) \
                        if transitive else system.contains_direct(
                            any_id, other_id)
                    self.assertEqual(actual, expected,
                                     f"step {step} query")
                if any_id in ref:
                    self.assertEqual(system.payload_values(any_id),
                                     tuple(ref[any_id][3]))
            elif roll < 94:
                serialized = system.serialize()
                restored = RecursiveContainmentIndexxer.restore(serialized)
                self.assertEqual(state_of(restored), ref)
                # Serialized equality includes the fingerprint, so
                # this also compares fingerprints without re-exporting.
                self.assertEqual(restored.serialize(), serialized)
                if rng.choice([False, True]):
                    system = restored
            else:
                # Invalid numerical operation: no coercion, no mutation.
                before_nodes = system._nodes
                bad = rng.choice([True, 1.5, "12", None])
                with self.assertRaises(ConstructionError):
                    system.expand_atomic(
                        root_id=f"bad{step}", root_value=12,
                        root_payloads=(bad,))
                self.assertIs(system._nodes, before_nodes)

            self.assertEqual(state_of(system), ref, f"step {step} state")
            if step % 250 == 0:
                self.assertTrue(system.verify_inventory()["ok"])
                manifest = json.loads(system.serialize())
                self.assertEqual(manifest_digest(manifest),
                                 system.fingerprint())

        self.assertEqual(executed, self.OPERATIONS)
        self.assertTrue(system.verify_inventory()["ok"])


if __name__ == "__main__":
    unittest.main()
