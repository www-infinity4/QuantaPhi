import email
import io
import json
from email import policy
import unittest
from unittest.mock import patch
import deploy_production as release


class ProductionDeploymentTests(unittest.TestCase):
    def test_separate_d1_reader_does_not_replace_worker_credential(self):
        env={"CF_TOKEN":"worker-fixture","CF_D1_READ_TOKEN":"reader-fixture"}
        path="/accounts/"+release.ACCOUNT+"/d1/database/a1a973b2-a37c-4e1c-b68e-a73803238206/query"
        def response(request,**kwargs):
            self.assertEqual(request.get_header("Authorization"),"Bearer "+("reader-fixture" if request.full_url.endswith("/query") else "worker-fixture"))
            return io.BytesIO(json.dumps({"success":True,"result":[]}).encode())
        with patch.dict(release.os.environ,env,clear=True),patch.object(release.urllib.request,"build_opener") as opener:
            opener.return_value.open.side_effect=response
            release.api(path,"POST",{"sql":"SELECT id FROM accounts WHERE id=?1","params":["original-owner"]})
            release.api(release.worker_path("unified-wallet")+"/deployments")
            self.assertEqual(opener.return_value.open.call_count,2)

    def test_d1_reader_can_verify_without_worker_token_but_never_mutates(self):
        path="/accounts/"+release.ACCOUNT+"/d1/database/a1a973b2-a37c-4e1c-b68e-a73803238206/query"
        with patch.dict(release.os.environ,{"CF_D1_READ_TOKEN":"reader-fixture"},clear=True),patch.object(release.urllib.request,"build_opener") as opener:
            opener.return_value.open.return_value=io.BytesIO(b'{"success":true,"result":[]}')
            release.api(path,"POST",{"sql":"SELECT 1"})
            self.assertEqual(opener.return_value.open.call_count,1)
            opener.reset_mock()
            for body in ({"sql":"UPDATE accounts SET id='other'"},{"sql":"SELECT 1; DELETE FROM accounts"},{"sql":"SELECT 1","unexpected":"value"}):
                with self.subTest(body=body),self.assertRaisesRegex(RuntimeError,"read-only"):
                    release.api(path,"POST",body)
            with self.assertRaises(RuntimeError):
                release.api(release.worker_path("unified-wallet")+"/deployments","POST",{})
            opener.assert_not_called()

    def test_denied_d1_reader_is_not_retried_with_worker_credential(self):
        path="/accounts/"+release.ACCOUNT+"/d1/database/a1a973b2-a37c-4e1c-b68e-a73803238206/query"
        error=release.urllib.error.HTTPError("https://api.cloudflare.com/client/v4"+path,403,"Forbidden",{},None)
        with patch.dict(release.os.environ,{"CF_TOKEN":"worker-fixture","CF_D1_READ_TOKEN":"reader-fixture"},clear=True),patch.object(release.urllib.request,"build_opener") as opener:
            opener.return_value.open.side_effect=error
            with self.assertRaisesRegex(RuntimeError,"HTTP 403"):
                release.api(path,"POST",{"sql":"SELECT 1"})
            self.assertEqual(opener.return_value.open.call_count,1)

    def test_only_actual_daily_read_limit_is_labeled_quota_without_raw_error_text(self):
        path="/accounts/"+release.ACCOUNT+"/d1/database/a1a973b2-a37c-4e1c-b68e-a73803238206/query"
        for message,quota in [("Your account has exceeded D1's free tier daily row read limit. Upgrade or wait.",True),
                              ("SQLITE_AUTH: reader-fixture",False),("SQL syntax error: reader-fixture",False)]:
            error=release.urllib.error.HTTPError("https://api.cloudflare.com/client/v4"+path,400,"Bad Request",{},io.BytesIO(json.dumps({"errors":[{"code":7500,"message":message}]}).encode()))
            with self.subTest(message=message),patch.dict(release.os.environ,{"CF_D1_READ_TOKEN":"reader-fixture"},clear=True),patch.object(release.urllib.request,"build_opener") as opener:
                opener.return_value.open.side_effect=error
                with self.assertRaises(RuntimeError) as caught:
                    release.api(path,"POST",{"sql":"SELECT 1"})
                self.assertEqual("daily row-read quota" in str(caught.exception),quota)
                self.assertNotIn("reader-fixture",str(caught.exception))

    def test_preserves_secrets_databases_and_durable_namespaces(self):
        settings = {"compatibility_date": "2026-10-10", "compatibility_flags": ["global_fetch_strictly_public"], "bindings": [
            {"name": "BOT_WORK_SECRET", "type": "secret_text"},
            {"name": "DB", "type": "d1", "id": "existing-db"},
            {"name": "CLOCK", "type": "durable_object_namespace", "namespace_id": "existing-namespace", "class_name": "BrainClock"},
            {"name": "OTHER_SETTING", "type": "plain_text", "text": "preserve"}]}
        metadata = release.metadata(settings, {"BUBBLE_BITS_ENABLED": "1"}, "worker.js", "new-fixture-secret")
        bindings = release.bindings_by_name(metadata)
        self.assertEqual(bindings["BOT_WORK_SECRET"], {"name": "BOT_WORK_SECRET", "type": "inherit"})
        self.assertEqual(bindings["DB"]["database_id"], "existing-db")
        self.assertEqual(bindings["CLOCK"]["namespace_id"], "existing-namespace")
        self.assertEqual(bindings["OTHER_SETTING"]["text"], "preserve")
        self.assertEqual(bindings["CUSTOMER_BIT_SECRET"]["text"], "new-fixture-secret")
        self.assertEqual(metadata["compatibility_flags"], settings["compatibility_flags"])

    def test_multipart_preserves_exact_source_bytes_and_module_paths(self):
        raw, content_type = release.multipart({"main_module": "nested/worker.js"}, {"nested/worker.js": b"export default {};\n"})
        parsed = email.message_from_bytes(("Content-Type: " + content_type + "\r\nMIME-Version: 1.0\r\n\r\n").encode() + raw, policy=policy.default)
        parts = {part.get_filename(): part.get_payload(decode=True) for part in parsed.iter_parts()}
        self.assertEqual(parts["nested/worker.js"], b"export default {};\n")
        self.assertIn(b"nested/worker.js", parts["metadata"])

    def test_collects_real_worker_imports_without_npm_or_bundling(self):
        for entry in release.ENTRIES.values():
            modules = release.modules(entry)
            self.assertIn(entry, modules)
            self.assertGreater(len(modules), 1)
        self.assertIn("workers/unified-wallet/participation-voucher.mjs", release.modules(release.ENTRIES["bubbles-tools"]))

    def test_unpublished_browser_source_blocks_before_any_cloudflare_write(self):
        with patch("sys.argv", ["deploy_production.py"]), patch.object(release, "require_approved_source"), patch.object(release, "require_browser_release", side_effect=RuntimeError("browser pending")), patch.object(release, "api") as api:
            with self.assertRaisesRegex(RuntimeError, "browser pending"):
                release.main()
            api.assert_not_called()

    def test_missing_token_does_not_make_a_network_request(self):
        with patch.dict(release.os.environ, {}, clear=True), patch.object(release.urllib.request, "build_opener") as opener:
            with self.assertRaisesRegex(RuntimeError, "CLOUDFLARE_API_TOKEN is missing"):
                release.api("/accounts/" + release.ACCOUNT + "/workers/scripts/unified-wallet/settings")
            opener.assert_not_called()

    def test_deliberate_enablement_preserves_every_other_binding_target(self):
        before={"bindings":[{"name":"BUBBLE_BITS_ENABLED","type":"plain_text","text":"0"},{"name":"DB","type":"d1","id":"original"}]}
        actual={"BUBBLE_BITS_ENABLED":{"name":"BUBBLE_BITS_ENABLED","type":"plain_text","text":"1"},"DB":{"name":"DB","type":"d1","database_id":"original"}}
        release.verify_preserved_bindings(before,actual,{"BUBBLE_BITS_ENABLED":"1"})
        actual["DB"]["database_id"]="another"
        with self.assertRaisesRegex(RuntimeError,"Database target changed"):
            release.verify_preserved_bindings(before,actual,{"BUBBLE_BITS_ENABLED":"1"})


    def test_public_asset_verification_uses_identified_public_request_and_exact_bytes(self):
        from unittest.mock import MagicMock
        source=b"const ready = true;\n"
        response=MagicMock(status=200)
        response.__enter__.return_value=response
        response.read.return_value=source
        with patch.object(release.urllib.request,"build_opener") as opener:
            opener.return_value.open.return_value=response
            release.verify_public_asset("wallet-runtime.js",source,b"ready")
            request=opener.return_value.open.call_args.args[0]
            self.assertTrue(request.full_url.startswith("https://quantaphi.org/wallet-runtime.js?"))
            self.assertEqual(request.get_header("User-agent"),"QuantaPhi-Bubbles-Release-Smoke/1.0")
            self.assertEqual(request.get_header("Accept-encoding"),"identity")
            response.read.return_value=source+b" "
            with self.assertRaisesRegex(RuntimeError,"Browser release pending: wallet-runtime.js"):
                release.verify_public_asset("wallet-runtime.js",source,b"ready")

    def test_denied_public_asset_still_blocks_release(self):
        error=release.urllib.error.HTTPError("https://quantaphi.org/bubbles-ai.js",403,"Forbidden",{},None)
        with patch.object(release.urllib.request,"build_opener") as opener:
            opener.return_value.open.side_effect=error
            with self.assertRaisesRegex(RuntimeError,"bubbles-ai.js.*HTTP 403"):
                release.verify_public_asset("bubbles-ai.js",b"const ready=true;",b"ready")
            self.assertEqual(opener.return_value.open.call_count,1)

    def test_public_asset_rejects_non_allowlisted_paths(self):
        with patch.object(release.urllib.request,"build_opener") as opener:
            with self.assertRaisesRegex(RuntimeError,"Unexpected public asset"):
                release.verify_public_asset("../private",b"fixture",b"fixture")
            opener.assert_not_called()

if __name__ == "__main__":
    unittest.main()
