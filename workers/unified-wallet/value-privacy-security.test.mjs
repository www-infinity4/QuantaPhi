import test from 'node:test';
import assert from 'node:assert/strict';

import {
    maskedWalletId,
    eligibility,
    canTransfer,
    publicReceipt
} from './value-privacy.mjs';

test('Missing secret rejected', async () => {
    await assert.rejects(
        maskedWalletId('test-account', undefined)
    );
});

test('Weak secret rejected', async () => {
    await assert.rejects(
        maskedWalletId('test-account', 'short')
    );
});

test('Missing account rejected', async () => {
    await assert.rejects(
        maskedWalletId('', 'a'.repeat(64))
    );
});

test('Different secrets produce different masks', async () => {
    assert.notEqual(
        await maskedWalletId('account', 'a'.repeat(64)),
        await maskedWalletId('account', 'b'.repeat(64))
    );
});

test('Masked identifier has expected format', async () => {
    assert.match(
        await maskedWalletId('account', 'a'.repeat(64)),
        /^iw_[a-f0-9]{40}$/
    );
});

test('Missing receipt cannot transfer', () => {
    assert.equal(canTransfer(null), false);
});

test('Unknown moderation cannot transfer', () => {
    assert.equal(canTransfer({
        verified: true,
        moderation: 'unknown',
        measurable: true,
        amount: 1
    }), false);
});

test('Unsafe quantities cannot transfer', () => {
    for (const amount of [
        -1, 0, NaN, Infinity, 1.5,
        Number.MAX_SAFE_INTEGER + 1
    ]) {
        assert.equal(canTransfer({
            verified: true,
            moderation: 'allowed',
            measurable: true,
            amount
        }), false);
    }
});

test('Public receipt excludes private fields', () => {
    const result = publicReceipt({
        asset: 'BUBBLE_BIT',
        verified: true,
        moderation: 'allowed',
        measurable: true,
        amount: 1,
        userId: 'private',
        username: 'private',
        deviceToken: 'private',
        email: 'private',
        ipAddress: 'private',
        receiptId: 'private'
    });

    assert.deepEqual(
        Object.keys(result).sort(),
        ['amount','asset','eligibility']
    );
});
