const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const owner=fs.readFileSync('robot-brain-owner.js','utf8');
const ai=fs.readFileSync('bubbles-ai.js','utf8');
const tick=()=>new Promise(setImmediate);

function fixture({saved=false,ready=Promise.resolve(),reply}={}){
 const calls=[],events=[];
 class Node extends EventTarget {
  constructor(){super();this.dataset={};this.style={};this.children=[];}
  prepend(...children){this.children.unshift(...children)}
  append(...children){this.children.push(...children)}
  replaceChildren(...children){this.children=children}
  setAttribute(){}
 }
 const host=new Node(),document=new Node(),window=new Node();
 document.getElementById=id=>id==='robotBrainOwner'?host:null;
 document.createElement=()=>new Node();
 document.visibilityState='visible';
 const state={saved};
 window.QuantaCloudConnection={ready,hasCredential:()=>state.saved,
   resolveDeviceToken:async()=>state.saved?'sq_'+'a'.repeat(40):''};
 window.addEventListener('bubbles:owner-restored',()=>events.push('restored'));
 window.addEventListener('bubbles:owner-lost',()=>events.push('lost'));
 vm.runInNewContext(owner,{document,window,AbortController,Event,
  setTimeout:(fn,ms)=>setTimeout(fn,ms).unref(),clearTimeout,
  fetch:async(url,options)=>{
   assert.equal(new URL(url).pathname,'/owner/session');
   assert.equal(options.headers.Authorization,'Bearer sq_'+'a'.repeat(40));
   calls.push(url);
   return reply?reply():Response.json({ok:true,token:'rb_'+'b'.repeat(64),expiresAt:Date.now()+60000});
  }});
 return {state,window,document,calls,events,host,gate:window.QuantaBrainOwner};
}

test('a locally selected wallet can verify while the legacy iframe is still pending',async()=>{
 const f=fixture({saved:true,ready:new Promise(()=>{})});
 await tick();
 assert.equal(f.host.dataset.state,'verified');
 assert.equal(f.calls.length,1);
});
test('sign-in retry after a late wallet restore only verifies the owner',async()=>{
 const f=fixture();
 await tick();
 assert.equal(f.host.dataset.state,'locked');
 f.state.saved=true;
 await f.gate.retryWallet();
 assert.equal(f.host.dataset.state,'verified');
 assert.deepEqual(f.events,['restored']);
 assert.equal(f.calls.length,1);
});
test('a wallet arrival during the initial check is not lost',async()=>{
 const f=fixture();
 let done;
 f.window.QuantaCloudConnection.resolveDeviceToken=()=>new Promise(resolve=>{done=resolve});
 await tick();
 f.state.saved=true;
 f.window.QuantaCloudConnection.resolveDeviceToken=async()=>'sq_'+'a'.repeat(40);
 f.document.dispatchEvent(new Event('starquest:ledger-connected'));
 done('');
 await tick();await tick();
 assert.equal(f.host.dataset.state,'verified');
 assert.equal(f.calls.length,1);
});
test('a credential changed in a different tab triggers fresh server proof',async()=>{
 const f=fixture();
 await tick();f.state.saved=true;
 const event=new Event('storage');
 event.key='starquest_ledger_device_v1:test';
 f.window.dispatchEvent(event);await tick();
 assert.deepEqual(f.events,['restored']);
});
test('wallet rejection, outage and malformed expiry never release owner headers',async()=>{
 for(const [status,body] of [[404,{ok:false,error:'wallet_not_verified'}],[503,{ok:false}],[200,{ok:true,token:'rb_'+'a'.repeat(64)}]]){
  const f=fixture({saved:true,reply:()=>Response.json(body,{status})});
  await tick();
  assert.equal(f.gate.currentHeaders(),null);
  assert.equal(f.events.length,0);
  assert.doesNotMatch(JSON.stringify(f.gate.diagnostics()),/sq_|rb_/);
 }
});
test('all Bubbles pages keep the approval hidden until verification and mobile keeps the result visible',()=>{
 for(const path of ['bubbles.html','bubbles/index.html','bubbles-chrome.html']){
  const page=fs.readFileSync(path,'utf8');
  assert.match(page,/<section class="bubbles-chatgpt-entry"[^>]* hidden/);
 }
 const css=fs.readFileSync('bubbles-responsive-20261026-v2.css','utf8');
 assert.doesNotMatch(css,/\.bubbles-chatgpt-entry p\{display:none\}/);
});

