import test from 'node:test';
import assert from 'node:assert/strict';
import {bridgeFailure,bridgePhase} from '../workers/bubbles-cloud-browser/transport-diagnostics.mjs';
import {serverAssist} from '../workers/bubbles-cloud-browser/server-assist.mjs';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
test('transport diagnostics classify provider and phase without exposing exception material',async()=>{
 const secret='private prompt Bearer secret-token session-key wallet-id';
 for(const [error,phase,code] of [
  [Error('D1_ERROR: Exceeded maximum DB size code7500 '+secret),'assist_insert','bridge_storage_capacity_exhausted'],
  [Error('D1_ERROR: no such table: '+secret),'assist_read','bridge_storage_schema_unavailable'],
  [Error(secret),'consent','bridge_consent_unavailable'],
  [new DOMException(secret,'TimeoutError'),'assist_execution','bridge_transport_timeout'],
  [Error('D1_ERROR: code7500 '+secret),'assist_insert','bridge_transport_unavailable']]){
  const result=bridgeFailure(error,phase);
  assert.equal(result.error,code);assert.equal(result.phase,phase);
  assert.doesNotMatch(JSON.stringify(result),/private prompt|secret-token|session-key|wallet-id|stack/);
 }
 await assert.rejects(bridgePhase('assist_result_write',()=>{throw Error(secret)}),
  {message:'bridge_transport_unavailable',bridgePhase:'assist_result_write'});
});
test('consent RPC failure is classified before storage or inference',async()=>{
 let touched=false;
 await assert.rejects(serverAssist({claims:{run_id:'123'},body:{operation:'assist',text:'public fixture'},
  store:{chatgptStatus:async()=>{throw Error('private RPC exception')}},
  db:{prepare(){touched=true}},fetcher:async()=>{touched=true}}),
 {message:'bridge_consent_unavailable',bridgePhase:'consent'});
 assert.equal(touched,false);
});
test('public health reports only fixed storage labels and validates source SHA',async()=>{
 const code=readFileSync('workers/bubbles-cloud-browser/worker.mjs','utf8')
  .replace(/^import .*;$/gm,'').replace(/^export \{.*\} from .*;$/gm,'').replace('export default','globalThis.worker=');
 const context={Response,URL,CHECK_PATH:'/browser-check'};vm.runInNewContext(code,context);
 for(const value of [undefined,'original','consent-sqlite-v1','private prompt Bearer secret-token']){
  const response=await context.worker.fetch(new Request('https://example.test/health'),{SIGNED_ASSIST_STORAGE:value,BUBBLES_SOURCE_SHA:'session-key'});
  const data=await response.json();
  assert.equal(data.signedAssistStorage,value===undefined?'original':['original','consent-sqlite-v1'].includes(value)?value:'invalid');
  assert.equal(data.sourceCommit,null);assert.doesNotMatch(JSON.stringify(data),/private prompt|secret-token|session-key/);
 }
});
