'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=path.join(__dirname,'..');
const base='android/bubbles-overlay/';
const java=base+'app/src/main/java/org/quantaphi/bubbles/';
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('offline story model invocation and callback are bounded',()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'bubbles-offline-story-'));
 try{
  const build=spawnSync('javac',['-d',temp,path.join(root,java+'OfflineStoryRequest.java'),path.join(root,base+'checks/OfflineStoryRequestCheck.java')],{encoding:'utf8'});
  assert.equal(build.status,0,build.stderr||build.stdout);
  const run=spawnSync('java',['-cp',temp,'org.quantaphi.bubbles.OfflineStoryRequestCheck'],{encoding:'utf8'});
  assert.equal(run.status,0,run.stderr||run.stdout);
 } finally {fs.rmSync(temp,{recursive:true,force:true});}
});
test('floating Bubbles exposes an explicit native-only story tool with a private callback',()=>{
 const overlay=read(java+'FloatingOracleWindow.java');
 const story=read(java+'OfflineStoryActivity.java');
 const manifest=read(base+'app/src/main/AndroidManifest.xml');
 assert.match(overlay,/button\("Offline story lab", false\)/);
 assert.match(overlay,/new Intent\(service, OfflineStoryActivity\.class\)/);
 assert.match(manifest,/OfflineStoryActivity" android:exported="false"/);
 assert.match(manifest,/OfflineStoryActivity\$ResultReceiver" android:exported="false"/);
 assert.match(story,/OfflineStoryRequest\.arguments\(input\.getText\(\)\.toString\(\)\)/);
 assert.match(story,/RUN_COMMAND_PATH", OfflineStoryRequest\.COMMAND/);
 assert.match(story,/RUN_COMMAND_ARGUMENTS", args/);
 assert.match(story,/checkSelfPermission\(TermuxProbe\.PERMISSION\)/);
 assert.match(story,/PendingIntent\.FLAG_ONE_SHOT/);
 assert.match(story,/OfflineStoryRequest\.acceptsResult/);
 assert.match(story,/!voice\.isNetworkConnectionRequired\(\)/);
 assert.doesNotMatch(story,/https?:\/\/|evaluateJavascript|Runtime\.getRuntime|ProcessBuilder|\/bin\/sh/);
});
