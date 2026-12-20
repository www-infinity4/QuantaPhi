const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const js=fs.readFileSync('wallet-runtime.js','utf8');
const start=js.indexOf('  let cloudStarState=null;');
const end=js.indexOf('  let cloudBalances={};',start);
assert.ok(start>0&&end>start,'extract deployed StarQuest wallet refresh');
const implementation=js.slice(start,end);
const token='sq_'+'b'.repeat(40);
function harness(username='device_example',remoteName=username,hasLocalToken=false,maskedKey=username,cloudOverrides={}){
 const messages=[],calls=[];
 const session={key:maskedKey,username};
 const profile={tokens:47,pendingShareCredits:9,shareCount:100,ledger:[]};
 const state={username:remoteName,starCoins:49,pendingShareCredits:5,shareCount:120,ledger:[],...cloudOverrides};
 const ctx={
   console,Date,Number,String,Map,Array,AbortSignal:{timeout:()=>undefined},
   document:{querySelectorAll:()=>[{set textContent(v){messages.push(v)},dataset:{}}]},
   window:{QuantaCloudConnection:{resolveDeviceToken:async()=>token},QuantaStarCoinCloud:null},
   read:(key,fallback)=>key==='starquest_session'?session:key==='starquest_users'?{[maskedKey]:{username}}:fallback,
   WALLET_SESSION_KEY:'starquest_session', WALLET_USERS_KEY:'starquest_users',
   walletStore:()=>({profile,save:next=>Object.assign(profile,next)}),
   normalizeWallet:next=>next,
   starQuestDeviceToken:()=>hasLocalToken?token:'',
   fetch:async(url,opts)=>{
     calls.push({url,token:opts.headers.authorization});
     return{ok:true,status:200,json:async()=>({ok:true,state})};
   },
   refreshWalletUI:()=>{}
 };
 vm.createContext(ctx);
 vm.runInContext("const STARQUEST_ENDPOINT='https://starquest-ledger.marvaseater.workers.dev';\n"+implementation+"\nglobalThis.api={refreshStarCoinCloud,refreshWalletOnOpen};",ctx);
 return{profile,calls,messages,api:ctx.api};
}
test('opening a stale wallet can retrieve the enrolled StarQuest balance after token recovery',async()=>{
 const h=harness();
 const result=await h.api.refreshStarCoinCloud();
 assert.equal(result.starCoins,49);
 assert.equal(result.pendingShareCredits,5);
 assert.equal(h.profile.tokens,49);
 assert.equal(h.profile.pendingShareCredits,5);
 assert.equal(h.calls.length,1);
 assert.equal(h.calls[0].token,'Bearer '+token);
 assert.match(h.messages.at(-1),/^StarQuest confirmed/);
});
test('a different authenticated identity never overwrites the displayed wallet',async()=>{
 const h=harness('device_example','device_other');
 const result=await h.api.refreshStarCoinCloud();
 assert.equal(result,null);
 assert.equal(h.profile.tokens,47);
 assert.equal(h.profile.pendingShareCredits,9);
 assert.match(h.messages.at(-1),/Cached balance/);
});
test('incomplete StarQuest reply never changes a cached positive wallet into zero',async()=>{
 for(const state of [{starCoins:undefined},{starCoins:null},{pendingShareCredits:undefined},{shareCount:undefined},{username:''},{starCoins:-1},{pendingShareCredits:100}]){
  const h=harness('device_example','device_example',false,'device_example',state);
  const result=await h.api.refreshStarCoinCloud();
  assert.equal(result,null);
  assert.equal(h.profile.tokens,47);
  assert.equal(h.profile.pendingShareCredits,9);
  assert.match(h.messages.at(-1),/Cached balance/);
 }
});
test('both popup opening handlers recheck the server rather than repaint the cache',()=>{
 assert.match(js,/if\(!prebuiltPanel\.hidden\)refreshWalletOnOpen\(\)/);
 assert.match(js,/if\(!panel\.hidden\)refreshWalletOnOpen\(\)/);
 assert.match(js,/await window\.QuantaStarCoinCloud\?\.reconcile\?\.\(\)/);
 const html=fs.readFileSync('index.html','utf8');
 assert.match(html,/wallet-runtime\.js\?v=20261203-engineering-assets1/);
});

test('masked wallet IDs can share one authenticated StarQuest username without rejecting their balance',async()=>{
 const h=harness('device_example','device_example',false,'masked-wallet-revolver-001');
 const result=await h.api.refreshStarCoinCloud();
 assert.equal(result.starCoins,49);
 assert.equal(h.profile.tokens,49);
 assert.equal(h.calls.length,1);
});

