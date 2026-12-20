import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const studio=readFileSync(new URL('../starmaker-card/studio.mjs',import.meta.url),'utf8');

test('microphone capture requires explicit consent before the Record action',()=>{
 const consent=studio.indexOf("microphoneConsent.type='checkbox'");
 const record=studio.indexOf("$('record').onclick");
 const guard=studio.indexOf('if(!microphoneConsent.checked)',record);
 const capture=studio.indexOf('navigator.mediaDevices.getUserMedia',record);
 assert.ok(consent>=0&&consent<record);
 assert.ok(guard>record&&capture>guard);
 assert.match(studio,/microphoneConsent\.checked=false/);
});

test('stop, cancel, page exit and recorder errors release recording resources',()=>{
 const cleanup=studio.slice(studio.indexOf('async function cleanup'),studio.indexOf('async function keepTake'));
 for(const resource of ['clearInterval(tick)','clearTimeout(deadline)','track.stop()','oscillator?.stop()','closingContext?.close()','URL.revokeObjectURL(backingURL)'])assert.ok(cleanup.includes(resource));
 assert.match(studio,/cancelRecording[\s\S]*?recorder\.stop\(\)/);
 assert.match(studio,/recorder\.onerror=[\s\S]*?recordingError=[\s\S]*?recorder\.stop\(\)/);
 assert.match(studio,/recorder\.onstop=async\(\)=>\{\s*\$\('stop'\)\.disabled=true;\$\('cancel'\)\.disabled=true;[\s\S]*?await cleanup\(\)/);
 assert.match(studio,/const blob=new Blob\(chunks,\{type:mime\}\),wasCancelled=cancelled/);
 assert.match(studio,/if\(wasCancelled\)\{[\s\S]*?No take was saved/);
 assert.match(studio,/pagehide',\(\)=>\{void cancelRecording\(\)\}/);
});
