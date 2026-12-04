import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';

const readerSource = await fs.readFile(new URL('../click-reader.js', import.meta.url), 'utf8');

function createReader({topic = '', quantId = '', waitForParentQuant, fetch: fetchRequest} = {}) {
  const local = new Map(), session = new Map(), listeners = {}, assigned = [];
  let token = 'sq_' + 'a'.repeat(40);
  const localStorage = {
    getItem:key => local.get(key) ?? null,
    setItem:(key, value) => local.set(key, String(value)),
    removeItem:key => local.delete(key)
  };
  const sessionStorage = {
    getItem:key => session.get(key) ?? null,
    setItem:(key, value) => session.set(key, String(value)),
    removeItem:key => session.delete(key)
  };
  const document = {
    addEventListener:(name, callback) => { listeners[name] = callback },
    querySelector:selector => selector === '#q' ? {value:topic} : null
  };
  const window = {
    crypto:webcrypto,
    location:{hostname:'quanta-phi.test', assign:url => assigned.push(url)},
    QuantaCloudConnection:{resolveDeviceToken:async() => token},
    addEventListener(){},
    fetch:fetchRequest || (async() => ({ok:true}))
  };
  vm.runInNewContext(readerSource, {
    window, document, localStorage, sessionStorage, location:window.location, crypto:webcrypto,
    TextEncoder, Date, Promise, setInterval:() => 1
  });
  window.QuantClickReader.install({
    site:'QuantaPhi',
    getContext:() => ({topic, quantId}),
    waitForParentQuant
  });
  return {
    reader:window.QuantClickReader, local, session, listeners, assigned,
    setToken:value => { token = value }
  };
}

const tick = () => new Promise(resolve => setImmediate(resolve));

test('offline click queues remain isolated when the verified device changes', async () => {
  let offline = true;
  const sent = [];
  const app = createReader({fetch:async(url, options) => {
    sent.push({authorization:options.headers.authorization, event:JSON.parse(options.body)});
    if (offline) throw new Error('offline');
    return {ok:true};
  }});
  const tokenA = 'sq_' + 'a'.repeat(40), tokenB = 'sq_' + 'b'.repeat(40);
  const eventA = await app.reader.track({action:'click',target:'account A'});
  await tick();
  app.setToken(tokenB);
  offline = false;
  const eventB = await app.reader.track({action:'click',target:'account B'});
  await app.reader.flush();
  assert.ok(sent.some(item => item.authorization === 'Bearer ' + tokenB && item.event.eventId === eventB.eventId));
  assert.ok(!sent.some(item => item.authorization === 'Bearer ' + tokenB && item.event.eventId === eventA.eventId));

  app.setToken(tokenA);
  await app.reader.flush();
  assert.ok(sent.some(item => item.authorization === 'Bearer ' + tokenA && item.event.eventId === eventA.eventId));
});

test('data-link navigation waits for its parent lifecycle Quant and persists the id', async () => {
  let resolveParent;
  const parentQuant = new Promise(resolve => { resolveParent = resolve });
  const clickEvents = [];
  const app = createReader({
    topic:'Parent topic', waitForParentQuant:() => parentQuant,
    fetch:async(url, options) => { clickEvents.push(JSON.parse(options.body)); return {ok:true} }
  });
  const target = {
    dataset:{}, tagName:'A', href:'https://quanta-phi.test/?q=Child',
    textContent:'Child', closest:selector => ['#qYellowDataList','a,button,[data-quant-action]'].includes(selector) ? target : null,
    matches:() => false, getAttribute:() => null
  };
  let prevented = false;
  app.listeners.click({target, preventDefault:() => { prevented = true }});
  await tick();
  assert.equal(prevented, true);
  assert.deepEqual(app.assigned, []);

  resolveParent('parent-quant-id');
  await tick();
  await tick();
  await app.reader.flush();
  assert.deepEqual(app.assigned, [target.href]);
  const pending = JSON.parse(app.session.get('quant-click-reader-transition-v1'));
  assert.equal(pending.fromTopic, 'Parent topic');
  assert.equal(pending.toTopic, 'Child');
  assert.equal(pending.fromQuantId, 'parent-quant-id');
  assert.equal(clickEvents[0].parentQuantId, 'parent-quant-id');
});

test('search starts the parent lifecycle before awaiting search work', async () => {
  const html = await fs.readFile(new URL('../index.html', import.meta.url), 'utf8');
  const search = html.indexOf('async function search(options={})');
  const lifecycleStart = html.indexOf('void startMonitorLifecycle(q);', search);
  const firstAwait = html.indexOf('await ', search);
  assert.ok(search >= 0 && lifecycleStart > search && lifecycleStart < firstAwait);
  assert.match(html, /waitForParentQuant:topic=>\{[\s\S]*?startMonitorLifecycle\(topic\)/);
});

test('homepage includes the News Phi handoff and wallet script only once', async () => {
  const html = await fs.readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.equal((html.match(/phiShared:newsStoryHandoff:v1/g) || []).length, 1);
  assert.equal((html.match(/Mint-For-Infinity\/unified-wallet\.js/g) || []).length, 1);
  assert.equal((html.match(/click-reader\.js\?v=/g) || []).length, 1);
});

test('authenticated history reads are wallet-scoped and the migration provisions its index', async () => {
  const source = await fs.readFile(new URL('../workers/quanta-phi-ledger/worker.js', import.meta.url), 'utf8');
  const worker = (await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))).default;
  const statements = [];
  const eventsQuery = 'SELECT event_id AS eventId,site,action,content_type AS contentType,target,parent_topic AS parentTopic,target_topic AS targetTopic,parent_quant_id AS parentQuantId,quant_id AS quantId,token_id AS tokenId,occurred_at AS occurredAt FROM quant_click_events WHERE wallet_id=? ORDER BY received_at DESC LIMIT 100';
  const db = {
    prepare(sql) {
      statements.push(sql);
      let params = [];
      return {
        bind(...values) { params = values; return this },
        first:async() => {
          if (sql.includes("sqlite_master")) return {sql:'quant_legacy_migrations quant_recovery_adjustments'};
          if (sql.includes('FROM quant_wallets WHERE user_id=?')) return {wallet_id:'wallet-A',status:'active'};
          return null;
        },
        all:async() => {
          if (sql === eventsQuery) {
            assert.deepEqual(params, ['wallet-A']);
            return {results:[{eventId:'event-for-wallet-A'}]};
          }
          return {results:[]};
        },
        run:async() => ({})
      };
    },
    batch:async() => ({})
  };
  const env = {
    DB:db,
    IDENTITY_DB:{prepare:() => ({bind:() => ({first:async() => ({user_id:'user-A'})})})}
  };
  const response = await worker.fetch(new Request('https://ledger.test/v1/quants/events', {
    headers:{authorization:'Bearer ' + ('sq_' + 'a'.repeat(40))}
  }), env, {waitUntil(){}});
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).events, [{eventId:'event-for-wallet-A'}]);
  assert.ok(statements.includes(eventsQuery));
  assert.equal(statements.some(sql => /CREATE TABLE IF NOT EXISTS quant_click_events/.test(sql)), false);

  const migration = await fs.readFile(new URL('../workers/quanta-phi-ledger/migrations/0001_quant_click_events.sql', import.meta.url), 'utf8');
  assert.match(migration, /CREATE TABLE IF NOT EXISTS quant_click_events/);
  assert.match(migration, /CREATE INDEX IF NOT EXISTS quant_click_events_wallet_received_at\s+ON quant_click_events\(wallet_id,\s*received_at DESC\)/);
});