test('the existing homepage wallet renders both verified engineering assets and never a fake zero',()=>{
 const start=js.indexOf('  function engineeringAssetValues(');
 const end=js.indexOf('  let engineeringAssetRead=',start);
 assert.ok(start>=0&&end>start);
 const values=vm.runInNewContext(js.slice(start,end)+'\nengineeringAssetValues');
 const testCases=[
  [{ok:true,user:{id:'owner-id',username:'owner'},gits:{available:true,balance:123},bubbleBits:{available:true,credited:8}},'owner',123,8],
  [{ok:true,user:{id:'owner-id',username:'owner'},gits:{available:true,balance:0},bubbleBits:{available:true,credited:0}},'owner',0,0],
  [{ok:true,user:{id:'owner-id',username:'owner'},gits:{available:false,balance:99},bubbleBits:{available:false,credited:99}},'owner',null,null],
  [{ok:true,user:{id:'owner-id',username:'other'},gits:{available:true,balance:123},bubbleBits:{available:true,credited:8}},'owner',null,null],
  [{ok:true,user:{id:'owner-id',username:'owner'},gits:{available:true,balance:'123'},bubbleBits:{available:true,credited:-1}},'owner',null,null],
  [{ok:false,user:{id:'owner-id',username:'owner'},gits:{available:true,balance:123}},'owner',null,null]
 ];
 for(const [data,account,gits,bits] of testCases){const out=values(data,account);assert.equal(out.gits,gits);assert.equal(out.bits,bits)}
 assert.match(js,/data-control-phi-wallet-gits/);
 assert.match(js,/data-control-phi-wallet-bubble-bits/);
 assert.match(js,/bubbles:bit-credit/);
});

test('engineering balances work without AbortSignal.timeout and discard changed-account responses',async()=>{
 const start=js.indexOf('  async function refreshEngineeringAssets()');
 const end=js.indexOf('  async function refreshCloudBalances()',start);
 assert.ok(start>=0&&end>start);
 let identity='["masked-a","owner"]',resolve,requests=0,cleared=0;
 const scope={engineeringAssetRead:0,engineeringAssets:null,engineeringIdentity:()=>identity,renderEngineeringAssets:()=>{},engineeringAssetValues:()=>({gits:123,bits:8}),UNIFIED_WALLET_ENDPOINT:'https://wallet.example',AbortController,AbortSignal:{},setTimeout:()=>1,clearTimeout:()=>{cleared++},phiCloudFetch:async()=>{requests++;return new Promise(r=>{resolve=r})}};
 vm.createContext(scope);
 vm.runInContext(js.slice(start,end)+'\nthis.refresh=refreshEngineeringAssets;',scope);
 const first=scope.refresh();
 assert.equal(requests,1);
 identity='["masked-b","other"]';
 resolve({ok:true,json:async()=>({ok:true})});
 await first;
 assert.equal(scope.engineeringAssets,null);
 const second=scope.refresh();
 resolve({ok:true,json:async()=>({ok:true})});
 await second;
 assert.equal(scope.engineeringAssets.gits,123);
 assert.equal(cleared,2);
 assert.match(js,/if\(\[WALLET_USERS_KEY,WALLET_SESSION_KEY\]\.includes\(event.key\)\|\|event.key===null\)void refreshEngineeringAssets\(\)/);
});

test('homepage wallet source is byte-stable under the existing site route rewrite',()=>{
 const edge=fs.readFileSync('workers/quantaphi-site/worker.js','utf8');
 const a=edge.indexOf('const CANONICAL_ORIGIN'),b=edge.indexOf('const RAW_TYPES',a);
 const c=edge.indexOf('function rewriteSuiteText('),d=edge.indexOf('// Social crawlers do not execute',c);
 assert.ok(a>=0&&b>a&&c>b&&d>c);
 const rewrite=vm.runInNewContext(edge.slice(a,b)+edge.slice(c,d)+'\nrewriteSuiteText');
 assert.equal(rewrite(js)===js,true,'wallet JavaScript must survive public route rewriting byte-for-byte');
});
test('tracking links retain the same already-tracked URL regardless of News-Phi path casing',()=>{
 const a=js.indexOf('  function buildTrackingUrl('),b=js.indexOf('  function recordActivity(',a);
 assert.ok(a>=0&&b>a);
 const NEWS_URL='https://www-infinity4.github.io/News-Phi/';
 const track=vm.runInNewContext(js.slice(a,b)+'\nbuildTrackingUrl',{NEWS_URL,URL,URLSearchParams,location:{href:NEWS_URL},clean:v=>String(v||''),searchTerms:()=>''});
 for(const path of ['News-Phi','news-phi']){
  const url='https://www-infinity4.github.io/'+path+'/?phiTrack=1';
  assert.equal(track({url,title:'example'},'new-id'),url);
 }
});
