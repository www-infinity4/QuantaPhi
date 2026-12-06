'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { computeDelta, track } = require('../state-delta-tracker.js');

/** Simple in‑memory mock for localStorage used by the module under test. */
function createMockStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, v); },
    removeItem: k => { map.delete(k); },
    _map: map
  };
}

test('computeDelta identifies lexical changes', () => {
  const delta = computeDelta('brave new', 'brave old');
  assert.deepStrictEqual(delta.added, ['old']);
  assert.deepStrictEqual(delta.removed, ['new']);
});

test('track computes delta from stored log', () => {
  global.localStorage = createMockStorage();
  const log = [
    { timestamp: 1, transcript: 'brave new' },
    { timestamp: 2, transcript: 'brave old' }
  ];
  localStorage.setItem('bubblesSnifferLog', JSON.stringify(log));

  const delta = track();
  assert.deepStrictEqual(delta.added, ['old']);
  assert.deepStrictEqual(delta.removed, ['new']);
});

test('track returns an empty delta for corrupt JSON and invalid log entries', () => {
  global.localStorage = createMockStorage();
  for (const raw of [
    '{broken', 'null', '{}', '[]', '[{}]',
    '[null,{"transcript":"new"}]',
    '[{"transcript":"old"},null]',
    '[{"transcript":42},{"transcript":"new"}]',
    '[{"transcript":"old"},{"transcript":{}}]'
  ]) {
    localStorage.setItem('bubblesSnifferLog', raw);
    assert.deepStrictEqual(track(), { added: [], removed: [] }, raw);
  }
  delete global.localStorage;
});

test('track returns an empty delta when storage is unavailable', () => {
  delete global.localStorage;
  assert.deepStrictEqual(track(), { added: [], removed: [] });
  Object.defineProperty(global, 'localStorage', {
    configurable: true,
    get() { throw new Error('denied'); }
  });
  assert.deepStrictEqual(track(), { added: [], removed: [] });
  delete global.localStorage;
  global.localStorage = { getItem() { throw new Error('denied'); } };
  assert.deepStrictEqual(track(), { added: [], removed: [] });
  delete global.localStorage;
});
