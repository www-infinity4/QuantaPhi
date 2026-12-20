import io
import json
import unittest
from unittest.mock import patch
import termux_token_repair as repair

SHA="1"*40
REQUEST="receipt-fixture"
TOKEN="private-token-fixture-0123456789"

def run_fixture(action="SETTLEMENT_PREFLIGHT"):
    return {"id":42,"head_sha":SHA,"head_branch":"main","event":"workflow_dispatch",
            "path":repair.WORKFLOW_PATH,"repository":{"full_name":repair.REPO},
            "display_title":action+" "+REQUEST,"status":"completed","conclusion":"success"}

class TermuxTokenRepairTests(unittest.TestCase):
    def test_secret_uses_only_stdin_and_never_child_environment(self):
        with patch.dict(repair.os.environ,{"CF_D1_READ_TOKEN":TOKEN,"CF_TOKEN":"other-private","GH_DEBUG":"api","GH_HOST":"untrusted.example"}),\
             patch.object(repair.subprocess,"run") as command:
            command.return_value.returncode=0
            command.return_value.stdout=""
            repair.gh(["secret","set",repair.SECRET,"--repo",repair.REPO],secret_input=TOKEN)
        self.assertNotIn(TOKEN,str(command.call_args.args))
        self.assertEqual(command.call_args.kwargs["input"],TOKEN)
        self.assertEqual(command.call_args.kwargs["env"]["GH_HOST"],"github.com")
        for name in ("CF_D1_READ_TOKEN","CF_TOKEN","CLOUDFLARE_API_TOKEN","GH_DEBUG"):
            self.assertNotIn(name,command.call_args.kwargs["env"])

    def test_gh_failure_does_not_print_provider_stderr_or_secret(self):
        with patch.object(repair.subprocess,"run") as command:
            command.return_value.returncode=1
            command.return_value.stderr=TOKEN
            with self.assertRaises(repair.Stop) as error:
                repair.gh(["secret","set",repair.SECRET],secret_input=TOKEN)
        self.assertNotIn(TOKEN,str(error.exception))

    def test_successful_probe_is_exact_primary_read_only_request(self):
        with patch.object(repair.urllib.request,"build_opener") as opener:
            opener.return_value.open.return_value=io.BytesIO(b'{"success":true,"result":[{"results":[{"readable":0}]}]}')
            self.assertEqual(repair.probe_database(TOKEN,"identity"),"read_verified")
            request=opener.return_value.open.call_args.args[0]
            self.assertEqual(request.get_method(),"POST")
            self.assertIn("/accounts/"+repair.ACCOUNT+"/d1/database/",request.full_url)
            self.assertEqual(json.loads(request.data)["sql"],"SELECT EXISTS(SELECT 1 FROM accounts LIMIT 1) AS readable")
            self.assertEqual(request.get_header("Authorization"),"Bearer "+TOKEN)

    def test_generic_7500_and_denial_are_not_permission_or_quota_success(self):
        for status,message in [(400,"SQLITE_AUTH: "+TOKEN),(403,"Unauthorized"),(400,"SQL syntax error")]:
            body=json.dumps({"success":False,"errors":[{"code":7500,"message":message}]}).encode()
            error=repair.urllib.error.HTTPError("https://api.cloudflare.com",status,"error",{},io.BytesIO(body))
            with self.subTest(status=status,message=message),patch.object(repair.urllib.request,"build_opener") as opener:
                opener.return_value.open.side_effect=error
                with self.assertRaises(repair.Stop) as caught:repair.probe_database(TOKEN,"wallet")
                self.assertNotIn(TOKEN,str(caught.exception))

    def test_actual_quota_is_explicitly_unverified_access(self):
        body=json.dumps({"success":False,"errors":[{"code":7500,"message":"Your account has exceeded D1's free tier daily row read limit. Wait until tomorrow."}]}).encode()
        error=repair.urllib.error.HTTPError("https://api.cloudflare.com",400,"error",{},io.BytesIO(body))
        with patch.object(repair.urllib.request,"build_opener") as opener:
            opener.return_value.open.side_effect=error
            self.assertEqual(repair.probe_database(TOKEN,"wallet"),"daily_limit_access_unverified")

    def test_different_workflow_source_or_request_is_never_accepted(self):
        repair.validate_run(run_fixture(),SHA,"SETTLEMENT_PREFLIGHT",REQUEST)
        for field,value in [("head_sha","2"*40),("head_branch","feature"),("event","push"),("path","other.yml"),("display_title","another request"),("repository",{"full_name":"another/repo"})]:
            with self.subTest(field=field),self.assertRaises(repair.Stop):
                repair.validate_run({**run_fixture(),field:value},SHA,"SETTLEMENT_PREFLIGHT",REQUEST)

    def test_preflight_dispatch_pins_server_source_and_never_claims_exclusive(self):
        with patch.object(repair,"verify_source"),patch.object(repair,"gh") as gh,\
             patch.object(repair,"github",return_value={"workflow_runs":[run_fixture()]}):
            self.assertEqual(repair.dispatch("SETTLEMENT_PREFLIGHT",SHA,REQUEST),42)
            arguments=gh.call_args.args[0]
            self.assertIn("expected_source_sha="+SHA,arguments)
            self.assertNotIn("external_writers_paused=EXCLUSIVE",arguments)

    def test_activate_requires_real_operator_declaration(self):
        with patch.object(repair,"verify_source"),patch.object(repair,"gh") as gh:
            with self.assertRaisesRegex(repair.Stop,"EXCLUSIVE"):
                repair.dispatch("SETTLEMENT_ACTIVATE",SHA,REQUEST)
            gh.assert_not_called()
        with patch.object(repair,"verify_source"),patch.object(repair,"gh") as gh,\
             patch.object(repair,"github",return_value={"workflow_runs":[run_fixture("SETTLEMENT_ACTIVATE")]}):
            repair.dispatch("SETTLEMENT_ACTIVATE",SHA,REQUEST,exclusive=True)
            self.assertIn("external_writers_paused=EXCLUSIVE",gh.call_args.args[0])

    def test_green_without_real_preflight_or_both_deployment_receipts_is_incomplete(self):
        with patch.object(repair,"github",return_value=run_fixture()),patch.object(repair,"gh",return_value=""):
            with self.assertRaisesRegex(repair.Stop,"preflight receipt"):
                repair.wait_for_run(42,SHA,"SETTLEMENT_PREFLIGHT",REQUEST)
        with patch.object(repair,"github",return_value=run_fixture("SETTLEMENT_ACTIVATE")),patch.object(repair,"gh",return_value="PREFLIGHT PASSED: verified"):
            with self.assertRaisesRegex(repair.Stop,"both deployment"):
                repair.wait_for_run(42,SHA,"SETTLEMENT_ACTIVATE",REQUEST)

    def test_receipts_accept_preflight_and_actual_two_service_deployment(self):
        with patch.object(repair,"github",return_value=run_fixture()),patch.object(repair,"gh",return_value="PREFLIGHT PASSED: verified"):
            self.assertEqual(repair.wait_for_run(42,SHA,"SETTLEMENT_PREFLIGHT",REQUEST),{})
        logs="PREFLIGHT PASSED: verified\nVERIFIED DEPLOYMENT unified-wallet aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa\nVERIFIED DEPLOYMENT infinity-brain-clock bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"
        with patch.object(repair,"github",return_value=run_fixture("SETTLEMENT_ACTIVATE")),patch.object(repair,"gh",return_value=logs):
            self.assertEqual(set(repair.wait_for_run(42,SHA,"SETTLEMENT_ACTIVATE",REQUEST)),{"unified-wallet","infinity-brain-clock"})

    def test_dispatch_uncertainty_is_never_automatically_retried(self):
        with patch.object(repair,"verify_source"),patch.object(repair,"gh",side_effect=repair.subprocess.TimeoutExpired("gh",90)) as gh:
            with self.assertRaises(repair.subprocess.TimeoutExpired):
                repair.dispatch("SETTLEMENT_PREFLIGHT",SHA,REQUEST)
            self.assertEqual(gh.call_count,1)

    def test_previous_green_preflight_needs_actual_preflight_log_evidence(self):
        prior=run_fixture()
        with patch.object(repair,"github",side_effect=[{"workflow_runs":[prior]},prior]),patch.object(repair,"gh",return_value=""):
            with self.assertRaisesRegex(repair.Stop,"preflight receipt"):
                repair.verify_previous_preflight(SHA)
        with patch.object(repair,"github",side_effect=[{"workflow_runs":[prior]},prior]),patch.object(repair,"gh",return_value="PREFLIGHT PASSED: verified"):
            self.assertEqual(repair.verify_previous_preflight(SHA),42)

    def test_server_source_guard_is_present_for_termux_dispatches(self):
        source=(__import__("pathlib").Path(__file__).resolve().parents[2]/".github/workflows/wallet-canary-release.yml").read_text()
        self.assertIn("inputs.expected_source_sha == github.sha",source)
        self.assertIn("inputs.request_id",source)

if __name__=="__main__":
    unittest.main()
