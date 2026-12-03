import unittest
from unittest.mock import patch
import settlement_release as release

class SettlementReleaseTests(unittest.TestCase):
    def test_exact_plan_and_order(self):
        self.assertEqual(list(release.TARGETS), ["unified-wallet", "infinity-brain-clock"])
        self.assertEqual(release.TARGETS["unified-wallet"], "9888741d-2c80-47e8-9a75-b800abf2f90e")
        self.assertEqual(release.TARGETS["infinity-brain-clock"], "39f66f61-3972-4f3b-9b38-f173ae995a36")

    def test_no_unapproved_writer_or_source(self):
        with patch.dict(release.os.environ, {}, clear=True), patch.object(release, "preflight") as preflight:
            with self.assertRaisesRegex(RuntimeError, "exclusive"):
                release.main("ACTIVATE")
            preflight.assert_not_called()

    def test_full_allocation_rejects_duplicate_or_drift(self):
        with self.assertRaises(RuntimeError):
            release.allocation([{"version_id":"a","percentage":50},{"version_id":"a","percentage":50}])
        with self.assertRaises(RuntimeError):
            release.allocation([{"version_id":"a","percentage":95}])
        with self.assertRaises(RuntimeError):
            release.check_baseline("unified-wallet",("changed",release.BASELINES["unified-wallet"][1]))

    def test_binding_changes_fail_closed(self):
        baseline={"DB":{"name":"DB","type":"d1","id":"original"}}
        release.check_bindings(baseline, {**baseline,"BUBBLE_BITS_ENABLED":{"name":"BUBBLE_BITS_ENABLED","type":"plain_text","text":"1"}}, {"BUBBLE_BITS_ENABLED":{"name":"BUBBLE_BITS_ENABLED","type":"plain_text","text":"1"}})
        with self.assertRaises(RuntimeError):
            release.check_bindings(baseline, {"DB":{"name":"DB","type":"d1","id":"different"}}, {})
        with self.assertRaises(RuntimeError):
            release.check_bindings(baseline, {**baseline,"UNAPPROVED":{"name":"UNAPPROVED","type":"plain_text","text":"1"}}, {})

    def test_read_only_preflight_never_writes(self):
        with patch.object(release,"preflight") as preflight, patch.object(release,"promote") as promote:
            release.main("PREFLIGHT")
            preflight.assert_called_once()
            promote.assert_not_called()

    def test_preflight_failure_never_promotes(self):
        with patch.dict(release.os.environ,{"GITHUB_ACTIONS":"true","GITHUB_REF":"refs/heads/main","SETTLEMENT_EXCLUSIVITY":"EXCLUSIVE"}), patch.object(release,"preflight",side_effect=RuntimeError("drift")), patch.object(release,"promote") as promote:
            with self.assertRaisesRegex(RuntimeError,"drift"):
                release.main("ACTIVATE")
            promote.assert_not_called()

    def test_rechecks_all_services_before_write(self):
        before=release.BASELINES.copy()
        drift={**before,"bubbles-tools":("changed",before["bubbles-tools"][1])}
        with patch.object(release,"read_deployments",return_value=drift), patch.object(release,"api") as api:
            with self.assertRaisesRegex(RuntimeError,"drift"):
                release.promote(before)
            api.assert_not_called()

    def test_readback_failure_prevents_brain_promotion(self):
        before=release.BASELINES.copy()
        with patch.object(release,"read_deployments",return_value=before), patch.object(release,"api",return_value={"id":"new"} ) as api, patch.object(release,"health") as health:
            with self.assertRaisesRegex(RuntimeError,"readback"):
                release.promote(before)
            self.assertEqual(api.call_count,1)
            health.assert_not_called()

    def test_repository_release_writers_share_one_production_group(self):
        for name in ("wallet-canary-release.yml","wallet-version-upload.yml","wallet-mask-activation.yml","brain-clock-stage-verified.yml","deploy-bubbles-semantic-tools.yml"):
            source=(release.ROOT/".github/workflows"/name).read_text()
            self.assertIn("unified-wallet-production",source,name)
            self.assertIn("cancel-in-progress: false",source,name)
        workflow=(release.ROOT/".github/workflows/wallet-canary-release.yml").read_text()
        self.assertIn("SETTLEMENT_ACTIVATE",workflow)
        self.assertIn("external_writers_paused",workflow)
        self.assertIn("github.event_name == 'workflow_dispatch'",workflow)

    def test_exact_stage_receipt_required(self):
        good={"stageVersionVerified":True,"productionUnchanged":True,"stageUploadAttempted":True,
              "githubSha":release.SOURCE["infinity-brain-clock"],"stagedVersionId":release.TARGETS["infinity-brain-clock"],
              "previousActiveVersionId":next(iter(release.BASELINES["infinity-brain-clock"][1])),
              "productionDeploymentId":release.BASELINES["infinity-brain-clock"][0],"canaryPromoted":False}
        release.check_stage_receipt(good)
        for field,value in [("stageVersionVerified",False),("productionUnchanged",False),("stageUploadAttempted",False),
                            ("githubSha","wrong"),("stagedVersionId","wrong"),("previousActiveVersionId","wrong"),
                            ("productionDeploymentId","wrong"),("canaryPromoted",True)]:
            with self.subTest(field=field),self.assertRaises(RuntimeError):
                release.check_stage_receipt({**good,field:value})
        with self.assertRaises(RuntimeError):
            release.check_stage_receipt({})

    def test_coordination_merge_does_not_trigger_gateway_deploy(self):
        workflow=(release.ROOT/".github/workflows/deploy-bubbles-semantic-tools.yml").read_text()
        before,after=workflow.split("  push:",1)
        push=after.split("  workflow_dispatch:",1)[0]
        self.assertIn(".github/workflows/deploy-bubbles-semantic-tools.yml",before)
        self.assertNotIn(".github/workflows/deploy-bubbles-semantic-tools.yml",push)
        self.assertIn("workers/bubbles-tools/**",push)

if __name__=="__main__":
    unittest.main()
