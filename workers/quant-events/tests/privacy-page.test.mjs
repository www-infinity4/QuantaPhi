import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import site from '../../quantaphi-site/worker.js';

const root=new URL('../../../',import.meta.url);
const page=readFileSync(new URL('quant-events-privacy.html',root),'utf8');
const script=readFileSync(new URL('quant-events-privacy.mjs',root),'utf8');
const policy=readFileSync(new URL('privacy.html',root),'utf8');
const accounts=readFileSync(new URL('bubbles-accounts.html',root),'utf8');

test('privacy page has explicit, initially disabled opt-in and revocation controls',()=>{
  assert.match(page,/id="analytics-consent"[^>]+disabled/);
  assert.match(page,/id="save-consent"[^>]+disabled/);
  assert.match(page,/id="revoke-consent"[^>]+disabled/);
  assert.match(page,/id="status" role="status"/);
  assert.match(page,/Location collection stays off/);
  assert.match(page,/existing Google Analytics, AdSense/);
  assert.match(script,/resolveConnectorWalletToken/);
  assert.match(script,/if\(!checkbox.checked\|\|!available\|\|enabled\)return/);
  assert.match(script,/action:'grant',opt_in:true,policy_version:'v1'/);
  assert.match(script,/action:'revoke'/);
  assert.match(script,/apply\(\);/);
  assert.match(policy,/quant-events-privacy\.html/);
  assert.match(accounts,/quant-events-privacy\.html/);
});
test('consent preferences route fails closed by default and remains separate from event collection',async()=>{
  const request=new Request('https://quantaphi.org/api/quant-events/consent',{
    method:'GET',headers:{Origin:'https://quantaphi.org'}
  });
  const disabled=await site.fetch(request,{
    EVENTS_BRIDGE:{async fetch(){throw Error('should not be called');}}
  },{});
  assert.equal(disabled.status,503);
  assert.equal((await disabled.json()).error,'consent_management_disabled');

  let calls=0;
  const enabled=await site.fetch(request,{
    EVENT_CONSENT_MANAGEMENT_ENABLED:'true',
    EVENTS_BRIDGE:{async fetch(req){calls++;assert.equal(req.url,request.url);
      return Response.json({enabled:false,policyVersion:'v1',location:false});}}
  },{});
  assert.equal(enabled.status,200);
  assert.equal(calls,1);
  assert.equal((await enabled.json()).enabled,false);
});

test('paginated export pins the Wallet and aborts a download if the selection changes',async()=>{
  const original={window:globalThis.window,document:globalThis.document,fetch:globalThis.fetch,
    setTimeout:globalThis.setTimeout,createObjectURL:URL.createObjectURL,revokeObjectURL:URL.revokeObjectURL};
  const listeners=new Map(),elements=new Map(),requests=[],downloads=[];
  const tokenA='sq_'+'a'.repeat(40),tokenB='sq_'+'b'.repeat(40);
  let selected=tokenA,mode='during-second';
  for(const id of ['status','analytics-consent','save-consent','revoke-consent','refresh-consent',
    'export-events','erase-events','confirm-erasure','data-status']){
    elements.set(id,{textContent:'',checked:false,disabled:false,
      addEventListener(type,fn){this[type]=fn;}});
  }
  globalThis.window={addEventListener(type,fn){listeners.set(type,fn);},
    removeEventListener(type,fn){if(listeners.get(type)===fn)listeners.delete(type);}};
  globalThis.document={getElementById:id=>elements.get(id),body:{appendChild(){}},
    addEventListener(type,fn){listeners.set(type,fn);},
    removeEventListener(type,fn){if(listeners.get(type)===fn)listeners.delete(type);},
    createElement(){return {click(){downloads.push(true);},remove(){}};}};
  globalThis.__privacyTest={resolveConnectorWalletToken:async()=>selected};
  globalThis.fetch=async (url,options)=>{
    if(url==='/api/quant-events/consent')return Response.json({enabled:false,policyVersion:'v1',location:false});
    requests.push(options.headers.Authorization);
    if((mode==='during-first'&&requests.length===1)||(mode==='during-second'&&requests.length===2)||
       (mode==='transient'&&requests.length===2)){
      selected=tokenB;
      listeners.get('storage')?.({key:'starquest_session'});
      if(mode==='transient')selected=tokenA;
    }
    if(requests.length%2===1)return Response.json({events:[{id:'account-a-1'}],nextCursor:'1.account-a-1'});
    return Response.json({events:[{id:mode==='during-second'?'account-b-2':'account-a-2'}],nextCursor:null});
  };
  URL.createObjectURL=()=>{downloads.push('blob');return 'blob:test';};
  URL.revokeObjectURL=()=>{};
  globalThis.setTimeout=(fn,ms)=>ms===60000?null:original.setTimeout(fn,ms);
  try{
    const source=script.replace(/^import .+;\n/,"const {resolveConnectorWalletToken}=globalThis.__privacyTest;\n");
    await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
    await elements.get('export-events').click();
    assert.deepEqual(requests,['Bearer '+tokenA,'Bearer '+tokenA]);
    assert.deepEqual(downloads,[]);
    assert.match(elements.get('data-status').textContent,/Wallet.*changed/i);
    selected=tokenA;mode='during-first';requests.length=0;
    await elements.get('export-events').click();
    assert.deepEqual(requests,['Bearer '+tokenA]);
    assert.deepEqual(downloads,[]);
    selected=tokenA;mode='transient';requests.length=0;
    await elements.get('export-events').click();
    assert.deepEqual(requests,['Bearer '+tokenA,'Bearer '+tokenA]);
    assert.deepEqual(downloads,[]);
    selected=tokenA;mode='unchanged';requests.length=0;
    await elements.get('export-events').click();
    assert.deepEqual(requests,['Bearer '+tokenA,'Bearer '+tokenA]);
    assert.deepEqual(downloads,['blob',true]);
  }finally{
    Object.assign(globalThis,{window:original.window,document:original.document,fetch:original.fetch,setTimeout:original.setTimeout});
    delete globalThis.__privacyTest;
    URL.createObjectURL=original.createObjectURL;
    URL.revokeObjectURL=original.revokeObjectURL;
  }
});
