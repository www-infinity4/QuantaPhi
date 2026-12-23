'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const root = 'android/bubbles-overlay/app/src/main/java/org/quantaphi/bubbles/';
const read = name => fs.readFileSync(root + name, 'utf8');

test('screen recording has no implicit five-minute end or 100 MB media cutoff', () => {
  const service = read('ScreenCaptureService.java');
  assert.doesNotMatch(service, /recorder\.setMaxDuration\s*\(/);
  assert.doesNotMatch(service, /recorder\.setMaxFileSize\s*\(/);
  assert.doesNotMatch(service, /postDelayed\(this::finishCapture,\s*300000\)/);
  assert.match(service, /main\.postDelayed\(storageGuard,\s*15000L\)/);
  assert.match(service, /getUsableSpace\(\)\s*<\s*exportReserve/);
  assert.match(service, /MIN_CAPTURE_FREE_BYTES \+ 2L \* \(file == null/);
  assert.match(service, /stopReason\("Recording stopped to preserve space for saving the video\."/);
  assert.match(service, /@Override public void onStop\(\)\s*\{/);
  assert.match(service, /Android ended screen sharing/);
});

test('native screen-record buttons never depend on a model having click tools', () => {
  const commands = read('VoiceCaptureCommands.java');
  const site = fs.readFileSync('bubbles-ai.js', 'utf8');
  assert.match(commands, /press\|tap\|hit\|click\|push\|select\|use/);
  assert.match(commands, /return new Command\("screen_video",\s*0,\s*0\)/);
  assert.match(site, /nativeCaptureVerb=\/\^\(\?:press\|tap\|hit\|click/);
  assert.match(site, /nativeCaptureRequests\.push\(spoken\)/);
  assert.match(site, /Sending request to Android recorder/);
  assert.match(read('BubblesService.java'), /offerCaptureApproval\(command\)/);
});

test('final recording starts clear buffered speech and retain the consent fallback', () => {
  const voice = read('BubblesService.java');
  const finalized = voice.slice(voice.indexOf('if (complete) {'), voice.indexOf('turnBuffer.append(transcript)'));
  assert.match(finalized, /VoiceCaptureCommands\.parse\(transcript\)/);
  assert.match(finalized, /command\.action\.equals\("screen_video"\)[\s\S]*command\.action\.equals\("sound_start"\)[\s\S]*main\.removeCallbacks\(deliverVoiceTurn\);[\s\S]*turnBuffer\.clear\(\);[\s\S]*heard\(transcript\);/);
  const approval = voice.slice(voice.indexOf('private void offerCaptureApproval('), voice.indexOf('private void handleTypedRequest('));
  assert.match(approval, /notify\(CAPTURE_APPROVAL_ID, notification\)/);
  assert.match(approval, /if \(oracleWindow != null && Settings\.canDrawOverlays\(this\)\)[\s\S]*startActivity\(intent\)/);
  assert.match(approval, /catch \(RuntimeException error\)[\s\S]*Tap Bubbles capture notification to continue/);
  assert.match(voice, /getBoolean\("capture_recording", false\)[\s\S]*Screen capture is open; recording has not started/);
});

test('recorder ends with real stop and export evidence', () => {
  const screen = read('ScreenCaptureService.java');
  const voice = read('BubblesService.java');
  assert.match(screen, /capture_stop_reason/);
  assert.match(screen, /CapturePublisher\.publish\(this, completed, type\)/);
  assert.match(screen, /mediaExport\.execute/);
  assert.match(voice, /Shared microphone sound failed/);
  assert.match(screen, /Capture failed:/);
});
