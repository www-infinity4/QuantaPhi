import {maskedWalletId} from './value-privacy.mjs';
import {payBotWork} from './bot-work-credit.mjs';
import {creditBubbleBit,readBubbleBits} from './bubble-bit-credit.mjs';
import {readGitAsset,readGitSerialReceipts,readGptCoinAsset,importGptCoin} from './engineering-assets.mjs';
import {readProductionGits,syncProductionCredits} from './production-credit.mjs';
import {redeemParticipationVoucher} from './customer-bit-credit.mjs';
import {globalUserIdentity} from './device-number-core.mjs';
const CLIENT_SCRIPT = "(function(global){\n'use strict';\nconst ENDPOINT='https://unified-wallet.marvaseater.workers.dev';\nconst DEVICE_PREFIX='starquest_ledger_device_v1:';\nconst read=(key,fallback=null)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};\nfunction storedToken(key){const raw=localStorage.getItem(key)||'';if(/^sq_[A-Za-z0-9_-]{32,}$/.test(raw))return raw;const value=read(key,null);return /^sq_[A-Za-z0-9_-]{32,}$/.test(value?.deviceToken||'')?value.deviceToken:''}\nfunction findDeviceToken(){const session=read('starquest_session',null),username=String(session?.username||session?.key||'').toLowerCase(),exact=username&&storedToken(DEVICE_PREFIX+username);if(exact)return exact;for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i)||'';if(!key.startsWith(DEVICE_PREFIX))continue;const token=storedToken(key);if(token)return token}return ''}\nclass InfinityUnifiedWallet{\n constructor(options={}){this.endpoint=options.endpoint||ENDPOINT;this.appName=options.appName||document.title||location.hostname;this.state=null;this.listeners=new Set()}\n token(){const token=findDeviceToken();if(!/^sq_[A-Za-z0-9_-]{32,}$/.test(token))throw new Error('Connect the same StarQuest account before using the unified wallet.');return token}\n async request(path,options={}){const response=await fetch(this.endpoint+path,{...options,headers:{'content-type':'application/json','authorization':'Bearer '+this.token(),...(options.headers||{})}});const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||'unified_wallet_request_failed');return result}\n async connect(){return this.refresh()}\n async refresh(){this.state=await this.request('/v1/wallet/state',{cache:'no-store'});this.listeners.forEach(fn=>fn(this.state));global.dispatchEvent(new CustomEvent('infinity:wallet-state',{detail:this.state}));return this.state}\n async importLegacy({importKey='browser-v1',balances={},tokens=[]}={}){const result=await this.request('/v1/wallet/import',{method:'POST',body:JSON.stringify({importKey,source:this.appName,balances,tokens})});await this.refresh();return result}\n async mintToken(type,data,idempotencyKey){const result=await this.request('/v1/tokens/mint',{method:'POST',body:JSON.stringify({type,data,idempotencyKey,source:this.appName})});await this.refresh();return result}\n async spendInfinity(amount,referenceId,idempotencyKey,metadata={}){const result=await this.request('/v1/wallet/spend',{method:'POST',body:JSON.stringify({asset:'INFINITY',amount,referenceId,idempotencyKey,metadata})});await this.refresh();return result}\n subscribe(listener){this.listeners.add(listener);if(this.state)listener(this.state);return()=>this.listeners.delete(listener)}\n}\nglobal.InfinityUnifiedWallet=InfinityUnifiedWallet;\n})(window);\n";
const ALLOWED_ORIGINS = new Set(['https://quantaphi.org','https://www.quantaphi.org','https://quantaphi.net','https://www.quantaphi.net','https://www-infinity4.github.io','http://localhost:8000','http://127.0.0.1:8000']);
const TOKEN_TYPES = new Set(['MUSIC_QUANT','LISTENING_QUANT','QUANT_DATA','INFINITY_SEARCH']);
const enc = new TextEncoder();
const clean = (value, max=200) => String(value ?? '').trim().slice(0,max);
const integer = (value, min=0, max=Number.MAX_SAFE_INTEGER) => Math.min(max,Math.max(min,Math.trunc(Number(value)||0)));
const cors = request => { const origin=request.headers.get('Origin')||''; return {'Access-Control-Allow-Origin':ALLOWED_ORIGINS.has(origin)?origin:'https://www-infinity4.github.io','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Max-Age':'86400','Vary':'Origin'} };
const json = (request,body,status=200) => Response.json(body,{status,headers:{...cors(request),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const digest = async value => [...new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(value)))].map(x=>x.toString(16).padStart(2,'0')).join('');
async function body(request){ if(!request.headers.get('content-type')?.includes('application/json')) throw Object.assign(new Error('json_required'),{status:415}); return request.json().catch(()=>{throw Object.assign(new Error('invalid_json'),{status:400})}) }
async function identity(request,env){
  const match=/^Bearer\s+(sq_[A-Za-z0-9_-]{32,})$/.exec(request.headers.get('Authorization')||'');
  if(!match) throw Object.assign(new Error('authorization_required'),{status:401});
  const tokenHash=await digest(match[1]);
  const account=await env.IDENTITY_DB.prepare('SELECT a.id,a.username,a.star_coins,a.pending_share_credits,a.share_count FROM accounts a JOIN account_devices d ON d.account_id=a.id WHERE d.token_hash=?1').bind(tokenHash).first();
  if(!account) throw Object.assign(new Error('invalid_device_token'),{status:401});
  return {...account,credentialHash:tokenHash};
}
async function ensureState(env,userId){ const now=Date.now(); await env.DB.prepare('INSERT OR IGNORE INTO unified_wallet_state(user_id,created_at,updated_at) VALUES(?1,?2,?2)').bind(userId,now).run(); return env.DB.prepare('SELECT * FROM unified_wallet_state WHERE user_id=?1').bind(userId).first() }
async function quantState(env,userId){
  const db=env.QUANT_DB||env.DB;
  if(!db) return {walletId:null,balance:0};
  const row=await db.prepare(`SELECT w.wallet_id,COALESCE(b.balance,0) balance FROM quant_wallets w LEFT JOIN quant_wallet_balances b ON b.wallet_id=w.wallet_id WHERE w.user_id=?1`).bind(userId).first();
  return {walletId:row?.wallet_id||null,balance:Number(row?.balance||0)};
}
async function tokenCounts(env,userId){ const result=await env.DB.prepare('SELECT token_type,COUNT(*) count FROM unified_token_records WHERE user_id=?1 GROUP BY token_type').bind(userId).all(); return Object.fromEntries(result.results.map(x=>[x.token_type,Number(x.count)])) }
async function musicState(env,userId){
  const row=await env.DB.prepare("SELECT COUNT(*) AS balance FROM music_quants m JOIN quant_wallets w ON w.wallet_id=m.owner_wallet_id WHERE w.user_id=?1 AND m.status='active'").bind(userId).first();
  return Number(row?.balance||0);
}
async function state(env,account){
  const [wallet,quant,music,tokens,events]=await Promise.all([ensureState(env,account.id),quantState(env,account.id),musicState(env,account.id),env.DB.prepare('SELECT token_id,token_type,source,data_json,provenance_hash,created_at FROM unified_token_records WHERE user_id=?1 ORDER BY created_at DESC LIMIT 500').bind(account.id).all(),env.DB.prepare('SELECT event_id,asset_code,event_type,amount,balance_after,reference_id,metadata_json,created_at FROM unified_wallet_events WHERE user_id=?1 ORDER BY created_at DESC LIMIT 500').bind(account.id).all()]);
  const musicBalance=Math.max(Number(wallet.music_quant_balance||0),music);
  const [git,bubbleBits,gptCoin,gits]=await Promise.all([
   readGitAsset(env,quant.walletId),readBubbleBits(env,account.id),
   readGptCoinAsset(env,account.id),readProductionGits(env,account.id)
  ]);
  bubbleBits.maskedWalletId = env.WALLET_MASK_SECRET
    ? await maskedWalletId(
        account.id,
        env.WALLET_MASK_SECRET
      ).catch(() => null)
    : null;

  const workAssets={GIT:git,BUBBLE_BIT:bubbleBits,GPT_COIN:gptCoin};
  const credits=Object.fromEntries(Object.entries(workAssets).filter(([,asset])=>asset.available).map(([code,asset])=>[code,asset.credited]));
  return {ok:true,user:{id:account.id,username:account.username,globalIdentity:await globalUserIdentity(account.id)},bubbleBits,gits,workAssets,
   balances:{...credits,...(gits.available?{GITS:gits.balance}:{}),STARCOIN:Number(account.star_coins||0)+Number(account.pending_share_credits||0)/10,QUANT:quant.balance,MUSIC_QUANT:musicBalance,INFINITY:Number(wallet.infinity_balance||0)},tokens:tokens.results.map(x=>({...x,data:JSON.parse(x.data_json)})),history:events.results.map(x=>({...x,metadata:JSON.parse(x.metadata_json)})),updatedAt:Number(wallet.updated_at||Date.now())};
}

/** Authenticated, read-only paging: old Infinity records survive browser data loss.
 * Cursor ordering stays stable when new mints arrive while a user reads history.
 * Never accept a userId or owner-supplied wallet ID from query parameters.
 */
async function gitSerialHistory(env,account,url){
 // Exact account device token is authenticated by identity() before this
 // entry point. Wallet ID comes ONLY from server-owned quant_wallets.
 const readInteger=(name,fallback,min,max)=>{
  const raw=url.searchParams.get(name);
  if(raw===null)return fallback;
  if(!/^[0-9]+$/.test(raw))throw Object.assign(Error(name==='limit'?'invalid_git_limit':'invalid_git_cursor'),{status:400});
  const value=Number(raw);
  if(!Number.isSafeInteger(value)||value<min||value>max)
   throw Object.assign(Error(name==='limit'?'invalid_git_limit':'invalid_git_cursor'),{status:400});
  return value;
 };
 const limit=readInteger('limit',20,1,100),beforeSerial=readInteger('beforeSerial',null,1,Number.MAX_SAFE_INTEGER);
 const {walletId}=await quantState(env,account.id);
 return {ok:true,asset:'GIT',...await readGitSerialReceipts(env,walletId,{limit,beforeSerial})};
}

async function infinityHistory(env,account,url){
  const kind=url.searchParams.get('kind')||'events';
  if(kind!=='events'&&kind!=='tokens')throw Object.assign(new Error('unsupported_history_kind'),{status:400});
  const rawLimit=Number(url.searchParams.get('limit')||100);
  const limit=Number.isInteger(rawLimit)?Math.max(1,Math.min(rawLimit,100)):100;
  const rawAt=url.searchParams.get('beforeAt'),rawId=url.searchParams.get('beforeId');
  if((rawAt===null)!==(rawId===null))throw Object.assign(new Error('invalid_history_cursor'),{status:400});
  const after=rawAt!==null;
  const beforeAt=Number(rawAt),beforeId=String(rawId||'');
  if(after&&(!Number.isSafeInteger(beforeAt)||beforeAt<=0||!/^[A-Za-z0-9:_-]{3,160}$/.test(beforeId)))
    throw Object.assign(new Error('invalid_history_cursor'),{status:400});
  const select=kind==='events'
    ? "SELECT event_id,asset_code,event_type,amount,balance_after,reference_id,metadata_json,created_at FROM unified_wallet_events WHERE user_id=?1 AND asset_code='INFINITY'"
    : "SELECT token_id,token_type,source,data_json,provenance_hash,created_at FROM unified_token_records WHERE user_id=?1 AND token_type='INFINITY_SEARCH'";
  const key=kind==='events'?'event_id':'token_id';
  const sql=select+(after?' AND (created_at<?2 OR (created_at=?2 AND '+key+'<?3))':'')+' ORDER BY created_at DESC,'+key+' DESC LIMIT ?'+(after?'4':'2');
  const stmt=env.DB.prepare(sql);
  const query=after?stmt.bind(account.id,beforeAt,beforeId,limit+1):stmt.bind(account.id,limit+1);
  const result=await query.all();
  const full=result.results||[],hasMore=full.length>limit,rows=full.slice(0,limit);
  const items=rows.map(row=>{
    const {metadata_json,data_json,...record}=row;
    try{if(kind==='events')return {...record,metadata:JSON.parse(metadata_json||'{}')};
        return {...record,data:JSON.parse(data_json||'{}')}}
    catch{return kind==='events'?{...record,metadata:{}}:{...record,data:{}}}
  });
  const last=rows[rows.length-1];
  return {ok:true,kind,items,next:hasMore&&last?{beforeAt:last.created_at,beforeId:last[key]}:null};
}


/**
 * One-time operator-issued restoration of a previously enrolled StarQuest
 * wallet. Cloudflare account administration inserts hashed, short-lived grant
 * rows directly into StarQuest D1; there is deliberately no public grant
 * creation route. The code is not derived from an IP, browser fingerprint,
 * username or displayed balance. Redemption enrolls a new device hash into
 * the EXISTING account without editing any balance or ledger event.
 */
/**
 * Verify the signed Access assertion: Workers execution context has no ctx.access
 * identity API. Never trust Cf-Access-Authenticated-User-Email by itself.
 * Fail closed when the JWT, audience, issuer, expiry, or RSA signature is wrong.
 */
async function verifiedAccessEmail(request,env,diagnostics={}){
  const reject=reason=>{diagnostics.reason=reason;return null};
  const issuer=String(env.RECOVERY_ACCESS_ISSUER||'').replace(/\/$/,'');
  if(!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer))return reject('configuration_missing');
  // A browser can send app- and parent-scoped cookies with the same name.
  // Validate every bounded candidate; an old cookie or assertion must not
  // hide a valid, independently signed session for this exact application.
  const cookies=String(request.headers.get('Cookie')||'').split(';')
    .map(x=>x.trim()).filter(x=>x.startsWith('CF_Authorization='))
    .map(x=>x.slice('CF_Authorization='.length));
  const candidates=[...new Set([request.headers.get('Cf-Access-Jwt-Assertion')||'',...cookies]
    .map(x=>x.trim()).filter(Boolean))].slice(0,4);
  if(!candidates.length)return reject('missing_session');
  let jwks=null,lastReason='invalid_session';
  const decode=v=>Uint8Array.from(atob(v.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-v.length%4)%4)),c=>c.charCodeAt(0));
  for(const assertion of candidates){
    try{
      if(assertion.length>8192||!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(assertion)){lastReason='invalid_session';continue}
      const parts=assertion.split('.');
      const header=JSON.parse(new TextDecoder().decode(decode(parts[0])));
      const claims=JSON.parse(new TextDecoder().decode(decode(parts[1])));
      if(header.alg!=='RS256'||!/^[A-Za-z0-9_-]{1,180}$/.test(header.kid||'')){lastReason='unsupported_signature';continue}
      const aud=Array.isArray(claims.aud)?claims.aud:[claims.aud];
      const now=Math.floor(Date.now()/1000);
      if(claims.iss!==issuer){lastReason='wrong_issuer';continue}
      if(!aud.includes(env.RECOVERY_ACCESS_AUD)){lastReason='wrong_application';continue}
      if(typeof claims.exp!=='number'||claims.exp<=now){lastReason='session_expired';continue}
      if((typeof claims.nbf==='number'&&claims.nbf>now+60)||(typeof claims.iat==='number'&&claims.iat>now+60)){lastReason='session_not_active';continue}
      if(typeof claims.email!=='string'||claims.email.length>320||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(claims.email.trim())){lastReason='missing_verified_email';continue}
      if(!jwks){
        try{
          // Workerd rejects redirect: error before I/O. Manual plus an exact
          // 200 check keeps redirects blocked while allowing the key request.
          const res=await fetch(issuer+'/cdn-cgi/access/certs',{headers:{Accept:'application/json'},redirect:'manual',signal:AbortSignal.timeout(5000)});
          if(res.status!==200)return reject('signing_keys_unavailable');
          jwks=await res.json();
        }catch{return reject('signing_keys_unavailable')}
      }
      const key=(Array.isArray(jwks.keys)?jwks.keys:[]).find(k=>k.kid===header.kid&&k.kty==='RSA'&&k.n&&k.e&&(!k.alg||k.alg==='RS256')&&(!k.use||k.use==='sig'));
      if(!key){lastReason='signing_key_not_found';continue}
      const publicKey=await crypto.subtle.importKey('jwk',{kty:'RSA',n:key.n,e:key.e,alg:'RS256',ext:true},{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
      const valid=await crypto.subtle.verify('RSASSA-PKCS1-v1_5',publicKey,decode(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1]));
      if(!valid){lastReason='invalid_signature';continue}
      const email=claims.email.trim();
      if(email.toLowerCase()!==String(env.RECOVERY_OWNER_EMAIL||'').trim().toLowerCase()){lastReason='owner_mismatch';continue}
      diagnostics.reason='verified';
      return email;
    }catch{lastReason='verification_failed'}
  }
  return reject(lastReason);
}

