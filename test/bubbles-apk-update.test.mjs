import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { apkVerificationMode, parseApk, verifyBuild, verifyUpdate } from '../.github/scripts/verify-bubbles-apk-update.mjs';

const cert = 'ab'.repeat(32);
const badging = (version = 59) => `package: name='org.quantaphi.bubbles.preview5' versionCode='${version}' versionName='0.${version}.0-preview'
sdkVersion:'26'
targetSdkVersion:'35'
native-code: 'armeabi-v7a' 'arm64-v8a'`;
const inspect = (version, signer = cert) => parseApk(badging(version), `Signer #1 certificate SHA-256 digest: ${signer}`, String(version).padStart(64, '0'));
test('accepts a newer Preview5 APK with the published signer and ARM support', () => {
  assert.equal(verifyUpdate(inspect(58), inspect(59), '0.59.0').apk.signerSha256, cert);
});
test('rejects a replacement key instead of requiring users to uninstall', () => {
  assert.throws(() => verifyUpdate(inspect(58), inspect(59, 'cd'.repeat(32)), '0.59.0'), /signer/);
});
test('rejects an unchanged version, downgrade, or wrong configured version', () => {
  for (const version of [57, 58]) assert.throws(() => verifyUpdate(inspect(58), inspect(version), `0.${version}.0`), /versionCode/);
  assert.throws(() => verifyUpdate(inspect(58), inspect(59), '0.60.0'), /versionName/);
});
test('rejects wrong packages, emulator binaries and loss of Android 12 support', () => {
  const previous = inspect(58);
  assert.throws(() => verifyUpdate(previous, { ...inspect(59), packageName: 'org.quantaphi.platinum' }, '0.59.0'), /package/);
  assert.throws(() => verifyUpdate(previous, { ...inspect(59), abis: ['x86_64'] }, '0.59.0'), /ARM/);
  assert.throws(() => verifyUpdate(previous, { ...inspect(59), minSdk: 32 }, '0.59.0'), /Android 12/);
});
test('fails closed on absent or multiple signers and incomplete badging', () => {
  assert.throws(() => parseApk(badging(), '', 'ab'.repeat(32)), /signer/);
  assert.throws(() => parseApk(badging(), `Signer #1 certificate SHA-256 digest: ${cert}\nSigner #2 certificate SHA-256 digest: ${cert}`, 'ab'.repeat(32)), /signer/);
  assert.throws(() => parseApk('', `Signer #1 certificate SHA-256 digest: ${cert}`, 'ab'.repeat(32)), /badging/);
});

test('known Worker-only config receives a build-only receipt without authorizing a same-version release', () => {
  const previous = inspect(63);
  const files = ['workers/bubbles-tools/wrangler.toml', 'workers/infinity-brain-clock/wrangler.toml',
    '.github/workflows/bubbles-android.yml', '.github/scripts/verify-bubbles-apk-update.mjs',
    'test/bubbles-apk-update.test.mjs'];
  assert.equal(apkVerificationMode(files), 'build-only');
  assert.equal(verifyBuild(previous, inspect(63), '0.63.0').status, 'build_only');
  assert.equal(verifyBuild(previous, inspect(64), '0.64.0').status, 'build_only');
  assert.throws(() => verifyUpdate(previous, inspect(63), '0.63.0'), /versionCode/);
  assert.equal(verifyUpdate(previous, inspect(64), '0.64.0').status, 'update_compatible');
});
test('unknown or mixed paths stay in release mode and a build still rejects signer changes and downgrades', () => {
  for (const files of [[], ['workers/bubbles-tools/worker.mjs'], ['android/bubbles-overlay/app/build.gradle'],
    ['workers/bubbles-tools/wrangler.toml', 'android/bubbles-overlay/app/build.gradle']]) {
    assert.equal(apkVerificationMode(files), 'release');
  }
  const previous = inspect(63);
  assert.throws(() => verifyBuild(previous, inspect(62), '0.62.0'), /versionCode/);
  assert.throws(() => verifyBuild(previous, inspect(63, 'cd'.repeat(32)), '0.63.0'), /signer/);
});
test('APK publishing requires both release mode and a strict receipt bound to the artifact and commit', () => {
  const workflow = readFileSync(new URL('../.github/workflows/bubbles-android.yml', import.meta.url), 'utf8');
  const publish = workflow.split('  publish-preview:')[1];
  assert.match(publish, /github.event_name == 'push' && github.ref == 'refs\/heads\/main' && needs.android.outputs.apk_mode == 'release'/);
  assert.match(publish, /receipt.status !== "update_compatible"/);
  assert.match(publish, /receipt.checkedOutCommit !== process.env.GITHUB_SHA/);
  assert.match(publish, /receipt.apk\?\.sha256 !== digest/);
  assert.ok(publish.indexOf('Missing strict release receipt') < publish.indexOf('gh release upload'));
});
