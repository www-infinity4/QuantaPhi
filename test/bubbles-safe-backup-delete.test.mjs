import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// Run the real deletion handler with a fake transcript store. Never touch
// an authenticated wallet, account or live Cloudflare database.
const code = fs.readFileSync(new URL('../bubbles-ai.js', import.meta.url), 'utf8');
const begin = code.indexOf("cloudDelete.addEventListener('click',async()=>{");
const end = code.indexOf('\n});', begin);
assert.ok(begin > 0 && end > begin, 'backup deletion handler must exist');
const handlerSource = code.slice(begin, end + 4);

async function attemptDeletion({phrase = '', cloudEnabled = true, clearFails = false} = {}) {
  const calls = [];
  const saves = [];
  const cloudDelete = {
    hidden: false, disabled: phrase !== 'ERASE BACKUP',
    addEventListener(_event, callback) { this.click = callback; }
  };
  const cloudToggle = {checked: true};
  const deletePhrase = {value: phrase};
  const advancedDeletion = {open: true};
  const memoryHint = {textContent: ''};
  const context = {
    cloudDelete, cloudToggle, deletePhrase, advancedDeletion, memoryHint,
    cloudChat: cloudEnabled, CLOUD_MEMORY_KEY: 'optional-memory',
    confirm: () => { throw Error('A simple OK dialog is not sufficient to erase a backup'); },
    save(key, value) { saves.push([key, value]); },
    longMemory: {
      async deleteCloudBackup() {
        calls.push('deleteCloudBackup');
        if (clearFails) throw Error('simulated-transcript-failure');
      }
    }
  };
  vm.runInNewContext(handlerSource, context);
  await cloudDelete.click();
  return {calls, saves, cloudDelete, cloudToggle, deletePhrase, advancedDeletion, memoryHint, cloudChat: context.cloudChat};
}

test('refuses deletion when the exact ERASE BACKUP phrase has not been entered', async () => {
  for (const phrase of ['', 'erase backup', 'ERASE BACKUP ', 'ERASE']) {
    const result = await attemptDeletion({phrase});
    assert.equal(result.calls.length, 0, phrase || 'empty phrase');
    assert.equal(result.cloudChat, true);
    assert.equal(result.cloudToggle.checked, true);
  }
});

test('exact confirmation erases only the optional transcript and resets the control', async () => {
  const result = await attemptDeletion({phrase: 'ERASE BACKUP'});
  assert.equal(result.calls.length, 1);
  assert.equal(result.calls[0], 'deleteCloudBackup');
  assert.equal(result.cloudChat, false);
  assert.equal(result.cloudToggle.checked, false);
  assert.equal(result.cloudDelete.hidden, true);
  assert.equal(result.cloudDelete.disabled, true);
  assert.equal(result.deletePhrase.value, '');
  assert.equal(result.advancedDeletion.open, false);
  assert.equal(JSON.stringify(result.saves), JSON.stringify([['optional-memory', false]]));
});

test('disconnected transcript backup cannot be erased by the button', async () => {
  const result = await attemptDeletion({phrase: 'ERASE BACKUP', cloudEnabled: false});
  assert.equal(result.calls.length, 0);
  assert.equal(result.saves.length, 0);
});

test('failed transcript deletion never reports a successful erase or disables the backup', async () => {
  const result = await attemptDeletion({phrase: 'ERASE BACKUP', clearFails: true});
  assert.equal(result.calls.length, 1);
  assert.equal(result.cloudChat, true);
  assert.equal(result.cloudToggle.checked, true);
  assert.equal(result.saves.length, 0);
  assert.match(result.memoryHint.textContent, /Could not erase wallet archive/);
});

