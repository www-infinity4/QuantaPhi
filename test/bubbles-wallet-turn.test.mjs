import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync('bubbles-ai.js','utf8');
const fn=source.slice(source.indexOf('async function currentOwnerContext('),source.indexOf('async function sharedVoice('));
async function run(delay,switchThread=false){
 const calls=[],fake='sq_'+'x'.repeat(36);
 const state={embedded:false,ownerReady:true,ownerHeaders:{},activeThread:'session_01',keepChat:true,
  crypto,BRAIN:'mock',currentSubmittedMessage:null,currentBitContext:null,
  setTimeout:(cb,ms)=>{if(delay>ms)cb()},clearTimeout(){},
  window:{QuantaCloudConnection:{resolveDeviceToken:async()=>{
   if(switchThread)state.activeThread='session_02';
   if(delay>0)await Promise.resolve();
   return fake;
  }}},
  bubblesFetch:async(url,options)=>{
   const body=JSON.parse(options.body);
   calls.push(body);
   return {ok:true,json:async()=>({ok:true,bitContext:body.walletToken===fake?{sessionId:body.sessionId}:null})};
  }};
 await vm.runInNewContext(fn+';currentOwnerContext("test")',state);
 return {calls,context:state.currentBitContext};
}
test('device recovery after 500ms carries submitted turn into context',async()=>{
 const {calls,context}=await run(900);
 assert.equal(context?.sessionId,'session_01');
 assert.equal(calls[0].submittedMessageId,calls[0].messages[0].id);
});
test('timeout keeps chat but omits wallet identity',async()=>{
 const {calls,context}=await run(6000);
 assert.equal(calls.length,1);
 assert.ok(!('walletToken' in calls[0]));
 assert.equal(context,null);
});
test('thread change during recovery cancels stale submission',async()=>{
 assert.deepEqual((await run(900,true)).calls,[]);
});
