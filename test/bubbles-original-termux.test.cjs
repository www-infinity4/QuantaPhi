'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const base='android/bubbles-overlay/app/src/main/java/org/quantaphi/bubbles/';
const read=path=>fs.readFileSync(path,'utf8');

test('original APK declares Termux integration without replacing the shared website chat',()=>{
 const manifest=read('android/bubbles-overlay/app/src/main/AndroidManifest.xml');
 const overlay=read(base+'FloatingOracleWindow.java');
 assert.match(manifest,/com\.termux\.permission\.RUN_COMMAND/);
 assert.match(manifest,/<package android:name="com\.termux"\/>/);
 assert.match(manifest,/\.TermuxResultReceiver" android:exported="false"/);
 assert.match(overlay,/https:\/\/quantaphi\.org\/bubbles\.html\?nativeOverlay=1/);
 assert.match(overlay,/window\.QuantaBubbles\.drainNativeTermuxRequest\(\)/);
 assert.match(overlay,/finishNativeTermuxRequest/);
});
test('native Termux script execution requires Android permission and owner confirmation',()=>{
 const bridge=read(base+'TermuxBridge.java');
 const ui=read(base+'FloatingOracleWindow.java');
 const activity=read(base+'MainActivity.java');
 assert.match(bridge,/TermuxProbe\.permitted\(context\)/);
 assert.match(bridge,/TermuxResultReceiver\.class/);
 assert.match(bridge,/PendingIntent\.FLAG_ONE_SHOT/);
 assert.match(bridge,/com\.termux\.RUN_COMMAND_PENDING_INTENT/);
 assert.match(ui,/\.setPositiveButton\("Run once"/);
 assert.match(ui,/\.setNegativeButton\("Cancel"/);
 assert.match(ui,/TermuxBridge\.run\(service, id, callback, language, code\)/);
 assert.match(activity,/Allow Termux commands/);
 assert.match(activity,/requestPermissions\(new String\[\]\{TermuxProbe\.PERMISSION\}, TERMUX_SETTINGS_PERMISSION_REQUEST\)/);
 assert.match(activity,/Exact code to run:[^;]+\+ \(shell \? TermuxProbe\.SHELL_SCRIPT : TermuxProbe\.SCRIPT\)\)/);
});
test('the chat only accepts direct, explicit owner Termux requests and real return evidence',()=>{
 const script=read('bubbles-ai.js');
 const receiver=read(base+'TermuxResultReceiver.java');
 assert.match(script,/function nativeTermuxIntent\(value\)/);
 assert.match(script,/function runNativeTermux\(language,code\)/);
 assert.match(script,/nativeOverlay&&!pendingImage&&!pendingImages\.length\?nativeTermuxIntent\(spoken\)/);
 assert.match(script,/await verifiedOwnerHeaders\(\);answer=await runNativeTermux/);
 assert.match(script,/finishNativeTermuxRequest:\(id,receipt\)/);
 assert.match(receiver,/result\.getInt\("exitCode"/);
 assert.match(receiver,/result\.getString\("stdout"/);
 assert.match(receiver,/FloatingOracleWindow\.onTermuxResult\(callback, report\)/);
 assert.match(receiver,/Termux returned no execution evidence/);
});

test('callback evidence and approval remain tied to the active command',()=>{
 const bridge=read(base+'TermuxBridge.java');
 const ui=read(base+'FloatingOracleWindow.java');
 const receiver=read(base+'TermuxResultReceiver.java');
 assert.match(bridge,/setData\(Uri\.parse\(callbackUri\)\)/);
 assert.match(ui,/UUID\.randomUUID\(\)/);
 assert.match(ui,/termuxRequest\.approve\(id, android\.os\.SystemClock\.elapsedRealtime\(\)\)/);
 assert.match(ui,/termuxRequest\.accept\(callback, android\.os\.SystemClock\.elapsedRealtime\(\)\)/);
 assert.match(ui,/setMessage\([^;]+\+ code\)/);
 assert.doesNotMatch(ui,/\[more code omitted\]/);
 assert.match(receiver,/if \(FloatingOracleWindow\.onTermuxResult\(callback, report\)\)\s*BrainNotes/);
 assert.match(receiver,/containsKey\("exitCode"\)/);
});

test('only explicit local command syntax produces a Termux script',()=>{
 const source=read('bubbles-ai.js');
 const fn=source.slice(source.indexOf('function nativeTermuxIntent(value){'),source.indexOf('\nfunction runNativeTermux('));
 const parse=Function(fn+';return nativeTermuxIntent;')();
 assert.equal(parse('check termux').language,'bash');
 assert.equal(parse('check termux python').language,'python');
 assert.equal(parse('run python: print(2+2)').code,'print(2+2)');
 for(const text of ['explain how to run python: print(1)','do not run python: print(1)','run bash','check termux and delete files','run python: '+ 'x'.repeat(7001)])
  assert.equal(parse(text),null,text);
 const service=read(base+'BubblesService.java');
 const probe=service.slice(service.indexOf('private boolean handleTermuxProbe'),service.indexOf('Intent intent =',service.indexOf('private boolean handleTermuxProbe')));
 assert.doesNotMatch(probe,/termux\(\?:\\\\s\+python\)\?/);
});
