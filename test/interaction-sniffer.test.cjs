'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { logTranscript } = require('../interaction-sniffer.js');

/** Simple in‑memory mock for localStorage used by the module under test. */
function createMockStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, v); },
    removeItem: k => { map.delete(k); },
    // expose for inspection in tests
    _map: map
  };
}

test('logTranscript stores entries in localStorage', () => {
  // Install a fresh mock storage.
  global.localStorage = createMockStorage();
  // Ensure a clean start.
  localStorage.removeItem('bubblesSnifferLog');

  logTranscript('first entry');
  logTranscript('second entry');

  const stored = JSON.parse(localStorage.getItem('bubblesSnifferLog') || '[]');
  assert.strictEqual(stored.length, 2, 'two entries should be recorded');
  assert.strictEqual(stored[0].transcript, 'first entry');
  assert.strictEqual(stored[1].transcript, 'second entry');
});

test('logTranscript recovers from corrupt JSON and invalid log shapes', () => {
  for (const raw of ['{broken', 'null', '{}', '"text"', '[null,{},{"timestamp":1,"transcript":42}]']) {
    global.localStorage = createMockStorage();
    localStorage.setItem('bubblesSnifferLog', raw);
    assert.doesNotThrow(() => logTranscript('new'));
    const stored = JSON.parse(localStorage.getItem('bubblesSnifferLog'));
    assert.equal(stored.length, 1);
    assert.equal(stored[0].transcript, 'new');
    assert.equal(typeof stored[0].timestamp, 'number');
  }
});

test('logTranscript retains only recent entries within count and serialized size limits', () => {
  global.localStorage = createMockStorage();
  for (let i = 0; i < 105; i++) logTranscript(`entry ${i}`);
  let stored = JSON.parse(localStorage.getItem('bubblesSnifferLog'));
  assert.equal(stored.length, 100);
  assert.equal(stored[0].transcript, 'entry 5');
  assert.equal(stored.at(-1).transcript, 'entry 104');

  logTranscript('"'.repeat(33000));
  assert.equal(localStorage.getItem('bubblesSnifferLog'), JSON.stringify(stored));
  logTranscript('x'.repeat(40000));
  logTranscript('y'.repeat(30000));
  const raw = localStorage.getItem('bubblesSnifferLog');
  stored = JSON.parse(raw);
  assert.ok(raw.length <= 65536);
  assert.equal(stored.length, 1);
  assert.equal(stored[0].transcript, 'y'.repeat(30000));
});

test('logTranscript handles unavailable and full storage without overwriting existing data', () => {
  delete global.localStorage;
  assert.doesNotThrow(() => logTranscript('no storage'));
  Object.defineProperty(global, 'localStorage', {
    configurable: true,
    get() { throw new Error('denied'); }
  });
  assert.doesNotThrow(() => logTranscript('denied'));
  delete global.localStorage;

  const storage = createMockStorage();
  storage.setItem('bubblesSnifferLog', '[{"timestamp":1,"transcript":"old"}]');
  const original = storage.getItem('bubblesSnifferLog');
  storage.setItem = () => { throw new Error('quota exceeded'); };
  global.localStorage = storage;
  assert.doesNotThrow(() => logTranscript('new'));
  assert.equal(storage.getItem('bubblesSnifferLog'), original);
  storage.getItem = () => { throw new Error('denied'); };
  assert.doesNotThrow(() => logTranscript('new'));
  delete global.localStorage;
});

test('logTranscript ignores non-string input', () => {
  global.localStorage = createMockStorage();
  for (const input of [null, undefined, 42, {}, []]) logTranscript(input);
  assert.equal(localStorage.getItem('bubblesSnifferLog'), null);
  delete global.localStorage;
});
