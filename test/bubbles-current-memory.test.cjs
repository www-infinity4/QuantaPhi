const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('bubbles-ai.js','utf8');
function setup(fetcher){
 const scope={embedded:false,ownerReady:true,keepChat:true,ownerHeaders:{Authorization:'Bearer fixture'},activeThread:'thread-a',BRAIN:'https://brain.test',bubblesFetch:fetcher,crypto:require('node:crypto'),setTimeout,window:{QuantaCloudConnection:{resolveDeviceToken:()=> 'sq_'+'a'.repeat(43)}}};
 vm.createContext(scope);
 vm.runInContext(source.slice(source.indexOf('async function currentOwnerContext('),source.indexOf('async function sharedVoice(')),scope);
 return scope;
}
test('current query gets its own bounded request while background synchronization is busy',async()=>{
 const scope=setup(async(url,options,timeout)=>{
  assert.equal(timeout,3000);assert.equal(options.headers.Authorization,'Bearer fixture');
  const body=JSON.parse(options.body);assert.equal(body.query,'recording');assert.equal(body.sessionId,'thread-a');
  assert.equal(body.messages.length,1);assert.equal(body.messages[0].role,'user');assert.equal(body.messages[0].text,'recording');assert.equal(body.messages[0].id,body.submittedMessageId);assert.match(body.walletToken,/^sq_/);
  return Response.json({ok:true,related:[{text:'recording memory'}],userInstructions:[],capabilities:[]});
 });
 scope.memoryBusy=true;scope.memoryContext=[{text:'unrelated weather'}];
 const result=await scope.currentOwnerContext('recording');
 assert.equal(result.state,'retrieved');assert.equal(result.related[0].text,'recording memory');
 assert.equal(scope.memoryContext[0].text,'unrelated weather');
});
test('unavailable retrieval never falls back to a previous question',async()=>{
 const scope=setup(async()=>{throw Error('timeout')});scope.memoryContext=[{text:'stale'}];
 const result=await scope.currentOwnerContext('new query');assert.equal(result.state,'unavailable');assert.equal(result.related.length,0);
});
test('out-of-order queries each return their own context without shared-state writes',async()=>{
 let release;
 const scope=setup(async(url,options)=>{
  const q=JSON.parse(options.body).query;if(q==='old')await new Promise(r=>release=r);
  return Response.json({ok:true,related:[{text:q}]});
 });
 const old=scope.currentOwnerContext('old');const fresh=await scope.currentOwnerContext('new');release();
 assert.equal(fresh.related[0].text,'new');assert.equal((await old).related[0].text,'old');
});
test('owner or thread changes discard an in-flight private response',async()=>{
 let release;const scope=setup(async()=>{await new Promise(r=>release=r);return Response.json({ok:true,related:[{text:'private'}]});});
 const pending=scope.currentOwnerContext('query');await new Promise(setImmediate);scope.activeThread='thread-b';release();
 assert.equal((await pending).related.length,0);
});
test('missing owner verification cannot make a private request',async()=>{
 const scope=setup(async()=>{throw Error('must not call')});scope.ownerReady=false;
 assert.equal((await scope.currentOwnerContext('query')).state,'unavailable');
});
test('older-work recall allows a longer bounded fetch window',async()=>{
 const scope=setup(async(url,options,timeout)=>{
  assert.equal(timeout,6500);assert.equal(JSON.parse(options.body).query,'continue the previous repair');
  return Response.json({ok:true,related:[{text:'prior repair state'}],userInstructions:[],capabilities:[]});
 });
 const result=await scope.currentOwnerContext('continue the previous repair');
 assert.equal(result.state,'retrieved');assert.equal(result.related[0].text,'prior repair state');
});
test('History disabled never writes a submitted message or creates an earning context',async()=>{
 const scope=setup(async(url,options)=>{const body=JSON.parse(options.body);assert.deepEqual(body.messages,[]);assert.equal(body.bitContext,false);assert.equal(body.walletToken,undefined);return Response.json({ok:true,related:[]})});
 scope.keepChat=false;assert.equal((await scope.currentOwnerContext('private unsaved query')).state,'retrieved');assert.equal(scope.currentSubmittedMessage,null);
});