/**
 * Cloudflare Access owner-only issuer for the existing hashed wrc_ grant schema.
 * Must be protected by a path-scoped Access application as well as these Worker
 * checks. Without an authenticated Access invocation and explicit owner
 * mapping, this route is disabled. It never accepts an account ID from a client.
 */
async function issueOwnerRecovery(request,env,ctx){
  // Only constant diagnostic categories leave the verifier. Never return or
  // log assertions, cookies, unverified claims, email addresses or wallet IDs.
  const messages={
    missing_session:'Cloudflare Access session was not forwarded to the wallet service. Use the Access owner login in this browser.',
    configuration_missing:'Wallet recovery sign-in is not configured correctly. The operator must repair its Cloudflare settings.',
    wrong_application:'This signed session belongs to another Access application. Open the original-wallet recovery login.',
    wrong_issuer:'This signed session belongs to another Cloudflare Access team. Open the original-wallet recovery login.',
    session_expired:'The wallet recovery sign-in expired. Sign in to the recovery page again; your wallet connection was not removed.',
    session_not_active:'The recovery session is not active yet. Check the device clock and retry the recovery login.',
    signing_keys_unavailable:'The wallet service could not retrieve Cloudflare signing keys. This is a service verification failure.',
    signing_key_not_found:'Cloudflare signing keys do not match the recovery session. Retry the recovery login.',
    owner_mismatch:'The verified email does not match the configured original-wallet owner. Use the owner account for recovery.',
    missing_verified_email:'The recovery session did not contain a verified email address.',
    invalid_signature:'The recovery session signature could not be verified.',
    unsupported_signature:'The recovery session uses an unsupported signature.',
    invalid_session:'The wallet service could not read the recovery session.',
    origin_mismatch:'The recovery form origin could not be verified. Open the recovery sign-in page again.',
    cross_site_request:'The recovery form must be submitted from its original sign-in page.',
    verification_failed:'The wallet service could not complete signed-session verification.'
  };
  const denied=(reason='verification_failed')=>{
    const code=Object.hasOwn(messages,reason)?reason:'verification_failed';
    console.warn('wallet_recovery_access_rejected',code);
    return new Response(messages[code]+' No wallet balances or device connections were changed. Recovery check: '+code+'.',
      {status:code==='configuration_missing'||code==='signing_keys_unavailable'?503:403,
       headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Wallet-Recovery-Reason':code}});
  };
  if(!env.RECOVERY_ACCESS_AUD||!env.RECOVERY_ACCESS_ISSUER||!env.RECOVERY_OWNER_EMAIL||!env.RECOVERY_OWNER_ACCOUNT_ID||!env.IDENTITY_DB)return denied('configuration_missing');
  const diagnostics={};
  const verifiedEmail=await verifiedAccessEmail(request,env,diagnostics);
  if(!verifiedEmail)return denied(diagnostics.reason);
  if(!['GET','POST'].includes(request.method))return new Response('Method not allowed',{status:405});
  const secureHeaders={
    'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store, private',
    'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
    'X-Frame-Options':'DENY',
    'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'"
  };
  const page=(body,status=200,referrerPolicy='no-referrer')=>new Response('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cloudflare Wallet Recovery</title><style>body{max-width:600px;margin:3rem auto;padding:1rem;font:17px system-ui;color:#342445}main{padding:20px;border:1px solid #c9b5df;border-radius:16px}button,a{font:inherit;padding:12px;display:inline-block}button{background:#602b99;color:white;border:0;border-radius:10px}code{overflow-wrap:anywhere}</style></head><body><main><h1>Restore original Cloudflare wallet</h1>'+body+'</main></body></html>',{status,headers:{...secureHeaders,'Referrer-Policy':referrerPolicy}});
  // no-referrer makes a browser navigation POST send Origin: null. Preserve
  // the same-origin form's Origin; pages containing a code keep no-referrer.
  if(request.method==='GET')return page('<p>Only the Cloudflare Access-verified owner may issue a one-time recovery code. No wallet balance will change.</p><form method="POST"><button type="submit">Generate one-time recovery code</button></form>',200,'same-origin');
  const actualOrigin=new URL(request.url).origin;
  if(request.headers.get('Origin')!==actualOrigin)return denied('origin_mismatch');
  const site=request.headers.get('Sec-Fetch-Site');
  if(site && site!=='same-origin' && site!=='none')return denied('cross_site_request');
  const account=await env.IDENTITY_DB.prepare('SELECT id,username FROM accounts WHERE id=?1')
    .bind(env.RECOVERY_OWNER_ACCOUNT_ID).first();
  if(!account?.id || !String(account.username).startsWith('device_'))
    return page('<p>The original device account has not been configured or confirmed.</p>',409);
  const bytes=crypto.getRandomValues(new Uint8Array(32));
  const code='wrc_'+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  const hash=await digest(code),now=Date.now(),expires=now+15*60*1000;
  const recorded=await env.IDENTITY_DB.prepare(
    'INSERT INTO wallet_recovery_grants (claim_hash,account_id,created_at,expires_at,consumed_at) '+
    'SELECT ?1,?2,?3,?4,NULL WHERE '+
    '(SELECT COUNT(*) FROM wallet_recovery_grants WHERE account_id=?2 AND created_at>?5)<3 '+
    'AND NOT EXISTS (SELECT 1 FROM wallet_recovery_grants WHERE account_id=?2 AND created_at>?6) '+
    'RETURNING claim_hash'
  ).bind(hash,account.id,now,expires,now-60*60*1000,now-60*1000).first();
  if(!recorded?.claim_hash)return page('<p>A recovery code was issued recently. For safety, please use it or retry later.</p>',429);
  const destination='https://quantaphi.org/wallet-recovery.html#ownerRecovery='+code;
  return page('<p>Code issued for your existing wallet. It expires in 15 minutes and can only be used once.</p><p><code>'+code+'</code></p><p><a href="'+destination+'">Open the wallet recovery screen with this code</a></p><p>If you are restoring the APK, use its recovery screen to enter this code instead. Keep it private.</p>');
}

async function redeemRecovery(request,env){
  const origin=request.headers.get('Origin')||'';
  if(!ALLOWED_ORIGINS.has(origin))throw Object.assign(new Error('origin_not_allowed'),{status:403});
  const input=await body(request),claim=clean(input.recoveryCode,120),token=clean(input.deviceToken,180);
  if(!/^wrc_[A-Za-z0-9_-]{43}$/.test(claim)||!/^sq_[A-Za-z0-9_-]{43}$/.test(token))
    throw Object.assign(new Error('invalid_recovery_request'),{status:400});
  const claimHash=await digest(claim),tokenHash=await digest(token),now=Date.now();
  // UPDATE RETURNING atomically consumes the grant even under racing requests.
  const consumed=await env.IDENTITY_DB.prepare(
    'UPDATE wallet_recovery_grants SET consumed_at=?1 WHERE claim_hash=?2 AND consumed_at IS NULL AND expires_at>?1 RETURNING account_id'
  ).bind(now,claimHash).first();
  if(!consumed?.account_id)throw Object.assign(new Error('recovery_expired_or_used'),{status:410});
  const account=await env.IDENTITY_DB.prepare('SELECT id,username FROM accounts WHERE id=?1').bind(consumed.account_id).first();
  if(!account?.id)throw Object.assign(new Error('recovery_account_unavailable'),{status:409});
  // No username, IP address or client-supplied account ID is trusted here.
  await env.IDENTITY_DB.prepare(
    'INSERT INTO account_devices(token_hash,account_id,created_at,last_seen_at) VALUES(?1,?2,?3,?3)'
  ).bind(tokenHash,account.id,now).run();
  await env.IDENTITY_DB.prepare(
    'INSERT INTO wallet_recovery_audit(claim_hash,account_id,token_hash,redeemed_at) VALUES(?1,?2,?3,?4)'
  ).bind(claimHash,account.id,tokenHash,now).run();
  return {ok:true,username:account.username,accountId:account.id,recovered:true};
}

async function importLegacy(request,env,account){
  const input=await body(request),importKey=clean(input.importKey,120); if(!/^[A-Za-z0-9:_-]{8,120}$/.test(importKey)) throw Object.assign(new Error('invalid_import_key'),{status:400});
  const prior=await env.DB.prepare('SELECT imported_json,created_at FROM unified_imports WHERE user_id=?1 AND import_key=?2').bind(account.id,importKey).first(); if(prior) return {ok:true,replayed:true,imported:JSON.parse(prior.imported_json)};
  await ensureState(env,account.id); const infinity=integer(input.balances?.INFINITY,0,1000000000),musicQuant=integer(input.balances?.MUSIC_QUANT,0,1000000000),now=Date.now();
  const existing=await env.DB.prepare('SELECT infinity_balance,music_quant_balance FROM unified_wallet_state WHERE user_id=?1').bind(account.id).first();
  const next=Math.max(Number(existing?.infinity_balance||0),infinity),nextMusic=Math.max(Number(existing?.music_quant_balance||0),musicQuant),imported={INFINITY:next,MUSIC_QUANT:nextMusic};
  await env.DB.batch([
    env.DB.prepare('UPDATE unified_wallet_state SET infinity_balance=?2,music_quant_balance=?3,updated_at=?4 WHERE user_id=?1').bind(account.id,next,nextMusic,now),
    env.DB.prepare("INSERT INTO unified_wallet_events(event_id,idempotency_key,user_id,asset_code,event_type,amount,balance_after,reference_id,metadata_json,created_at) VALUES(?1,?2,?3,'INFINITY','IMPORT',?4,?5,?6,?7,?8)").bind('uwe_'+crypto.randomUUID(),'import:'+account.id+':'+importKey,account.id,Math.max(0,next-Number(existing?.infinity_balance||0)),next,importKey,JSON.stringify({source:clean(input.source,120)}),now),
    env.DB.prepare("INSERT INTO unified_wallet_events(event_id,idempotency_key,user_id,asset_code,event_type,amount,balance_after,reference_id,metadata_json,created_at) VALUES(?1,?2,?3,'MUSIC_QUANT','IMPORT',?4,?5,?6,?7,?8)").bind('uwe_'+crypto.randomUUID(),'music-import:'+account.id+':'+importKey,account.id,Math.max(0,nextMusic-Number(existing?.music_quant_balance||0)),nextMusic,importKey,JSON.stringify({source:clean(input.source,120),reason:'legacy_music_quant_floor'}),now),
    env.DB.prepare('INSERT INTO unified_imports(user_id,import_key,imported_json,created_at) VALUES(?1,?2,?3,?4)').bind(account.id,importKey,JSON.stringify(imported),now)
  ]);
  const tokens=Array.isArray(input.tokens)?input.tokens.slice(0,500):[]; for(const token of tokens){const type=clean(token.type,30);if(!TOKEN_TYPES.has(type))continue;const data=token.data&&typeof token.data==='object'?token.data:{},canonical=JSON.stringify({type,source:clean(token.source||input.source,120),data}),hash=clean(token.provenanceHash,64)||await digest(canonical);await env.DB.prepare('INSERT OR IGNORE INTO unified_token_records(token_id,user_id,token_type,source,data_json,provenance_hash,created_at) VALUES(?1,?2,?3,?4,?5,?6,?7)').bind(clean(token.id,120)||'ut_'+crypto.randomUUID(),account.id,type,clean(token.source||input.source,120),JSON.stringify(data),hash,integer(token.createdAt||now,0)).run()}
  // Infinity search history is migrated as individually identified records.
  // Reconcile the balance to the larger of the trusted legacy snapshot and the
  // number of unique imported Infinity search tokens, never by adding both.
  const infinitySearches=await env.DB.prepare("SELECT COUNT(*) AS n FROM unified_token_records WHERE user_id=?1 AND token_type='INFINITY_SEARCH'").bind(account.id).first();
  const reconciled=Math.max(next,Number(infinitySearches?.n||0));
  if(reconciled!==next){
    await env.DB.batch([
      env.DB.prepare('UPDATE unified_wallet_state SET infinity_balance=?2,updated_at=?3 WHERE user_id=?1').bind(account.id,reconciled,now),
      env.DB.prepare("INSERT OR IGNORE INTO unified_wallet_events(event_id,idempotency_key,user_id,asset_code,event_type,amount,balance_after,reference_id,metadata_json,created_at) VALUES(?1,?2,?3,'INFINITY','IMPORT',?4,?5,?6,?7,?8)").bind('uwe_'+crypto.randomUUID(),'history-reconcile:'+account.id+':'+importKey,account.id,reconciled-next,reconciled,importKey,JSON.stringify({source:clean(input.source,120),reason:'unique_infinity_search_history'}),now)
    ]);
    imported.INFINITY=reconciled;
  }
  return {ok:true,replayed:false,imported};
}
async function mintToken(request,env,account){
  const input=await body(request),type=clean(input.type,30),idempotencyKey=clean(input.idempotencyKey,160),source=clean(input.source,120); if(!TOKEN_TYPES.has(type)||!idempotencyKey||!source) throw Object.assign(new Error('invalid_token'),{status:400});
  const data=input.data&&typeof input.data==='object'?input.data:{},canonical=JSON.stringify({userId:account.id,type,source,idempotencyKey,data}),hash=await digest(canonical),tokenId='ut_'+hash.slice(0,32),now=Date.now();
  const prior=await env.DB.prepare('SELECT token_id FROM unified_token_records WHERE token_id=?1 AND user_id=?2').bind(tokenId,account.id).first();
  if(prior){
    const wallet=await ensureState(env,account.id);
    return {ok:true,replayed:true,tokenId,provenanceHash:hash,balance:Number(wallet.infinity_balance||0)};
  }
  await ensureState(env,account.id);
  if(type==='INFINITY_SEARCH'){
    const wallet=await env.DB.prepare('SELECT infinity_balance FROM unified_wallet_state WHERE user_id=?1').bind(account.id).first(),balance=Number(wallet?.infinity_balance||0),next=balance+1;
    await env.DB.batch([
      env.DB.prepare('INSERT INTO unified_token_records(token_id,user_id,token_type,source,data_json,provenance_hash,created_at) VALUES(?1,?2,?3,?4,?5,?6,?7)').bind(tokenId,account.id,type,source,JSON.stringify(data),hash,now),
      env.DB.prepare('UPDATE unified_wallet_state SET infinity_balance=?2,updated_at=?3 WHERE user_id=?1').bind(account.id,next,now),
      env.DB.prepare("INSERT INTO unified_wallet_events(event_id,idempotency_key,user_id,asset_code,event_type,amount,balance_after,reference_id,metadata_json,created_at) VALUES(?1,?2,?3,'INFINITY','MINT',1,?4,?5,?6,?7)").bind('uwe_'+crypto.randomUUID(),'mint:'+account.id+':'+idempotencyKey,account.id,next,tokenId,JSON.stringify({source,type,search_id:clean(data.search_id,160),query:clean(data.query,200)}),now)
    ]);
    return {ok:true,replayed:false,tokenId,provenanceHash:hash,balance:next};
  }
  await env.DB.prepare('INSERT INTO unified_token_records(token_id,user_id,token_type,source,data_json,provenance_hash,created_at) VALUES(?1,?2,?3,?4,?5,?6,?7)').bind(tokenId,account.id,type,source,JSON.stringify(data),hash,now).run();
  return {ok:true,replayed:false,tokenId,provenanceHash:hash};
}
async function spend(request,env,account){
  const input=await body(request),asset=clean(input.asset,30),amount=integer(input.amount,1,1000000),key=clean(input.idempotencyKey,160),now=Date.now(); if(asset!=='INFINITY'||!key) throw Object.assign(new Error('unsupported_spend'),{status:400}); await ensureState(env,account.id);
  const prior=await env.DB.prepare('SELECT * FROM unified_wallet_events WHERE idempotency_key=?1').bind(key).first(); if(prior)return {ok:true,replayed:true,balance:Number(prior.balance_after)};
  const row=await env.DB.prepare('SELECT infinity_balance FROM unified_wallet_state WHERE user_id=?1').bind(account.id).first(); const balance=Number(row?.infinity_balance||0); if(balance<amount)throw Object.assign(new Error('insufficient_balance'),{status:409}); const next=balance-amount;
  await env.DB.batch([env.DB.prepare('UPDATE unified_wallet_state SET infinity_balance=?2,updated_at=?3 WHERE user_id=?1').bind(account.id,next,now),env.DB.prepare("INSERT INTO unified_wallet_events(event_id,idempotency_key,user_id,asset_code,event_type,amount,balance_after,reference_id,metadata_json,created_at) VALUES(?1,?2,?3,'INFINITY','SPEND',?4,?5,?6,?7,?8)").bind('uwe_'+crypto.randomUUID(),key,account.id,-amount,next,clean(input.referenceId,160),JSON.stringify(input.metadata||{}),now)]); return {ok:true,replayed:false,balance:next};
}
export default {async fetch(request,env,ctx){ if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors(request)}); const url=new URL(request.url); if(url.pathname==='/health')return json(request,{ok:true,service:'unified-wallet',version:1,recoveryVerification:'signed-candidates-v3'}); if(url.pathname==='/unified-wallet.js')return new Response(CLIENT_SCRIPT,{headers:{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff',...cors(request)}}); try{if(url.pathname==='/internal/bubble-bit-credit'&&request.method==='POST'){
 const key=request.headers.get('X-Bot-Work-Key')||'';
 if(!env.BOT_WORK_SECRET||!key||await digest(key)!==await digest(env.BOT_WORK_SECRET))return json(request,{ok:false,error:'bot_work_authorization_required'},401);
 if(env.BUBBLE_BITS_ENABLED!=='1')return json(request,{ok:false,error:'bubble_bits_unavailable'},503);
 if(!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||''))return json(request,{ok:false,error:'json_required'},415);
 const raw=await request.text();if(raw.length>4000)return json(request,{ok:false,error:'credit_payload_too_large'},413);
 return json(request,await creditBubbleBit(env,JSON.parse(raw)));
 }if(url.pathname==='/internal/bot-work-credit'&&request.method==='POST'){const key=request.headers.get('X-Bot-Work-Key')||'';if(!env.BOT_WORK_SECRET||await digest(key)!==await digest(env.BOT_WORK_SECRET))return json(request,{ok:false,error:'bot_work_authorization_required'},401);const raw=await request.text();if(raw.length>8000)return json(request,{ok:false,error:'credit_payload_too_large'},413);return json(request,await payBotWork(env,JSON.parse(raw)));}if(url.pathname==='/v1/wallet/issue-recovery')return await issueOwnerRecovery(request,env,ctx);if(url.pathname==='/v1/wallet/redeem-recovery'&&request.method==='POST')return json(request,await redeemRecovery(request,env)); const account=await identity(request,env);
 if(url.pathname==='/v1/wallet/identity'&&request.method==='GET')return json(request,{ok:true,user:{id:account.id,username:account.username,globalIdentity:await globalUserIdentity(account.id)}});
 if(url.pathname==='/v1/wallet/credit-voucher'&&request.method==='POST'){const raw=await request.text();if(raw.length>3000)return json(request,{error:'voucher_too_large'},413);return json(request,await redeemParticipationVoucher(env,JSON.parse(raw),account.id,account.credentialHash));}
 if(url.pathname==='/v1/wallet/production-sync'&&request.method==='POST')return json(request,await syncProductionCredits(env,account.id));
 if(url.pathname==='/v1/wallet/gpt-coin/import'&&request.method==='POST'){
  if(!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||''))return json(request,{ok:false,error:'json_required'},415);
  if(Number(request.headers.get('Content-Length')||0)>4096)return json(request,{ok:false,error:'receipt_payload_too_large'},413);
  const raw=await request.text();
  if(raw.length>4096)return json(request,{ok:false,error:'receipt_payload_too_large'},413);
  let input;try{input=JSON.parse(raw)}catch{return json(request,{ok:false,error:'invalid_json'},400)}
  return json(request,await importGptCoin(env,account.id,input));
 }
 if(url.pathname==='/v1/wallet/git-serials'&&request.method==='GET')return json(request,await gitSerialHistory(env,account,url));
 if(url.pathname==='/v1/wallet/state'&&request.method==='GET'){
  if(env.GITS_ENABLED==='1'&&ctx?.waitUntil)ctx.waitUntil(syncProductionCredits(env,account.id).catch(()=>{}));
  return json(request,await state(env,account));
 }
 if(url.pathname==='/v1/wallet/infinity-history'&&request.method==='GET')return json(request,await infinityHistory(env,account,url)); if(url.pathname==='/v1/wallet/import'&&request.method==='POST')return json(request,await importLegacy(request,env,account)); if(url.pathname==='/v1/tokens/mint'&&request.method==='POST')return json(request,await mintToken(request,env,account),201); if(url.pathname==='/v1/wallet/spend'&&request.method==='POST')return json(request,await spend(request,env,account)); return json(request,{error:'not_found'},404)}catch(error){if(url.pathname==='/v1/wallet/issue-recovery'){console.warn('wallet_recovery_issuer_failure');return json(request,{error:'wallet_recovery_temporarily_unavailable'},503)}return json(request,{error:error.message||'internal_error'},error.status||500)}}};
