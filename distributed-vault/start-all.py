#!/usr/bin/env python3
"""Extend the existing C13B0 startup; fixed local services, no remote executor.

The original runtime, databases, credentials, tunnel and lock paths are retained.
No discovery result becomes an executable service definition.
"""
from contextlib import contextmanager
import fcntl
import importlib.util
import json
import os
from pathlib import Path
import shutil
import signal
import socket
import sqlite3
import stat
import subprocess
import sys
import time
import urllib.request

RUNTIME_SHA = '20f1f3b3b1b5b72dafec4315ca72b018ff159e8b'
SERVICE = 'infinity-mesh-local-v1'
LOCAL_PORT = 18789
LOG_LIMIT = 1024 * 1024
MIN_FREE = 256 * 1024 * 1024
MAX_STARTS = 3
WINDOW = 3600
REPOS = frozenset(('QuantaPhi', 'Moltnook', 'Monitor-Phi'))


class Blocked(RuntimeError):
    pass


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, request, fp, code, message, headers, new_url):
        return None


def private_file(path):
    try:
        info = path.lstat()
    except OSError:
        raise Blocked('existing_private_regular_file_required') from None
    if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
        raise Blocked('private_regular_file_required')


def private_dir(path):
    if not path.exists():
        path.mkdir(mode=0o700, parents=True)
    info = path.lstat()
    if not stat.S_ISDIR(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
        raise Blocked('private_directory_required')


def open_private(path, flags=os.O_RDWR | os.O_CREAT):
    try:
        fd = os.open(path, flags | os.O_NOFOLLOW, 0o600)
    except OSError:
        raise Blocked('private_file_open_refused') from None
    try:
        private_file(path)
        if os.fstat(fd).st_nlink != 1 or os.fstat(fd).st_ino != path.lstat().st_ino:
            raise Blocked('private_file_changed')
        return fd
    except Exception:
        os.close(fd)
        raise


def valid_health(raw):
    if len(raw) > 4096:
        return False
    try:
        data = json.loads(raw)
        return data.get('ok') is True and data.get('service') == SERVICE
    except (ValueError, AttributeError):
        return False


def emit(event, **fields):
    print(json.dumps({'event':event, **fields}, sort_keys=True), flush=True)


def rotate(path):
    if not path.exists() and not path.is_symlink():
        return
    fd = open_private(path, os.O_RDWR)
    try:
        size = os.fstat(fd).st_size
        if size <= LOG_LIMIT:
            return
        for number in (2, 1):
            old, new = Path(str(path)+'.'+str(number)), Path(str(path)+'.'+str(number+1))
            if old.exists() or old.is_symlink():
                private_file(old)
                if new.exists() or new.is_symlink():
                    private_file(new)
                old.replace(new)
        os.lseek(fd, max(0, size-LOG_LIMIT), os.SEEK_SET)
        tail = os.read(fd, LOG_LIMIT)
        archive = Path(str(path)+'.1')
        out = open_private(archive, os.O_WRONLY | os.O_CREAT | os.O_EXCL)
        try:
            os.write(out, tail)
            os.fsync(out)
        finally:
            os.close(out)
        # Keep the inode used by a running service. Rotation intentionally
        # retains a bounded tail; these process logs are not authoritative data.
        os.ftruncate(fd, 0)
    finally:
        os.close(fd)


def clean_packages(prefix):
    if not prefix.is_absolute():
        raise Blocked('existing_termux_prefix_required')
    cache = prefix / 'var/cache/apt/archives'
    for component in (prefix,prefix/'var',prefix/'var/cache',prefix/'var/cache/apt',cache):
        info = component.lstat()
        if not stat.S_ISDIR(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o022:
            raise Blocked('existing_owner_package_cache_required')
    lock = cache / 'lock'
    fd = os.open(lock, os.O_RDWR | os.O_NOFOLLOW)
    removed = size = 0
    try:
        info = os.fstat(fd)
        if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_nlink != 1:
            raise Blocked('existing_package_lock_required')
        try:
            fcntl.lockf(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise Blocked('package_manager_active') from None
        for path in cache.iterdir():
            info = path.lstat()
            if path.suffix != '.deb' or not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mtime > time.time()-7*86400:
                continue
            size += info.st_size
            path.unlink()
            removed += 1
    finally:
        os.close(fd)
    return {'filesRemoved':removed, 'bytesRemoved':size}


class Manager:
    def __init__(self, home=None):
        self.home = Path(home or Path.home())
        self.root = self.home / '.infinity'
        self.state = self.root / 'start-all'
        self.private = self.root / 'mesh-private'
        self.runtime = self.root / 'runtime' / RUNTIME_SHA
        self.entry = self.runtime / 'distributed-vault/mesh-runner.mjs'
        self.token = self.root / 'termux-brain/tunnel.token'
        self.launcher = self.home / 'C13B0-START-ALL.sh'
        self.watch_stop = self.state / 'watch.stop'
        private_dir(self.root)
        private_dir(self.state)

    @contextmanager
    def lock(self, name):
        fd = open_private(self.state / name)
        try:
            try:
                fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                raise Blocked('startup_lock_held') from None
            yield
        finally:
            os.close(fd)

    def lock_held(self, name):
        try:
            with self.lock(name):
                return False
        except Blocked as error:
            if str(error) == 'startup_lock_held':
                return True
            raise

    def free_bytes(self):
        return shutil.disk_usage(self.home).free

    def require_space(self):
        if self.free_bytes() < MIN_FREE:
            raise Blocked('storage_low_existing_files_preserved')

    def health(self):
        try:
            # Proxy environment variables cannot route this probe elsewhere.
            opener = urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
            with opener.open('http://127.0.0.1:'+str(LOCAL_PORT)+'/health', timeout=2) as response:
                return response.status == 200 and valid_health(response.read(4097))
        except Exception:
            return False

    def port_open(self):
        try:
            with socket.create_connection(('127.0.0.1',LOCAL_PORT), timeout=1):
                return True
        except OSError:
            return False

    def processes(self):
        proc = Path('/proc')
        if not (proc / str(os.getpid()) / 'cmdline').is_file():
            raise Blocked('process_inventory_unavailable')
        found = []
        for path in proc.iterdir():
            if not path.name.isdigit():
                continue
            try:
                if path.stat().st_uid != os.getuid():
                    continue
                argv = (path / 'cmdline').read_bytes().split(b'\0')
                args = [arg.decode('utf8','replace') for arg in argv if arg]
                if not args:
                    continue
                names = [Path(arg).name for arg in args]
                kind = None
                if 'mesh-runner.mjs' in names or 'sqlite-brain-runtime.mjs' in names:
                    kind = 'brain'
                elif Path(args[0]).name == 'cloudflared':
                    kind = 'tunnel'
                elif '--watch' in args and (str(self.launcher) in args or str(Path(__file__).resolve()) in args):
                    kind = 'watch'
                if kind:
                    found.append({'kind':kind,'pid':int(path.name)})
            except FileNotFoundError:
                continue
            except PermissionError:
                raise Blocked('process_inventory_incomplete') from None
        return found

    def reserve(self, service):
        path = self.state / 'starts.sqlite'
        fd = open_private(path)
        os.close(fd)
        db = sqlite3.connect(path, timeout=3, isolation_level=None)
        try:
            objects = {row[0] for row in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
            if objects and objects != {'starts'}:
                raise Blocked('separate_start_budget_required')
            db.execute('PRAGMA synchronous=FULL')
            db.execute('CREATE TABLE IF NOT EXISTS starts(id INTEGER PRIMARY KEY,service TEXT NOT NULL,at REAL NOT NULL)')
            db.execute('BEGIN IMMEDIATE')
            count = db.execute('SELECT COUNT(*) FROM starts WHERE service=? AND at>=?',(service,time.time()-WINDOW)).fetchone()[0]
            if count >= MAX_STARTS:
                db.execute('ROLLBACK')
                return False
            db.execute('INSERT INTO starts(service,at) VALUES(?,?)',(service,time.time()))
            db.execute('COMMIT')
            return True
        finally:
            db.close()

    def spawn(self, args, log, env=None, cwd=None):
        rotate(log)
        fd = open_private(log, os.O_WRONLY | os.O_APPEND | os.O_CREAT)
        try:
            return subprocess.Popen(args, cwd=cwd, env=env, stdin=subprocess.DEVNULL,
                                    stdout=fd, stderr=fd, start_new_session=True,
                                    close_fds=True)
        finally:
            os.close(fd)

    def brain_start(self):
        if self.health():
            return {'state':'health_verified','started':False}
        processes = self.processes()
        if any(p['kind']=='brain' for p in processes):
            raise Blocked('existing_brain_unhealthy_preserved')
        if self.port_open():
            raise Blocked('occupied_port_preserved')
        self.require_space()
        private_file(self.private / 'mesh.sqlite')
        private_file(self.private / 'owner.token')
        if not self.entry.is_file() or self.entry.is_symlink():
            raise Blocked('original_pinned_runtime_missing')
        node = shutil.which('node')
        if not node:
            raise Blocked('existing_node_required')
        if not self.reserve('brain'):
            raise Blocked('brain_start_budget_exhausted')
        env = dict(os.environ, MESH_HOST='127.0.0.1', MESH_PORT=str(LOCAL_PORT), MESH_DB=str(self.private / 'mesh.sqlite'))
        env['MESH_OWNER_TOKEN'] = (self.private / 'owner.token').read_text().strip()
        if not env['MESH_OWNER_TOKEN'] or len(env['MESH_OWNER_TOKEN']) > 4096:
            raise Blocked('original_mesh_token_invalid')
        child = self.spawn([node, str(self.entry)], self.private / 'server.log', env=env, cwd=self.runtime)
        for _ in range(10):
            if self.health():
                return {'state':'health_verified','started':True,'pid':child.pid}
            if child.poll() is not None:
                raise Blocked('local_child_exited')
            time.sleep(1)
        # Only this invocation's child may be stopped. Never kill a process
        # merely because a PID file, port or name resembles the service.
        child.terminate()
        try:
            child.wait(timeout=5)
        except subprocess.TimeoutExpired:
            child.kill()
            child.wait(timeout=3)
        raise Blocked('local_start_health_timeout')

    def tunnel_start(self):
        if not self.health():
            raise Blocked('brain_dependency_unavailable')
        if any(p['kind']=='tunnel' for p in self.processes()):
            return {'state':'existing_process_preserved','routeVerified':False}
        binary = shutil.which('cloudflared')
        if not binary or not self.token.exists():
            return {'state':'existing_tunnel_config_unavailable','routeVerified':False}
        private_file(self.token)
        self.require_space()
        if not self.reserve('tunnel'):
            raise Blocked('tunnel_start_budget_exhausted')
        child = self.spawn([binary,'tunnel','run','--token-file',str(self.token)], self.state / 'tunnel.log')
        return {'state':'launch_requested','pid':child.pid,'routeVerified':False}

    def watch_start(self):
        if self.watch_stop.exists():
            private_file(self.watch_stop)
            return {'state':'manual_watch_stop_preserved','implementationVerified':False}
        if self.lock_held('watch.lock'):
            return {'state':'existing_watch_lock_preserved','implementationVerified':False}
        if not self.reserve('watch'):
            raise Blocked('watch_start_budget_exhausted')
        child = self.spawn([sys.executable,str(Path(__file__).resolve()),'--watch'],self.state / 'watch.log')
        return {'state':'launch_requested','pid':child.pid,'implementationVerified':False}

    def watch(self):
        stopping = False

        def stop(signum, frame):
            nonlocal stopping
            stopping = True

        signal.signal(signal.SIGTERM, stop)
        signal.signal(signal.SIGINT, stop)
        with self.lock('watch.lock'):
            emit('watch_started', version='c13b0-service-management/v1')
            failures = 0
            while not stopping and not self.watch_stop.exists():
                # No Cloudflare/D1/remote probes. The same kernel lock and
                # persistent start budget gate manual and watched launches.
                for _ in range(60 if failures == 0 else 240):
                    if stopping or self.watch_stop.exists():
                        return
                    time.sleep(1)
                try:
                    with self.lock('start.lock'):
                        self.maintain()
                        if not self.health():
                            self.brain_start()
                    failures = 0
                except Blocked as error:
                    if str(error) == 'startup_lock_held':
                        continue
                    failures += 1
                    emit('watch_attempt_blocked', reason=str(error), failures=failures)
                    if failures >= 3:
                        emit('watch_stopped', reason='bounded_failure_limit')
                        return

    def stop_watch(self):
        # Cooperative only. An old shell watcher does not read this marker;
        # keep it intact and report that adoption is still unverified.
        matches = [p for p in self.processes() if p['kind']=='watch']
        fd = open_private(self.watch_stop,os.O_WRONLY|os.O_CREAT)
        os.close(fd)
        return {'state':'cooperative_watch_stop_requested','observedWatchProcesses':len(matches),
                'legacyWatchStopVerified':False,'brainPreserved':True,'tunnelPreserved':True}

    def status(self):
        try:
            processes = self.processes()
            inventory = 'observed'
        except Blocked:
            processes, inventory = [], 'unavailable'
        return {'service':SERVICE, 'healthVerified':self.health(), 'processInventory':inventory,
                'processes':processes, 'watchLockHeld':self.lock_held('watch.lock'),
                'phoneDeploymentVerified':False, 'publicRouteVerified':False,
                'freeBytes':self.free_bytes(),'minimumFreeBytes':MIN_FREE,
                'remoteAutomationManaged':False,
                'providers':{'watson':'existing_configuration_preserved_unprobed',
                             'stories15M':'owner_reported_existing_model_unprobed',
                             'gemini':{'enabled':False,'reason':'paid_provider_disabled'}}}

    def maintain(self):
        for path in (self.state / 'watch.log',self.state / 'tunnel.log',self.private / 'server.log'):
            rotate(path)
        return {'freeBytes':self.free_bytes(),'lowStorage':self.free_bytes()<MIN_FREE,'packageCacheCleaned':False}

    def scan(self):
        # Candidate files are recorded, never evaluated or launched.
        found = []
        for root, directories, files in os.walk(self.home, followlinks=False):
            base = Path(root)
            directories[:] = [d for d in directories if d not in ('.git','node_modules','.cache','storage') and not (base/d).is_symlink()]
            if len(base.relative_to(self.home).parts) >= 6:
                directories[:] = []
            for name in files:
                if name in ('control.sh','mesh-runner.mjs','server.py','server.js') or name.endswith('.sh') and ('start' in name.lower() or 'watchdog' in name.lower()):
                    found.append(str(base/name))
        target = self.state / 'startup-files.txt'
        fd = open_private(target, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)
        with os.fdopen(fd,'w') as output:
            output.write('\n'.join(sorted(found))+'\n')
        return {'candidates':len(found),'executed':0,'inventory':str(target)}

    def checkout(self, repo, update=False):
        if repo not in REPOS:
            raise Blocked('owner_repository_not_allowlisted')
        directory = self.root / 'checkouts'
        private_dir(directory)
        path = directory / repo
        url = 'https://github.com/www-infinity4/'+repo+'.git'

        def git(*args):
            result = subprocess.run(['git','-C',str(path),*args],capture_output=True,text=True,timeout=120)
            if result.returncode:
                raise Blocked('checkout_git_operation_failed')
            return result.stdout.strip()

        if path.is_symlink():
            raise Blocked('checkout_symlink_refused')
        if path.exists():
            if Path(git('rev-parse','--show-toplevel')).resolve() != path.resolve() or git('remote','get-url','origin') != url:
                raise Blocked('existing_checkout_identity_mismatch')
            dirty = bool(git('status','--porcelain'))
            if update:
                if dirty:
                    raise Blocked('unfinished_work_preserved')
                if git('branch','--show-current') != 'main':
                    raise Blocked('existing_branch_preserved')
                git('fetch','--quiet','origin','main')
                git('merge','--ff-only','origin/main')
            return {'state':'reused','repository':repo,'unfinishedWork':dirty,'downloaded':update}
        if update:
            raise Blocked('existing_checkout_required')
        self.require_space()
        result = subprocess.run(['git','clone','--quiet','--depth','1','--filter=blob:none',url,str(path)],capture_output=True,text=True,timeout=180)
        if result.returncode:
            raise Blocked('checkout_clone_failed_partial_work_preserved')
        return {'state':'cloned','repository':repo,'unfinishedWork':False,'downloaded':True}


def main(argv):
    os.umask(0o077)
    manager = Manager()
    mode = argv[0] if argv else '--all'
    if mode == '--workload':
        spec = importlib.util.spec_from_file_location('infinity_local_workloads',Path(__file__).with_name('local-workloads.py'))
        workloads = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(workloads)
        return workloads.main(argv[1:])
    if mode == '--watch':
        manager.watch()
        return 0
    if mode in ('--status','--remote-status'):
        emit('status', **(manager.status() if mode=='--status' else {'managed':False,'state':'use_existing_signed_remote_workflows','requestIssued':False}))
        return 0
    if mode == '--stop-watch':
        emit('watch', **manager.stop_watch())
        return 0
    with manager.lock('start.lock'):
        if mode in ('--all','--local','--tunnel'):
            emit('storage', **manager.maintain())
            if mode == '--all' and shutil.which('termux-wake-lock'):
                subprocess.run(['termux-wake-lock'],stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=3,check=False)
            if mode != '--tunnel':
                emit('brain', **manager.brain_start())
            if mode in ('--all','--tunnel'):
                emit('tunnel', **manager.tunnel_start())
            if mode == '--all':
                emit('watch', **manager.watch_start())
        elif mode == '--resume-watch':
            if manager.watch_stop.exists():
                private_file(manager.watch_stop)
                manager.watch_stop.unlink()
            emit('watch', **manager.watch_start())
        elif mode == '--scan':
            emit('inventory', **manager.scan())
        elif mode == '--maintain':
            emit('maintenance', **manager.maintain())
        elif mode == '--cache-clean':
            emit('cache_cleanup', **clean_packages(Path(os.environ.get('PREFIX',''))))
        elif mode in ('--checkout','--checkout-update') and len(argv)==2:
            emit('checkout', **manager.checkout(argv[1],update=mode=='--checkout-update'))
        else:
            raise Blocked('usage_all_local_tunnel_status_scan_maintain_cache-clean_checkout_remote-status')
    return 0


if __name__ == '__main__':
    try:
        raise SystemExit(main(sys.argv[1:]))
    except Blocked as error:
        emit('blocked',reason=str(error))
        raise SystemExit(1)
    except Exception:
        # Credentials, local paths and external exception messages stay private.
        emit('blocked',reason='local_service_operation_unverified')
        raise SystemExit(1)
