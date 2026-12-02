import test from 'node:test';
import assert from 'node:assert/strict';

import {
    publicReceipt
} from './value-privacy.mjs';

const base = {
    verified: true,
    moderation: 'allowed',
    measurable: true,
    amount: 1
};

test('Unsupported assets cannot expose transferable value', () => {
    for (const asset of [
        'UNKNOWN', 'STARCOIN', null, undefined
    ]) {
        const r = publicReceipt({...base, asset});
        assert.equal(r.amount, 0);
        assert.equal(r.eligibility, 'invalid');
    }
});

test('Supported assets preserve valid value', () => {
    for (const asset of ['GITS', 'BUBBLE_BIT']) {
        const r = publicReceipt({...base, asset});
        assert.equal(r.amount, 1);
        assert.equal(r.eligibility, 'valid');
    }
});
