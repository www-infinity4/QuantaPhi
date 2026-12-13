import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const web=readFileSync(new URL('../bubbles-ai.js',import.meta.url),'utf8');
const native=readFileSync(new URL('../android/bubbles-overlay/app/src/main/java/org/quantaphi/bubbles/FloatingOracleWindow.java',import.meta.url),'utf8');

test('Android opens chat with accounts in a closed options menu',()=>{
 const start=web.indexOf('if(nativeOverlay){\n // Owner pairing uses');
 const end=web.indexOf('if(!nativeOverlay&&!embedded){',start);
 assert.ok(start>=0&&end>start);
 const block=web.slice(start,end);
 assert.match(block,/chatScroll\.append\(tools,recorderStatus,recorderStop,pairingCard,conversation\)/);
 assert.match(block,/tools\.append\(ownerMode\)/);
 assert.match(block,/tools\.append\(chatConnectionSummary,chatGate\)/);
 assert.match(block,/tools\.insertBefore\(nativeLogin,ownerMode\)/);
 assert.match(block,/tools\.open=false/);
 assert.match(block,/composer\.prepend\(status\)/);
});

test('recording and history remain available on demand',()=>{
 assert.match(web,/mountRecordBCard\(\{document,container:tools,native:true/);
 assert.match(web,/if\(nativeOverlay\)tools\.append\(chatsPanel\)/);
 assert.match(web,/openHistory:\(\)=>\{[\s\S]*?tools\.open=true;\s*chatsPanel\.open=true/);
 assert.match(native,/header\.addView\(history, 1,/);
 assert.match(native,/header\.addView\(recordToggle, new LinearLayout\.LayoutParams/);
 assert.match(native,/header\.addView\(liveBack, new LinearLayout\.LayoutParams/);
 assert.doesNotMatch(native,/page\.addView\(bottomClose/);
 assert.match(native,/putExtra\("voice_capture", "screen_video"\)/);
});

test('chat retains its visible composer and a scrollable conversation',()=>{
 assert.match(web,/html\.bubbles-native-overlay \.ba-panel \.ba-composer>\.ba-status:empty\{display:none!important\}/);
 assert.match(web,/html\.bubbles-native-overlay \.ba-panel \.ba-thread\{flex:1 1 0!important;min-height:0!important\}/);
 assert.match(web,/status\.textContent=nativeOverlay\?'':'Fresh chat ready/);
 assert.match(native,/page\.addView\(website, new LinearLayout\.LayoutParams\(-1, 0, 1\)\)/);
 assert.match(native,/SOFT_INPUT_ADJUST_RESIZE/);
});
