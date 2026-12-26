/* Robot Brain owner gate.
 * Prefer the verified Unified Wallet identity. A wallet balance, displayed
 * username or browser flag is never owner proof: the Brain clock verifies the
 * device token using its private wallet binding, then matches the already
 * bound owner wallet before issuing a short-lived session.
 * Existing owner keys remain a recovery option, not a login requirement.
 */
(function(){
'use strict';
const KEY='infinity-work-ticket-owner-v1';
const HEALTH='https://infinity-brain-clock.marvaseater.workers.dev/health';
const SESSION='https://infinity-brain-clock.marvaseater.workers.dev/owner/session';
const RETRY_MS=[5000,15000,30000,60000,120000];

// Android 12 can run a WebView without AbortSignal.timeout. Build the
// timeout from AbortController so verification still reaches the server.
async function boundedOwnerWait(task,ms=10000){
 let timer;
 try{
  return await Promise.race([Promise.resolve().then(task),new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(Error('owner_check_timeout')),ms);
  })]);
 }finally{clearTimeout(timer)}
}
async function ownerFetch(url,options={},timeoutMs=12000){
 const controller=new AbortController();
 let timer;
 try{
  return await Promise.race([fetch(url,{...options,signal:controller.signal}),new Promise((_,reject)=>{
   timer=setTimeout(()=>{controller.abort();reject(Error('owner_check_timeout'));},timeoutMs);
  })]);
 }finally{clearTimeout(timer)}
}

function openInbox(){
 return new Promise((resolve,reject)=>{
  try{const r=indexedDB.open('quantaphi-robot-inbox',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('settings'))r.result.createObjectStore('settings')};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Inbox storage blocked'))}
  catch(e){reject(e)}
 });
}
async function inbox(value){
 const db=await openInbox();
 try{
  return await new Promise((resolve,reject)=>{
   const t=db.transaction('settings',value===undefined?'readonly':'readwrite'),store=t.objectStore('settings');
   const r=value===undefined?store.get(KEY):value===null?store.delete(KEY):store.put(value,KEY);
   let result;r.onsuccess=()=>{result=r.result};t.oncomplete=()=>resolve(result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||Error('Inbox write aborted'));
  });
 }finally{db.close()}
}
async function readToken(){
 let token='';
 try{token=String(await inbox()||'')}catch{}
 if(!token)try{token=sessionStorage.getItem(KEY)||''}catch{}
 if(!token)try{token=localStorage.getItem(KEY)||''}catch{}
 return token.trim();
}
async function saveToken(token){
 let saved=false;
 try{await inbox(token);saved=true}catch{}
 try{localStorage.setItem(KEY,token);saved=true}catch{}
 if(!saved)try{sessionStorage.setItem(KEY,token)}catch{}
}
async function forgetToken(){
 try{await inbox(null)}catch{}
 try{localStorage.removeItem(KEY)}catch{}
 try{sessionStorage.removeItem(KEY)}catch{}
}
const validToken=token=>typeof token==='string'&&token.length>=16&&token.length<=512&&/^[\x21-\x7e]+$/.test(token);
async function verify(token){
 if(!validToken(token))return {state:'rejected'};
 const headers={Authorization:'Bearer '+token};
 try{
  const r=await ownerFetch(HEALTH,{headers,cache:'no-store'});
  if(r.ok)return {state:'verified',headers};
  if(!(r.status===404||r.status===401||r.status===403))return {state:'unreachable'};
 }catch{return {state:'unreachable'}}
 // Recovery keys are checked first; a 64-hex recovery key is not mistaken for
 // an unused pairing code. Redemption consumes the short-lived code once.
 if(!/^[a-f0-9]{64}$/.test(token))return {state:'rejected'};
 try{
  const r=await ownerFetch('https://infinity-brain-clock.marvaseater.workers.dev/owner/pair/redeem',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:token})});
  const result=await boundedOwnerWait(()=>r.json());
  if(!r.ok||!result.ok||!/^rd_[a-f0-9]{64}$/.test(result.token||''))return {state:r.status>=500?'unreachable':'rejected'};
  return {state:'verified',headers:{Authorization:'Bearer '+result.token},pairedToken:result.token};
 }catch{return {state:'unreachable'}}
}
const check={bridge:'pending',credential:'pending',server:'pending',reason:'checking'};
async function walletIdentity(){
 try{
  const bridge=window.QuantaCloudConnection;
  // A selected device proof can go straight to Brain while the optional
  // cross-site wallet link is still waiting for storage access.
  if(bridge?.ready&&bridge.hasCredential?.()!==true)await boundedOwnerWait(()=>bridge.ready,10000);
  check.bridge=bridge?'ready':'missing';
  let token=bridge?.resolveDeviceToken?await boundedOwnerWait(()=>bridge.resolveDeviceToken(),10000):'';
  if(!token){try{token=new window.InfinityCloudWallet({appName:document.title}).token()}catch{}}
  check.credential=/^sq_[A-Za-z0-9_-]{32,}$/.test(token||'')?'present':'missing';
  if(check.credential!=='present'){check.server='not-checked';check.reason='no-wallet';return {state:'no-wallet'};}
  // A device credential is presented only to this first-party Brain endpoint.
  // The server confirms the session against the private Unified Wallet service.
  const response=await ownerFetch(SESSION,{method:'POST',headers:{Authorization:'Bearer '+token},cache:'no-store'},15000);
  if(response.status===404||response.status===401||response.status===403){
   let reason='';
   try{reason=(await boundedOwnerWait(()=>response.json(),2500))?.error}catch{}
   check.server='rejected';
   check.reason=reason==='wallet_connection_required'?'wallet-proof-required':
    reason==='wallet_not_verified'?'wallet-not-verified':'wallet-not-linked';
   return {state:'not-linked'};
  }
  if(!response.ok){
   check.server='unreachable';check.reason='brain-response-'+response.status;return {state:'unreachable'};
  }
  const body=await boundedOwnerWait(()=>response.json(),10000);
  if(!body?.ok||!/^rb_[a-f0-9]{64}$/.test(body.token||'')||!Number.isFinite(body.expiresAt)||body.expiresAt<=Date.now()){
   check.server='unreachable';check.reason='invalid-brain-session';return {state:'unreachable'};
  }
  check.server='verified';check.reason='verified';
  return {state:'verified',headers:{Authorization:'Bearer '+body.token},expiresAt:Number(body.expiresAt)};
 }catch(error){check.server='unreachable';check.reason=error?.message==='owner_check_timeout'?'timeout':'service-error';return {state:'unreachable'}}
}
let resolveReady;
const ready=new Promise(resolve=>{resolveReady=resolve});
window.QuantaBrainOwner={ready,verify,walletIdentity,
 currentHeaders:()=>{
  if(verifiedSource==='wallet'&&Date.now()>=walletExpiry)expireWallet();
  return verifiedHeaders&&host?.dataset?.state==='verified'?verifiedHeaders:null;
 },
 diagnostics:()=>({
 bridge:check.bridge,credential:check.credential,server:check.server,reason:check.reason,
 owner:typeof document!=='undefined'&&document.getElementById?.('robotBrainOwner')?.dataset?.state==='verified'?'verified':'not-verified'
})};