test('backup deletion is located in a collapsed Advanced settings section', () => {
  assert.match(code, /advancedDeletion=create\('details','ba-danger-zone'\)/);
  assert.match(code, /advancedDeletion\.append\(create\('summary','','Advanced · delete saved backup'\)/);
  assert.match(code, /privacy\.append\(privacyLabel,cloudLabel,clearChat,advancedDeletion,importLabel/);
  assert.match(code, /deletePhrase\.addEventListener\('input'/);
});

const syntheticDeviceToken = 'synthetic-token';
function memoryHarness() {
  const profile = 'a'.repeat(64);
  const records = [{id: 'local-msg-1', role: 'user', text: 'Keep local history', at: 1000, scope: profile, synced: true}];
  const transactions = [];
  const requests = [];
  const db = {
    transaction(store, mode) {
      transactions.push([store, mode]);
      return {objectStore() { return {getAll() {
        const request = {};
        queueMicrotask(() => { request.result = records.slice(); request.onsuccess(); });
        return request;
      }}; }};
    }
  };
  const indexedDB = {open() {
    const request = {};
    queueMicrotask(() => { request.result = db; request.onsuccess(); });
    return request;
  }};
  let fetchImpl = async (url, options) => {
    requests.push([url, options]);
    return {ok: true, async json() {
      return url.endsWith('/v1/profile') ? {ok: true, profile} : {ok: true, events: []};
    }};
  };
  const window = {indexedDB, QuantaCloudConnection: {resolveDeviceToken: async () => syntheticDeviceToken}};
  const context = {
    window, indexedDB, localStorage: {getItem: () => profile, setItem() {}},
    document: {hidden: false}, setInterval: () => 1, clearInterval() {},
    fetch: (...args) => fetchImpl(...args)
  };
  vm.runInNewContext(fs.readFileSync(new URL('../bubbles-memory.js', import.meta.url), 'utf8'), context);
  const memory = window.BubblesMemory;
  memory.setEnabled(true);
  return {memory, records, transactions, requests, setFetch: fn => { fetchImpl = fn; }};
}

test('real backup deletion preserves local history and disconnects sync after the authenticated delete', async () => {
  const {memory, records, transactions, requests} = memoryHarness();
  await memory.connect();
  const before = transactions.length;
  await memory.deleteCloudBackup();
  assert.equal(transactions.length, before, 'backup deletion must not write local history');
  assert.equal(records[0].text, 'Keep local history');
  assert.equal(memory.cloudConnected, false);
  assert.equal(requests.at(-1)[0].endsWith('/v1/history'), true);
  assert.equal(requests.at(-1)[1].method, 'DELETE');
  assert.equal(requests.at(-1)[1].headers.authorization, `Bearer ${syntheticDeviceToken}`);
});

test('real backup deletion fails closed when disconnected or the server rejects deletion', async () => {
  const {memory, requests, setFetch} = memoryHarness();
  await assert.rejects(() => memory.deleteCloudBackup(), /not connected/);
  assert.equal(requests.length, 0);
  await memory.connect();
  setFetch(async () => ({ok: false, status: 503, json: async () => ({ok: false})}));
  await assert.rejects(() => memory.deleteCloudBackup(), /memory_http_503/);
  assert.equal(memory.cloudConnected, true);
});

test('backup deletion refuses an active sync and prevents sync during deletion', async () => {
  const {memory, setFetch} = memoryHarness();
  await memory.connect();
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  let calls = 0;
  setFetch(async () => { calls++; await pending; return {ok: true, json: async () => ({ok: true, events: []})}; });
  const syncing = memory.sync();
  await new Promise(resolve => setImmediate(resolve));
  await assert.rejects(() => memory.deleteCloudBackup(), /busy/);
  release();
  await syncing;
  let finishDelete;
  const deletePending = new Promise(resolve => { finishDelete = resolve; });
  setFetch(async () => { calls++; await deletePending; return {ok: true, json: async () => ({ok: true})}; });
  const deleting = memory.deleteCloudBackup();
  await memory.sync();
  await assert.rejects(() => memory.connect(), /deletion is in progress/);
  assert.equal(calls, 2);
  finishDelete();
  await deleting;
});