test('account change immediately drops the previous proof even during a service outage',async()=>{
 let count=0;
 const f=fixture({saved:true,reply:()=> ++count===1?
  Response.json({ok:true,token:'rb_'+'a'.repeat(64),expiresAt:Date.now()+60000}):
  Response.json({ok:false},{status:503})});
 await tick();
 const previous=f.gate.currentHeaders();
 assert.ok(previous.Authorization);
 f.document.dispatchEvent(new Event('starquest:auth-changed'));
 assert.equal(f.gate.currentHeaders(),null);
 assert.equal(previous.Authorization,'');
 await tick();
 assert.equal(f.gate.currentHeaders(),null);
 assert.deepEqual(f.events,['restored','lost']);
});

test('expired wallet proof cannot be reused after a suspended tab resumes',async()=>{
 const f=fixture({saved:true,reply:()=>Response.json({ok:true,token:'rb_'+'e'.repeat(64),expiresAt:Date.now()+1000})});
 await tick();
 assert.ok(f.gate.currentHeaders());
 f.state.saved=false;
 await new Promise(resolve=>setTimeout(resolve,1050));
 assert.equal(f.gate.currentHeaders(),null);
 assert.deepEqual(f.events,['restored','lost']);
});

test('delayed permission result cannot restore access or repeat a grant across sign-out and sign-in',async()=>{
 const control=()=>Object.assign(new EventTarget(),{dataset:{},style:{},setAttribute(){}});
 const quick=control(),top=control(),quickButton=control(),topButton=control(),quickState=control();
 topButton.closest=()=>top;
 const window=new EventTarget(),document=new EventTarget();
 document.getElementById=()=>topButton;
 const headers={Authorization:'synthetic'};
 let finish;
 const calls=[];
 const view={
  approveChatGPT:()=>{calls.push('enable');return new Promise(resolve=>{finish=resolve})},
  checkChatGPT:async()=>{calls.push('status');return {enabled:false}}
 };
 const ctx={window,document,quick,quickState,quickButton,create:control,ownerHeaders:headers,ownerReady:true,
  loadBrowser:async()=>view,verifiedOwnerHeaders:async()=>headers};
 const start=ai.indexOf(" const topButton=document.getElementById('bubblesChatGPTTopAccess')");
 const end=ai.indexOf('\n}\ndocument.body.append(launcher,panel);',start);
 assert.ok(start>0&&end>start);
 const grant=vm.runInNewContext(ai.slice(start,end)+'\ngrantBridge',ctx);
 await tick();
 const pending=grant();
 await tick();
 ctx.ownerReady=false;
 window.dispatchEvent(new Event('bubbles:owner-lost'));
 assert.equal(top.hidden,true);
 ctx.ownerReady=true;
 window.dispatchEvent(new Event('bubbles:owner-ready'));
 await tick();
 finish({enabled:true,expiresAt:Date.now()+60000});
 await pending;await tick();
 assert.deepEqual(calls,['status','enable','status']);
 assert.equal(topButton.dataset.connected,'false');
 assert.equal(topButton.disabled,false);
 assert.equal(top.hidden,false);
 assert.match(quickState.textContent,/access is off/);
});

test('legacy Brain clients resume after verification without reviving retired headers',async()=>{
 let serial=0;
 const f=fixture({saved:true,reply:()=>Response.json({
  ok:true,token:'rb_'+String(++serial).repeat(64),expiresAt:Date.now()+60000
 })});
 const legacy=await f.gate.ready;
 const first=f.gate.currentHeaders();
 assert.ok(first.Authorization);
 assert.equal(legacy.Authorization,first.Authorization);
 f.document.dispatchEvent(new Event('starquest:auth-changed'));
 assert.equal(legacy.Authorization,'');
 assert.equal(first.Authorization,'');
 await tick();
 assert.equal(first.Authorization,'');
 assert.equal({...legacy}.Authorization,'Bearer rb_'+'2'.repeat(64));
 assert.equal(legacy.Authorization,f.gate.currentHeaders().Authorization);
});