if(typeof document==='undefined')return;
const host=document.getElementById('robotBrainOwner');
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
let retryPending=false,walletRevision=0,renewRevision=0,walletExpiry=0,expiryTimer=null;
let busy=false,pairingInFlight=false,retryTimer=null,renewTimer=null,verifiedHeaders=null,verifiedSource='';
const later=(fn,ms)=>{clearTimeout(retryTimer);retryTimer=setTimeout(fn,ms)};

function expireWallet(){
 if(verifiedSource!=='wallet')return;
 lockWallet();
 void retryWallet();
}
function scheduleWallet(expiresAt){
 walletExpiry=expiresAt;
 clearTimeout(renewTimer);clearTimeout(expiryTimer);
 const remaining=expiresAt-Date.now();
 renewTimer=setTimeout(renewWallet,Math.max(10000,Math.min(15*60*1000,remaining-60000)));
 expiryTimer=setTimeout(expireWallet,Math.max(0,remaining));
}
async function renewWallet(){
 if(verifiedSource!=='wallet')return;
 const revision=++renewRevision;
 const headers=verifiedHeaders;
 const result=await walletIdentity();
 if(revision!==renewRevision||verifiedSource!=='wallet'||headers!==verifiedHeaders)return;
 if(result.state==='verified'){
  // Mutate the same header object captured by the two Brain components.
  verifiedHeaders.Authorization=result.headers.Authorization;
  scheduleWallet(result.expiresAt);
 }else if(result.state==='no-wallet'||result.state==='not-linked'){
  // Lock owner-only operations without reloading and destroying the live chat.
  // A missing/rejected wallet is not evidence that Cloudflare OAuth expired.
  lockWallet();
  form(result.state==='no-wallet'?
   'Your wallet session is unavailable. Bubbles chat remains open; reconnect the existing wallet for owner-only work.':
   'The Brain could not verify this wallet as its owner. Owner tools are paused; your chat is preserved.');
  later(()=>start(),30000);
 }else{
  clearTimeout(renewTimer);renewTimer=setTimeout(renewWallet,30000);
 }
}
function lockWallet(){
 if(verifiedSource!=='wallet')return;
 ++renewRevision;
 clearTimeout(renewTimer);clearTimeout(expiryTimer);
 // Clear the same object captured by the existing Brain clients.
 verifiedHeaders.Authorization='';
 verifiedHeaders=null;verifiedSource='';walletExpiry=0;
 host.dataset.state='locked';
 window.dispatchEvent?.(new Event('bubbles:owner-lost'));
}
function unlocked(headers,token,source,expiresAt){
 clearTimeout(retryTimer);
 host.dataset.state='verified';verifiedHeaders=headers;verifiedSource=source;
 const bar=node('div','','rbo-bar');
 const label=node('span',source==='wallet'?'🤖 Robot Brain unlocked with your verified Unified Wallet.':'🤖 Owner session connected on this device. Bubbles can sync your shared conversation.');
 bar.append(label);
 if(source==='key'&&!/^rd_/.test(token||'')){
  const copy=node('button','Copy owner key');copy.type='button';
  const lock=node('button','Lock on this device');lock.type='button';
  const status=node('small','');status.setAttribute('role','status');
  copy.addEventListener('click',async()=>{
   try{await navigator.clipboard.writeText(token);status.textContent='Owner key copied. Keep it private.'}
   catch{status.textContent='Clipboard is blocked in this browser.'}
  });
  lock.addEventListener('click',async()=>{await forgetToken();location.reload()});
  bar.append(copy,lock,status);
 }
 host.replaceChildren(bar);
 if(source==='wallet')scheduleWallet(expiresAt);
 // Two legacy Brain components retain the first ready result. Expose only
 // the current verified wallet proof there, never revive a retired snapshot.
 resolveReady(source==='wallet'?Object.freeze({
  get Authorization(){
   return verifiedSource==='wallet'&&Date.now()<walletExpiry?verifiedHeaders?.Authorization||'':'';
  }
 }):headers);
 window.dispatchEvent?.(new Event('bubbles:owner-restored'));
}
// The Android WebView cannot silently inherit Chrome's authenticated cookies.
// Let its first-party chat redeem an explicitly supplied, short-lived owner
// pairing code without showing the separate desktop owner panel.
window.QuantaBrainOwner.connectWithCode=async function(raw){
 const code=String(raw||'').trim();
 if(!validToken(code))return {state:'rejected'};
 if(verifiedHeaders)return {state:'verified'};
 if(pairingInFlight)return {state:'busy'};
 pairingInFlight=true;
 try{
  const result=await verify(code);
  if(result.state!=='verified')return {state:result.state};
  const credential=result.pairedToken||code;
  await saveToken(credential);
  unlocked(result.headers,credential,'key');
  return {state:'verified'};
 }finally{pairingInFlight=false}
};
function form(message){
 if(host.dataset.state==='verified')return;
 host.dataset.state='locked';
 const details=node('details','','rbo-gate');
 const summary=node('summary','🔒 Robot Brain · owner access');
 const intro=node('p','Robot Brain checks your existing Unified Wallet automatically. If Chrome cleared this device connection, recover your existing cloud account; your saved tokens and Brain ownership must not be reset.');
 const label=node('label','Owner pairing code or recovery key');label.htmlFor='robotBrainOwnerKey';
 const input=node('input');input.id='robotBrainOwnerKey';input.type='password';input.autocomplete='current-password';input.spellcheck=false;input.maxLength=512;
 const button=node('button','Connect owner session');button.type='button';
 const status=node('p',message||'');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 if(message)details.open=true;
 async function submit(){
  const token=input.value.trim();
  if(!validToken(token)){status.textContent='That does not look like an existing owner key.';return}
  button.disabled=true;status.textContent='Checking the existing key with Brain…';
  const result=await verify(token);
  button.disabled=false;
  if(result.state==='verified'){const credential=result.pairedToken||token;await saveToken(credential);input.value='';unlocked(result.headers,credential,'key');return}
  status.textContent=result.state==='rejected'?'Brain did not accept this key.':'Brain cannot be reached right now. Please retry.';
 }
 button.addEventListener('click',submit);
 input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();submit()}});
 details.append(summary,intro,label,input,button,status);
 const actions=node('div','','rbo-recovery-actions');
 const recover=node('a','Recover existing account — Cloudflare verification','rbo-recover');
 recover.href='/wallet-recovery.html?return=robot-brain&verify=1';
 recover.style.cssText='display:inline-block;text-align:center;background:#5e2795;color:#fff;padding:12px 16px;min-height:44px;box-sizing:border-box;border-radius:12px;font-weight:700;text-decoration:none';
 actions.append(recover);
 if(document.getElementById('bubblesChatGPTTopAccess')){
  recover.href='/wallet-recovery.html?signin=starquest&returnTo=/bubbles.html';
  recover.textContent='Sign in with your existing wallet';
  const retry=node('button','Check wallet again','rbo-recover');
  retry.type='button';
  retry.addEventListener('click',async()=>{
   retry.disabled=true;
   try{await retryWallet()}finally{retry.disabled=false}
  });
  actions.prepend(retry);
 }
 const explanation=node('p','Your existing wallet is checked automatically when the page opens. If the browser credential was deleted, recover the original account; a native Bubbles APK may retain a previously verified wallet separately. No new wallet is created.');
 explanation.className='rbo-recovery-help';
 host.replaceChildren(actions,explanation,details);
}
async function start(attempt=0){
 if(!host||host.dataset.state==='verified'||busy)return;
 busy=true;
 clearTimeout(retryTimer);
 const revision=walletRevision;
 const superseded=()=>revision!==walletRevision||host.dataset.state==='verified';
 try{
  const wallet=await walletIdentity();
  if(superseded())return;
  if(wallet.state==='verified'){unlocked(wallet.headers,null,'wallet',wallet.expiresAt);return}
  const token=await readToken();
  if(superseded())return;
  if(token){
   const existing=await verify(token);
   if(superseded())return;
   if(existing.state==='verified'){unlocked(existing.headers,token,'key');return}
   if(existing.state==='unreachable'&&wallet.state!=='not-linked'){const wait=RETRY_MS[Math.min(attempt,RETRY_MS.length-1)];form('Brain is temporarily unreachable. Retrying automatically.');later(()=>start(attempt+1),wait);return}
  }
  if(wallet.state==='not-linked'&&check.reason==='wallet-proof-required')form('Brain did not receive a usable wallet sign-in. Reconnect your existing wallet and check again.');
  else if(wallet.state==='not-linked'&&check.reason==='wallet-not-verified')form('The wallet service could not verify this device. Sign in again with the existing account.');
  else if(wallet.state==='not-linked')form('Your Unified Wallet was recognized, but has not yet been securely linked as Robot Brain\'s owner account. Nothing has been unlocked for another wallet.');
  else if(wallet.state==='no-wallet')form('Connect your existing Unified Wallet on QuantaPhi; Robot Brain will check it automatically.');
  else{
   const wait=RETRY_MS[Math.min(attempt,RETRY_MS.length-1)];
   form('Wallet verification is temporarily unavailable. Retrying automatically.');
   later(()=>start(attempt+1),wait);
  }
 }finally{
  busy=false;
  if(retryPending){retryPending=false;void start()}
 }
}
function retryWallet(){
 if(!host||host.dataset.state==='verified')return;
 if(busy){retryPending=true;return}
 return start();
}
function walletChanged(){
 ++walletRevision;
 lockWallet();
 return retryWallet();
}
if(host){
 window.QuantaBrainOwner.retryWallet=retryWallet;
 window.QuantaBrainOwner.recheckWallet=walletChanged;
 start();
 document.addEventListener('starquest:ledger-connected',retryWallet);
 document.addEventListener('starquest:auth-changed',walletChanged);
 window.addEventListener('infinity:wallet-state',retryWallet);
 window.addEventListener('storage',event=>{
  if(event.key===null||event.key==='starquest_session'||event.key?.startsWith('starquest_ledger_device_v1:'))void walletChanged();
 });
 const resume=()=>verifiedSource==='wallet'?renewWallet():retryWallet();
 window.addEventListener('pageshow',event=>{if(event.persisted)void resume()});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void resume()});
}else readToken().then(verify).then(r=>{if(r.state==='verified')resolveReady(r.headers)});
})();
