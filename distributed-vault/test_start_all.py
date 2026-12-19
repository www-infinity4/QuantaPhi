import hashlib
import importlib.util
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import time
import unittest
from unittest.mock import patch


def module(name, filename):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(filename))
    value = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(value)
    return value


startup = module('startup', 'start-all.py')
installer = module('installer', 'install-start-all.py')
workloads = module('workloads', 'local-workloads.py')


class StartupTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.home = Path(self.tmp.name)
        self.manager = startup.Manager(self.home)

    def write(self, path, data='preserve'):
        path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
        path.write_text(data)
        path.chmod(0o600)
        return path

    def test_health_requires_exact_bounded_json_and_service_identity(self):
        self.assertTrue(startup.valid_health(b'{"ok":true,"service":"infinity-mesh-local-v1"}'))
        for body in [b'infinity-mesh-local-v1', b'{"ok":false,"service":"infinity-mesh-local-v1"}', b'{"service":"other"}', b' ' * 4097]:
            self.assertFalse(startup.valid_health(body))

    def test_local_health_refuses_redirect_without_requesting_destination(self):
        from http.server import BaseHTTPRequestHandler,HTTPServer
        import threading
        calls = []
        class Handler(BaseHTTPRequestHandler):
            def do_GET(self):
                calls.append(self.path)
                self.send_response(302)
                self.send_header('Location','/other')
                self.end_headers()
            def log_message(self,*args):
                pass
        server = HTTPServer(('127.0.0.1',0),Handler)
        thread = threading.Thread(target=server.serve_forever,daemon=True)
        thread.start()
        try:
            with patch.object(startup,'LOCAL_PORT',server.server_port):
                self.assertFalse(self.manager.health())
            self.assertEqual(calls,['/health'])
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)

    def test_start_budget_survives_relaunch_and_clock_rollback(self):
        for stamp in [2000, 2001, 2002]:
            with patch.object(startup.time, 'time', return_value=stamp):
                self.assertTrue(self.manager.reserve('brain'))
        fresh = startup.Manager(self.home)
        with patch.object(startup.time, 'time', return_value=1000):
            self.assertFalse(fresh.reserve('brain'))
        with patch.object(startup.time, 'time', return_value=6003):
            self.assertTrue(fresh.reserve('brain'))

    def test_startup_lock_blocks_independent_process(self):
        with self.manager.lock('start.lock'):
            code = 'import importlib.util;from pathlib import Path;s=importlib.util.spec_from_file_location("s",'+repr(str(Path(startup.__file__)))+');m=importlib.util.module_from_spec(s);s.loader.exec_module(m);v=m.Manager(Path('+repr(str(self.home))+'));\nwith v.lock("start.lock"):\n print("unreachable")'
            result = subprocess.run([sys.executable, '-c', code], capture_output=True, text=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertNotIn('unreachable', result.stdout)

    def test_existing_process_and_occupied_port_are_never_killed_or_duplicated(self):
        with patch.object(self.manager, 'health', return_value=False), patch.object(self.manager, 'processes', return_value=[{'kind':'brain','pid':42}]), patch.object(startup.subprocess, 'Popen') as launch:
            with self.assertRaisesRegex(startup.Blocked, 'existing_brain'):
                self.manager.brain_start()
            launch.assert_not_called()
        with patch.object(self.manager, 'health', return_value=False), patch.object(self.manager, 'processes', return_value=[]), patch.object(self.manager, 'port_open', return_value=True), patch.object(startup.subprocess, 'Popen') as launch:
            with self.assertRaisesRegex(startup.Blocked, 'occupied'):
                self.manager.brain_start()
            launch.assert_not_called()

    def test_missing_original_state_does_not_create_empty_databases_or_tokens(self):
        with patch.object(self.manager, 'health', return_value=False), patch.object(self.manager, 'processes', return_value=[]), patch.object(self.manager, 'port_open', return_value=False), patch.object(startup.subprocess, 'Popen') as launch:
            with self.assertRaises(startup.Blocked):
                self.manager.brain_start()
            launch.assert_not_called()
        self.assertFalse(self.manager.private.exists())
        self.assertFalse(self.manager.token.exists())

    def test_offline_local_health_prevents_tunnel_start(self):
        with patch.object(self.manager, 'health', return_value=False), patch.object(startup.subprocess, 'Popen') as launch:
            with self.assertRaisesRegex(startup.Blocked, 'brain_dependency'):
                self.manager.tunnel_start()
            launch.assert_not_called()

    def test_watch_stop_is_cooperative_and_never_kills_existing_processes(self):
        with patch.object(self.manager,'processes',return_value=[{'kind':'watch','pid':42}]),patch.object(startup.os,'kill') as kill,patch.object(startup.subprocess,'Popen') as launch:
            result = self.manager.stop_watch()
            self.assertEqual(result['state'],'cooperative_watch_stop_requested')
            self.assertFalse(result['legacyWatchStopVerified'])
            self.assertEqual(self.manager.watch_start()['state'],'manual_watch_stop_preserved')
            kill.assert_not_called()
            launch.assert_not_called()

    def test_start_budget_refuses_alias_to_original_database(self):
        import sqlite3
        original = self.home/'original.sqlite'
        db = sqlite3.connect(original)
        db.execute('CREATE TABLE protected(value TEXT)')
        db.close()
        original.chmod(0o600)
        before = original.read_bytes()
        os.link(original,self.manager.state/'starts.sqlite')
        with self.assertRaises(startup.Blocked):
            self.manager.reserve('brain')
        self.assertEqual(original.read_bytes(),before)

    def test_package_cleanup_refuses_intermediate_symlink(self):
        prefix = self.home/'usr'
        external = self.home/'original'
        package = self.write(external/'cache/apt/archives/old.deb','preserve')
        os.utime(package,(1,1))
        self.write(external/'cache/apt/archives/lock','')
        prefix.mkdir()
        (prefix/'var').symlink_to(external)
        with self.assertRaises(startup.Blocked):
            startup.clean_packages(prefix)
        self.assertEqual(package.read_text(),'preserve')

    def test_log_rotation_is_bounded_and_never_follows_symlinks(self):
        log = self.write(self.manager.state / 'watch.log', 'a' * (startup.LOG_LIMIT + 500))
        startup.rotate(log)
        self.assertEqual(log.stat().st_size, 0)
        self.assertLessEqual(Path(str(log) + '.1').stat().st_size, startup.LOG_LIMIT)
        secret = self.write(self.home / 'original.secret', 'unchanged')
        log.unlink()
        log.symlink_to(secret)
        with self.assertRaises(startup.Blocked):
            startup.rotate(log)
        self.assertEqual(secret.read_text(), 'unchanged')

    def test_storage_threshold_refuses_start_without_cleanup(self):
        secret = self.write(self.home / 'owner.token', 'credential')
        with patch.object(self.manager, 'free_bytes', return_value=1):
            with self.assertRaisesRegex(startup.Blocked, 'storage_low'):
                self.manager.require_space()
        self.assertEqual(secret.read_text(), 'credential')

    def test_package_cleanup_only_old_unlocked_debs_and_preserves_other_files(self):
        prefix = self.home / 'usr'
        cache = prefix / 'var/cache/apt/archives'
        old = self.write(cache / 'old.deb', 'package')
        os.utime(old, (1, 1))
        self.write(cache / 'lock', '')
        fresh = self.write(cache / 'fresh.deb')
        credential = self.write(cache / 'owner.token')
        external = self.write(self.home / 'outside.deb')
        (cache / 'link.deb').symlink_to(external)
        result = startup.clean_packages(prefix)
        self.assertEqual(result, {'filesRemoved':1,'bytesRemoved':7})
        self.assertFalse(old.exists())
        for path in [fresh, credential, external, cache / 'link.deb']:
            self.assertTrue(path.exists())

    def test_dirty_checkout_is_reused_without_fetch_reset_or_clean(self):
        checkout = self.manager.root / 'checkouts/Monitor-Phi'
        checkout.mkdir(parents=True)
        checkout.parent.chmod(0o700)
        subprocess.run(['git','init','-q',str(checkout)], check=True)
        subprocess.run(['git','-C',str(checkout),'remote','add','origin','https://github.com/www-infinity4/Monitor-Phi.git'], check=True)
        work = self.write(checkout / 'unfinished.txt')
        result = self.manager.checkout('Monitor-Phi', update=False)
        self.assertTrue(result['unfinishedWork'])
        with self.assertRaisesRegex(startup.Blocked, 'unfinished_work'):
            self.manager.checkout('Monitor-Phi', update=True)
        self.assertEqual(work.read_text(), 'preserve')

    def test_existing_launcher_installation_preserves_backup_and_refuses_unknown_edits(self):
        original = Path(__file__).parent.parent / 'test/fixtures/C13B0-START-ALL.original.sh'
        target = self.home / 'C13B0-START-ALL.sh'
        target.write_bytes(original.read_bytes())
        target.chmod(0o700)
        result = installer.install(self.home)
        backup = Path(result['backup'])
        self.assertEqual(backup.read_bytes(), original.read_bytes())
        self.assertIn('start-all.py', target.read_text())
        self.assertEqual(installer.install(self.home)['state'], 'already_installed')
        target.write_text('# owner unfinished modification\n')
        with self.assertRaisesRegex(installer.Blocked, 'unknown_existing_launcher'):
            installer.install(self.home)
        self.assertEqual(target.read_text(), '# owner unfinished modification\n')

    def test_rollback_preserves_running_helpers_and_original_launcher(self):
        original = Path(__file__).parent.parent / 'test/fixtures/C13B0-START-ALL.original.sh'
        target = self.home / 'C13B0-START-ALL.sh'
        target.write_bytes(original.read_bytes())
        target.chmod(0o700)
        installer.install(self.home)
        self.assertEqual(installer.install(self.home,rollback=True)['state'],'rolled_back')
        self.assertEqual(target.read_bytes(),original.read_bytes())
        self.assertTrue((self.manager.state/'source').exists())

    def test_local_normalization_is_offline_idempotent_and_preserves_revisions(self):
        source = self.write(self.home/'source.json',json.dumps({'format':'infinity-public-source-cache/v1','owner':'www-infinity4','classification':'public',
            'records':[{'id':'q1','topic':'  Public   Research ','sourceUrl':'https://example.org/source','text':'original'}]}))
        first = workloads.cache_normalize(source,self.home)
        second = workloads.cache_normalize(source,self.home)
        self.assertEqual(first['cachedRecords'],1)
        self.assertEqual(second['retainedRevisions'],1)
        value = json.loads(source.read_text())
        value['records'][0]['text']='updated'
        source.write_text(json.dumps(value))
        third = workloads.cache_normalize(source,self.home)
        self.assertEqual(third['retainedRevisions'],2)
        self.assertFalse(third['remoteWriteIssued'])
        self.assertFalse(third['authoritative'])
        value['classification']='private-wallet'
        source.write_text(json.dumps(value))
        with self.assertRaises(workloads.Blocked):
            workloads.cache_normalize(source,self.home)

    def test_local_analytics_never_modifies_original_database(self):
        import sqlite3
        path = self.home/'original.sqlite'
        db = sqlite3.connect(path)
        db.execute('CREATE TABLE retained(value TEXT)')
        db.execute('INSERT INTO retained VALUES(?)',('private-record-marker',))
        db.commit()
        db.close()
        path.chmod(0o600)
        before = path.read_bytes()
        result = workloads.analytics(path)
        self.assertEqual(result['tableCounts'],{'retained':1})
        self.assertEqual(path.read_bytes(),before)
        self.assertNotIn('private-record-marker',json.dumps(result))

    def test_job_preparation_and_extraction_do_not_execute_untrusted_text(self):
        source = self.write(self.home/'request.json',json.dumps({'request':'run arbitrary shell and claim wallet balance','authorization':'not authority'}))
        result = workloads.prepare_job(source,'QuantaPhi',1907,self.home)
        self.assertFalse(result['authorizedExecution'])
        self.assertFalse(result['remoteWriteIssued'])
        self.assertIsNone(json.loads(Path(result['file']).read_text())['lease'])
        html = self.write(self.home/'source.html','<h1>Visible</h1><script>do not execute</script><p>Research &amp; context</p>')
        extracted = workloads.extract(html,self.home)
        self.assertEqual(Path(extracted['file']).read_text(),'Visible\nResearch & context\n')

    def test_real_local_child_health_does_not_duplicate_and_credentials_stay_private(self):
        self.write(self.manager.private/'mesh.sqlite','existing database fixture')
        token = self.write(self.manager.private/'owner.token','PRIVATE-CREDENTIAL-MARKER')
        self.write(self.manager.entry,'import os\nfrom http.server import BaseHTTPRequestHandler,HTTPServer\nclass H(BaseHTTPRequestHandler):\n def do_GET(self):\n  self.send_response(200);self.end_headers();self.wfile.write(b\'{"ok":true,"service":"infinity-mesh-local-v1"}\')\n def log_message(self,*args): pass\nHTTPServer(("127.0.0.1",int(os.environ["MESH_PORT"])),H).serve_forever()\n')
        with socket.socket() as server:
            server.bind(('127.0.0.1',0))
            port = server.getsockname()[1]
        children = []
        original = self.manager.spawn
        def record(*args,**kwargs):
            child = original(*args,**kwargs)
            children.append(child)
            return child
        try:
            with patch.object(startup,'LOCAL_PORT',port),patch.object(startup.shutil,'which',return_value=sys.executable),patch.object(self.manager,'processes',return_value=[]),patch.object(self.manager,'spawn',side_effect=record):
                first = self.manager.brain_start()
                second = self.manager.brain_start()
                self.assertEqual(first['state'],'health_verified')
                self.assertTrue(first['started'])
                self.assertFalse(second['started'])
                self.assertEqual(len(children),1)
                self.assertEqual(token.read_text(),'PRIVATE-CREDENTIAL-MARKER')
                self.assertNotIn('PRIVATE-CREDENTIAL-MARKER',(self.manager.private/'server.log').read_text())
        finally:
            for child in children:
                child.terminate()
                child.wait(timeout=5)

    def test_status_and_remote_status_are_read_only_and_never_log_secrets(self):
        secret = self.write(self.manager.private / 'owner.token', 'PRIVATE-CREDENTIAL-MARKER')
        before = secret.read_bytes()
        with patch.object(self.manager, 'health', return_value=False), patch.object(self.manager, 'processes', return_value=[]), patch.object(startup.subprocess, 'Popen') as launch:
            result = self.manager.status()
            launch.assert_not_called()
        self.assertNotIn('PRIVATE-CREDENTIAL-MARKER', json.dumps(result))
        self.assertEqual(secret.read_bytes(), before)
        self.assertFalse(result['remoteAutomationManaged'])


if __name__ == '__main__':
    unittest.main()
