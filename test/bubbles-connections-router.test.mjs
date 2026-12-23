import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handleConnections,PREFIX} from '../workers/bubbles-connections/router.mjs';
import {connectionResult} from '../workers/bubbles-connections/completion.mjs';
import {buildCloudflareScopeChunks} from '../workers/bubbles-connections/scope-config.mjs';
const bearer='Bearer sq_'+ 'a'.repeat(40);
function request(path,{method='GET',origin='https://quantaphi.org',authorization=bearer,body}={}) {
  return new Request('https://quantaphi.org'+PREFIX+path,{method,headers:{Origin:origin,Authorization:authorization,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
}
const FULL_CLOUDFLARE_SCOPES="user-details.read memberships.read workers-scripts.admin d1.write page.write d1.read workers-routes.read workers-routes.write page.read workers-kv-storage.read workers-kv-storage.write workers-r2.read workers-r2.write queues.read queues.write ai.read ai.write browser-rendering.read browser-rendering.write containers.read containers.write workers-observability.read dns.read dns.write";
const env={CONNECTIONS_READY:true,BOT_WALLET:{fetch:async(url,options)=>{assert.ok(['https://wallet.internal/v1/wallet/state','https://wallet.internal/v1/wallet/identity'].includes(url));assert.equal(options.headers.Authorization,bearer);return Response.json({ok:true,user:{id:'verified-alice'}});}}};
test('router rejects foreign origins and unauthenticated callers before resolving storage',async()=>{
  const resolve=()=>assert.fail('must not resolve a service');
  assert.equal((await handleConnections(request('/accounts',{origin:'https://evil.test'}),env,resolve)).status,403);
  assert.equal((await handleConnections(request('/accounts',{authorization:''}),env,resolve)).status,401);
});

test('Unified Wallet identity remains usable without provider configuration or a connection Durable Object',async()=>{
 const result=await handleConnections(request('/session'),{...env,CONNECTIONS_READY:false},()=>assert.fail('sign-in must not access provider credentials'));
 const value=await result.json();assert.equal(value.ok,true);assert.equal(value.walletVerified,true);
 assert.match(value.globalIdentity.number,/^\d{78}$/);assert.equal(value.globalIdentity.isAuthentication,false);
 const missing=await handleConnections(request('/session',{authorization:''}),env,()=>assert.fail());
 assert.equal(missing.status,401);
 const foreign=await handleConnections(request('/session',{origin:'https://evil.test'}),env,()=>assert.fail());
 assert.equal(foreign.status,403);
});

test('connection sign-in verifies identity without depending on balance or history availability',async()=>{
 const paths=[];
 const e={...env,BOT_WALLET:{fetch:async(url,options)=>{
  paths.push(url);assert.equal(options.headers.Authorization,bearer);
  if(url.endsWith('/identity'))return Response.json({ok:true,user:{id:'verified-alice'}});
  return Response.json({error:'D1 daily read quota exhausted'},{status:500});
 }}};
 const response=await handleConnections(request('/session'),e,()=>assert.fail('no provider state needed'));
 assert.equal(response.status,200);const value=await response.json();assert.equal(value.walletVerified,true);
 assert.match(value.globalIdentity.number,/^\d{78}$/);
 assert.deepEqual(paths,['https://wallet.internal/v1/wallet/identity']);
});

test('wallet outages are service errors while revoked or malformed identity proof remains rejected',async()=>{
 for(const status of [429,500,503]){
  const e={...env,BOT_WALLET:{fetch:async()=>Response.json({error:'private quota detail'},{status})}};
  const response=await handleConnections(request('/session'),e,()=>assert.fail());
  assert.equal(response.status,503);assert.deepEqual(await response.json(),{ok:false,error:'wallet_validation_unavailable'});
 }
 const unavailable=await handleConnections(request('/session'),{...env,BOT_WALLET:{fetch:async()=>{throw Error('private network detail');}}},()=>assert.fail());
 assert.equal(unavailable.status,503);assert.equal((await unavailable.json()).error,'wallet_validation_unavailable');
 for(const payload of [{ok:false},{ok:true,user:{id:''}},{ok:true,user:{id:{id:'forged'}}}]){
  const response=await handleConnections(request('/session'),{...env,BOT_WALLET:{fetch:async()=>Response.json(payload)}},()=>assert.fail());
  assert.equal(response.status,401);
 }
 const revoked=await handleConnections(request('/session'),{...env,BOT_WALLET:{fetch:async()=>Response.json({error:'invalid_device_token'},{status:401})}},()=>assert.fail());
 assert.equal(revoked.status,401);
});

test('setup check requires a verified wallet and cannot use a body-supplied identity',async()=>{
 let called=0;
 const resolve=()=>({checkSetup:async input=>{called++;assert.equal(input.userId,'verified-alice');
  return {vault:'passed',storage:'passed',client:{status:'client_accepted'},accountVerified:false};}});
 const good=await handleConnections(request('/setup/check',{method:'POST',body:{userId:'attacker'}}),env,resolve);
 assert.equal(good.status,200);assert.equal((await good.json()).accountVerified,false);
 const bad=await handleConnections(request('/setup/check',{method:'POST',authorization:'',body:{}}),env,resolve);
 assert.equal(bad.status,401);assert.equal(called,1);
});
test('same-origin browser GET works without Origin while cross-site and unsafe requests stay blocked',async()=>{
  const headers={Authorization:bearer,'Sec-Fetch-Site':'same-origin'};
  const url='https://quantaphi.org'+PREFIX+'/catalog';
  const accepted=await handleConnections(new Request(url,{headers}),env,()=>assert.fail('catalog must not resolve user storage'));
  assert.equal(accepted.status,200);
  assert.equal((await accepted.json()).ok,true);
  for(const site of ['cross-site','same-site','none']){
    const denied=await handleConnections(new Request(url,{headers:{Authorization:bearer,'Sec-Fetch-Site':site}}),env,()=>assert.fail());
    assert.equal(denied.status,403);
  }
  const absent=await handleConnections(new Request(url,{headers:{Authorization:bearer}}),env,()=>assert.fail());
  assert.equal(absent.status,403);
  const unsafe=await handleConnections(new Request('https://quantaphi.org'+PREFIX+'/pair/redeem',{
    method:'POST',headers:{...headers,'Content-Type':'application/json'},body:'{}'}),env,()=>assert.fail());
  assert.equal(unsafe.status,403);
});
test('start registers state only for verified wallet identity',async()=>{
  let received,registered;
  const state='a'.repeat(43);
  const configured={...env,CONNECTIONS:{idFromName:name=>name,get:()=>({
    registerOAuthState:async input=>{registered=input;return {registered:true};}
  })}};
  const response=await handleConnections(request('/start',{method:'POST',body:{userId:'victim',sessionId:'attacker',provider:'google',actions:['drive.read']}}),configured,async id=>{
    assert.equal(id,'verified-alice');return {start:async input=>{received=input;return {authorizationUrl:'https://accounts.google.com/o/oauth2/v2/auth?state='+state,expiresIn:300};}};
  });
  assert.equal(response.status,200);
  assert.equal(received.userId,'verified-alice');
  assert.equal(received.walletDeviceVerified,true);
  assert.notEqual(received.sessionId,'attacker');
  assert.equal(registered.userId,'verified-alice');
  assert.equal(registered.state,state);
});
test('paired callers cannot forge wallet-device provenance in OAuth start',async()=>{
 const state='a'.repeat(43);let received;
 const e={...env,CONNECTIONS:{idFromName:name=>name,get:name=>name==='connector-pairing-v1'
  ?{pairIdentity:async()=>({userId:'verified-alice',sessionId:'paired',walletDeviceVerified:true})}
  :{registerOAuthState:async()=>({registered:true})}}};
 const response=await handleConnections(request('/start',{method:'POST',
  authorization:'Bearer '+'bc_'+'b'.repeat(43),body:{provider:'github',actions:[],walletDeviceVerified:true}}),e,
  async()=>({start:async input=>{received=input;return {authorizationUrl:'https://github.com/login/oauth/authorize?state='+state,expiresIn:300};}}));
 assert.equal(response.status,200);
 assert.equal(received.walletDeviceVerified,false);
});
test('unconfigured service exposes catalog status without claiming accounts are connected',async()=>{
  const e={...env,CONNECTIONS_READY:false};
  const response=await handleConnections(request('/catalog'),e,()=>assert.fail());
  assert.ok((await response.json()).providers.every(p=>p.configured===false));
  assert.equal((await handleConnections(request('/accounts'),e,()=>assert.fail())).status,503);
});
test('provider callback stores authorization on the server and redirects to a code-free page',async()=>{
  const state='a'.repeat(43),received=[];
  const registry={lookupOAuthState:async input=>{assert.equal(input.state,state);return {userId:'verified-alice'};}};
  const configured={CONNECTIONS:{idFromName:name=>name,get:()=>registry}};
  const resolve=async userId=>({handoff:async input=>{received.push(input);assert.equal(userId,'verified-alice');return {received:true};}});
  const response=await handleConnections(new Request('https://quantaphi.org'+PREFIX+'/google/callback?state='+state+'&code=private-code'),configured,resolve);
  assert.equal(response.status,303);
  assert.equal(response.headers.get('Referrer-Policy'),'no-referrer');
  assert.equal(response.headers.get('Cache-Control'),'no-store');
  assert.equal(response.headers.get('Location'),PREFIX+'/google/callback?result=received');
  assert.equal(received[0].code,'private-code');
  assert.equal(await response.text(),'');
  const clean=await handleConnections(new Request('https://quantaphi.org'+PREFIX+'/google/callback?result=received'),configured,()=>assert.fail());
  const html=await clean.text();
  assert.equal(clean.status,200);
  assert.ok(!html.includes('private-code'));
  assert.ok(!html.includes('postMessage'));
  assert.match(html,/Return to Bubbles/);
  assert.match(html,/href="quantaphi-bubbles:\/\/return"/);
  assert.match(html,/href="\/bubbles-accounts\.html"/);
  assert.match(html,/href="\/bubbles-accounts\.html\?return=google"/);
  assert.match(html,/Connection is not confirmed until Bubbles checks/);
  assert.ok(!html.includes(state));
  assert.ok(!/Bearer\\s+[A-Za-z0-9._~-]+/.test(html));
});

test('Google return recovery accepts only the wallet identity verified by the server',async()=>{
  const path='/handoff/google/resume',body={userId:'another-user',sessionId:'another-session',state:'caller-state'};
  const unauthenticated=await handleConnections(request(path,{method:'POST',authorization:'',body}),env,()=>assert.fail());
  assert.equal(unauthenticated.status,401);
  const response=await handleConnections(request(path,{method:'POST',body}),env,id=>{
    assert.equal(id,'verified-alice');
    return {resumeGoogleHandoff:async identity=>{
      assert.equal(identity.userId,'verified-alice');
      assert.match(identity.sessionId,/^[A-Za-z0-9_-]{43}$/);
      assert.deepEqual(Object.keys(identity).sort(),['sessionId','userId']);
      return {status:'missing'};
    }};
  });
  assert.deepEqual(await response.json(),{ok:true,status:'missing'});
});
test('Cloudflare resume route uses only the server-verified wallet and session',async()=>{
 const path='/handoff/cloudflare/resume';
 const denied=await handleConnections(request(path,{method:'POST',authorization:'',body:{}}),env,()=>assert.fail());
 assert.equal(denied.status,401);
 const response=await handleConnections(request(path,{method:'POST',body:{userId:'forged',sessionId:'forged'}}),env,id=>{
  assert.equal(id,'verified-alice');
  return {resumeCloudflareHandoff:async identity=>{
   assert.equal(identity.userId,'verified-alice');
   assert.match(identity.sessionId,/^[A-Za-z0-9_-]{43}$/);
   assert.deepEqual(Object.keys(identity).sort(),['sessionId','userId']);
   return {status:'missing'};
  }};
 });
 assert.deepEqual(await response.json(),{ok:true,status:'missing'});
});
test('callback rejects unregistered states without revealing provider code',async()=>{
  const state='b'.repeat(43);
  const configured={CONNECTIONS:{idFromName:name=>name,get:()=>({lookupOAuthState:async()=>{throw Error('state_invalid_or_used');}})}};
  const response=await handleConnections(new Request('https://quantaphi.org'+PREFIX+'/github/callback?state='+state+'&code=secret'),configured,()=>assert.fail());
  assert.equal(response.status,303);
  assert.equal(response.headers.get('Location'),PREFIX+'/github/callback?result=failed&reason=callback_state_invalid');
  assert.ok(!response.headers.get('Location').includes('secret'));
});
test('unexpected provider error text is redacted and no token appears in response',async()=>{
  const response=await handleConnections(request('/refresh',{method:'POST',body:{id:'id'}}),env,()=>({refresh:async()=>{throw Error('secret-token-would-be-leaked');}}));
  assert.equal(response.status,503);assert.equal((await response.json()).error,'connection_operation_failed');
});

test('Android finish and status return safe RPC failures as errors, never ok:true',async()=>{
  for(const path of ['/handoff/finish','/handoff/status','/handoff/google/resume','/handoff/cloudflare/resume']){
    for(const failure of ['cloudflare_exchange_401_invalid_client','cloudflare_exchange_400_invalid_grant',
      'cloudflare_identity_403','google_exchange_400','google_identity_401','provider_token_invalid','vault_key_unavailable']){
      const fail=()=>connectionResult(async()=>{throw Error(failure);});
      // A real RPC result is a plain value, without Error custom properties.
      const rpc=async()=>JSON.parse(JSON.stringify(await fail()));
      const response=await handleConnections(request(path,{method:'POST',body:{provider:'cloudflare',state:'a'.repeat(43)}}),
        env,()=>({finishHandoff:rpc,handoffStatus:rpc,resumeGoogleHandoff:rpc,resumeCloudflareHandoff:rpc}));
      assert.equal(response.status,failure==='vault_key_unavailable'?503:400);
      assert.deepEqual(await response.json(),{ok:false,error:failure});
    }
  }
});

test('RPC diagnostics classify receipt storage errors without disclosing underlying text',async()=>{
  const secret='private-provider-code-and-token';
  const error=Object.assign(new TypeError('storage failed: '+secret),{connectionStage:'receipt_store'});
  const result=await connectionResult(async()=>{throw error;});
  assert.deepEqual(result,{connectionError:'connection_complete_receipt_store_type_unknown'});
  const response=await handleConnections(request('/handoff/finish',{method:'POST',body:{provider:'cloudflare',state:'a'.repeat(43)}}),
    env,()=>({finishHandoff:async()=>result}));
  const body=await response.text();
  assert.equal(response.status,400);
  assert.ok(!body.includes(secret));
  assert.match(body,/connection_complete_receipt_store_type_unknown/);
  const poisoned=await handleConnections(request('/handoff/finish',{method:'POST',body:{provider:'cloudflare'}}),
    env,()=>({finishHandoff:async()=>({connectionError:'cloudflare_exchange_400_'+secret})}));
  assert.deepEqual(await poisoned.json(),{ok:false,error:'connection_operation_failed'});
});

test('two-provider gate reuses tenant-scoped verified records and never gives chat permission itself',async()=>{
 const now=Date.now();
 const configured={...env,GITHUB_CLIENT_ID:'app-github',GITHUB_CLIENT_SECRET:'not-exposed',
  CLOUDFLARE_CLIENT_ID:'app-cloudflare',CLOUDFLARE_CLIENT_SECRET:'not-exposed',CLOUDFLARE_OAUTH_ALLOWED_SCOPES:FULL_CLOUDFLARE_SCOPES};
 let seen=null;
 const service={
  gateStatus:async input=>{
   seen=input;
   return [
    {provider:'github',status:'connected',label:'user-github',expiresAt:now+60000,grantedActions:[]},
    {provider:'cloudflare',status:'connected',label:'user-cloudflare',
     expiresAt:now+60000,grantedActions:['account.read','projects.build','ledger.read','projects.full']}
   ];
  }
 };
 const response=await handleConnections(request('/gate/status'),configured,async id=>{
  assert.equal(id,'verified-alice');return service;
 });
 const result=await response.json();
 assert.equal(response.status,200);
 assert.equal(seen.userId,'verified-alice');
 assert.equal(result.enforced,false);
 assert.equal(result.mode,'preview');
 assert.equal(result.ready,true);
 assert.equal(result.walletVerified,true);
 assert.equal(result.providers.cloudflare.permissionsApproved,true);
 assert.equal(result.providers.github.permissionsApproved,true);
 assert.ok(!JSON.stringify(result).includes('not-exposed'));
});
test('full Cloudflare project grant is required before reporting full access',async()=>{
 const now=Date.now(),configured={...env,GITHUB_CLIENT_ID:'app',GITHUB_CLIENT_SECRET:'hidden',CLOUDFLARE_CLIENT_ID:'app',CLOUDFLARE_CLIENT_SECRET:'hidden',CLOUDFLARE_OAUTH_ALLOWED_SCOPES:FULL_CLOUDFLARE_SCOPES};
 const service={gateStatus:async()=>[
  {provider:'github',status:'connected',expiresAt:now+60000,grantedActions:[]},
  {provider:'cloudflare',status:'connected',expiresAt:now+60000,
   grantedActions:['account.read','projects.build','ledger.read']}
 ]};
 const value=await (await handleConnections(request('/gate/status'),configured,()=>service)).json();
 assert.equal(value.ready,false);
 assert.deepEqual(value.providers.cloudflare.missingActions,['projects.full']);
 assert.equal(value.providers.cloudflare.permissionsApproved,false);
});
test('gate fails closed for missing Cloudflare setup, expired credentials and partial scopes',async()=>{
 const now=Date.now();
 const e={...env,GITHUB_CLIENT_ID:'github',GITHUB_CLIENT_SECRET:'secret'};
 const service={gateStatus:async()=>[
  {provider:'github',status:'connected',expiresAt:now-5000,grantedActions:[]},
  {provider:'cloudflare',status:'connected',expiresAt:now+60000,grantedActions:['account.read']}
 ]};
 const response=await handleConnections(request('/gate/status'),e,()=>service);
 const result=await response.json();
 assert.equal(result.ready,false);
 assert.equal(result.enforced,false);
 assert.equal(result.providers.cloudflare.configured,false);
 assert.equal(result.providers.github.permissionsApproved,false);
 assert.equal(result.providers.github.reconnectRequired,true);
 assert.equal(result.providers.cloudflare.label,null);
 assert.equal((await handleConnections(request('/gate/status',{authorization:''}),e,
  ()=>assert.fail('must not resolve unauthenticated user'))).status,401);
});
test('Cloudflare callback response never includes provider code or cross-window messaging',async()=>{
 const response=await handleConnections(request('/cloudflare/callback?result=received'),{},()=>assert.fail());
 const html=await response.text();
 assert.equal(response.status,200);
 assert.match(html,/Return to Bubbles/);
 assert.doesNotMatch(html,/BroadcastChannel|postMessage|private-code/);
 assert.ok(response.headers.get('Content-Security-Policy').includes("frame-ancestors 'none'"));
 assert.equal(response.headers.get('Cache-Control'),'no-store');
});

test('Cloudflare missing OAuth client registration is not advertised as ready despite a working platform token',async()=>{
 const result=await (await handleConnections(request('/catalog'),{...env,CLOUDFLARE_OAUTH_ALLOWED_SCOPES:FULL_CLOUDFLARE_SCOPES},
  ()=>assert.fail('catalog must not access private user data'))).json();
 const provider=result.providers.find(x=>x.id==='cloudflare');
 assert.equal(provider.configured,false);
 assert.equal(provider.fullProjectConfigured,false);
 assert.equal(provider.setupRequired,'oauth_client_not_configured');
 assert.equal(provider.actions.includes('projects.full'),true);
});
test('OAuth client diagnostic ties Bubbles to one actual client and avoids claiming 386 scopes',async()=>{
 const configured={...env,CLOUDFLARE_CLIENT_ID:'49081c8b98c58a21EXAMPLE-OTHER-CHARS',CLOUDFLARE_CLIENT_SECRET:'server-only',
  CLOUDFLARE_OAUTH_ALLOWED_SCOPES:'user-details.read memberships.read'};
 const response=await handleConnections(request('/catalog'),configured,
  ()=>assert.fail('metadata must not open provider tokens'));
 const body=await response.json();
 const cf=body.providers.find(provider=>provider.id==='cloudflare');
 assert.deepEqual(cf.scopeInventory,{serverAllowlistCount:2,signInRequestScopeCount:2,clientRegistrationVerified:false});
 assert.equal(cf.clientIdPrefix,'49081c8b98c58a21');
 assert.ok(!JSON.stringify(body).includes('server-only'));
 const other=await (await handleConnections(request('/catalog'),{...configured,
   CLOUDFLARE_OAUTH_ALLOWED_SCOPES:FULL_CLOUDFLARE_SCOPES},()=>assert.fail('no provider token access'))).json();
 const full=other.providers.find(provider=>provider.id==='cloudflare');
 assert.equal(full.scopeInventory.serverAllowlistCount,FULL_CLOUDFLARE_SCOPES.split(' ').length);
 assert.equal(full.scopeInventory.signInRequestScopeCount,FULL_CLOUDFLARE_SCOPES.split(' ').length);
 assert.equal(full.scopeInventory.clientRegistrationVerified,false);
});

test('Cloudflare app registered without full project scopes blocks full consent instead of retrying login',async()=>{
 const limited={...env,CLOUDFLARE_CLIENT_ID:'client',CLOUDFLARE_CLIENT_SECRET:'private',
  CLOUDFLARE_OAUTH_ALLOWED_SCOPES:'user-details.read memberships.read'};
 const catalog=await (await handleConnections(request('/catalog'),limited,()=>assert.fail())).json();
 const cf=catalog.providers.find(p=>p.id==='cloudflare');
 assert.equal(cf.configured,true);
 assert.equal(cf.fullProjectConfigured,false);
 assert.deepEqual(cf.actions,['account.read']);
 const gate=await (await handleConnections(request('/gate/status'),limited,
  ()=>({gateStatus:async()=>[]}))).json();
 assert.equal(gate.providers.cloudflare.scopeSetupRequired,true);
 assert.deepEqual(gate.providers.cloudflare.authorizationActions,['account.read']);
 assert.equal(gate.providers.cloudflare.permissionsApproved,false);
 assert.equal(gate.providers.cloudflare.reconnectRequired,false);
});
test('Cloudflare client credentials without registered scope binding are not sign-in ready',async()=>{
 const e={...env,CLOUDFLARE_CLIENT_ID:'registered-client',CLOUDFLARE_CLIENT_SECRET:'private-server-value'};
 const catalog=await (await handleConnections(request('/catalog'),e,
  ()=>assert.fail('catalog must not read wallet records'))).json();
 const cf=catalog.providers.find(x=>x.id==='cloudflare');
 assert.equal(cf.configured,false);
 assert.equal(cf.fullProjectConfigured,false);
 assert.equal(cf.setupRequired,'oauth_client_scope_allowlist_missing');
 assert.deepEqual(cf.actions,[]);
 const gate=await (await handleConnections(request('/gate/status'),e,
  ()=>({gateStatus:async()=>[]}))).json();
 assert.equal(gate.ready,false);
 assert.equal(gate.providers.cloudflare.configured,false);
 assert.equal(gate.providers.cloudflare.scopeSetupRequired,true);
 assert.equal(gate.providers.cloudflare.setupRequired,'oauth_client_scope_allowlist_missing');
 assert.ok(!JSON.stringify({catalog,gate}).includes('private-server-value'));
});
test('Cloudflare OAuth account scopes are distinguished from absent allowlist',async()=>{
 const e={...env,CLOUDFLARE_CLIENT_ID:'registered-client',CLOUDFLARE_CLIENT_SECRET:'private',
  CLOUDFLARE_OAUTH_ALLOWED_SCOPES:'workers-r2.read workers-r2.write'};
 const catalog=await (await handleConnections(request('/catalog'),e,()=>assert.fail())).json();
 const cf=catalog.providers.find(x=>x.id==='cloudflare');
 assert.equal(cf.configured,false);
 assert.equal(cf.setupRequired,'oauth_client_account_scopes_not_registered');
});
test('Cloudflare diagnostic recognizes versioned scope chunks without a legacy allowlist',async()=>{
 const chunks=buildCloudflareScopeChunks(FULL_CLOUDFLARE_SCOPES.split(' '),'css_11111111-1111-1111-1111-111111111111');
 const configured={...env,CLOUDFLARE_CLIENT_ID:'registered-client',CLOUDFLARE_CLIENT_SECRET:'server-only',
  ...Object.fromEntries(chunks.map((chunk,i)=>['CLOUDFLARE_OAUTH_ALLOWED_SCOPES_PART_'+(i+1),chunk]))};
 const catalog=await (await handleConnections(request('/catalog'),configured,()=>assert.fail('catalog must not read accounts'))).json();
 const cf=catalog.providers.find(x=>x.id==='cloudflare');
 assert.equal(cf.configured,true);
 assert.equal(cf.fullProjectConfigured,true);
 assert.equal(cf.setupRequired,null);
 assert.equal(cf.scopeInventory.serverAllowlistCount,FULL_CLOUDFLARE_SCOPES.split(' ').length);
 const gate=await (await handleConnections(request('/gate/status'),configured,()=>({gateStatus:async()=>[]}))).json();
 assert.equal(gate.providers.cloudflare.setupRequired,null);
 assert.equal(gate.providers.cloudflare.scopeSetupRequired,false);
 assert.deepEqual(gate.providers.cloudflare.authorizationActions,cf.actions);
 assert.ok(!JSON.stringify({catalog,gate}).includes('server-only'));
});
test('Cloudflare account lookup and selection always receive verified wallet user ID, not supplied ID',async()=>{
 const calls=[],service={cloudflareAccounts:async input=>{calls.push(input);return {accounts:[{id:'a'.repeat(32),name:'Only mine'}]};},
  selectCloudflareAccount:async input=>{calls.push(input);return {account:{id:input.accountId,name:'Only mine'},storageReady:false};}};
 const list=await handleConnections(request('/cloudflare/accounts',{method:'POST',body:{id:'connection',userId:'victim'}}),env,()=>service);
 assert.equal(list.status,200);
 const select=await handleConnections(request('/cloudflare/select-account',{method:'POST',body:{id:'connection',accountId:'a'.repeat(32),userId:'victim'}}),env,()=>service);
 assert.equal(select.status,200);
 assert.ok(calls.every(x=>x.userId==='verified-alice'));
 assert.equal((await select.json()).storageReady,false);
});

test('OAuth callback HTML has no browser messaging or provider secrets',async()=>{
 const {callbackPage}=await import('../workers/bubbles-connections/router.mjs');
 const page=callbackPage('github','received');
 const html=await page.text();
 assert.equal(page.status,200);
 assert.doesNotMatch(html,/BroadcastChannel|postMessage|authorization-code|state=/);
 assert.match(html,/Return to Bubbles/);
 assert.match(page.headers.get('Content-Security-Policy'),/default-src 'none'/);
 assert.equal(page.headers.get('Cache-Control'),'no-store');
 assert.equal(callbackPage('unknown').status,404);
});

test('public scope inventory is session-free, secret-free, and never grants mutation',async()=>{
  const configured={...env,CLOUDFLARE_CLIENT_ID:'8f676e020d9ff91a2951e415d144c9b7',
    CLOUDFLARE_CLIENT_SECRET:'hidden-secret-do-not-return',
    CLOUDFLARE_OAUTH_ALLOWED_SCOPES:FULL_CLOUDFLARE_SCOPES};
  const url='https://quantaphi.org'+PREFIX+'/scope-inventory';
  const res=await handleConnections(new Request(url),configured,()=>assert.fail('never resolve identity'));
  assert.equal(res.status,200);
  const data=await res.json();
  assert.equal(data.ok,true);
  assert.equal(data.clientIdPrefix,'8f676e020d9ff91a');
  assert.equal(data.scopeInventory.serverAllowlistCount,FULL_CLOUDFLARE_SCOPES.split(' ').length);
  assert.equal(data.scopeInventory.supportsVersionedAllowlist,true);
  assert.match(data.scopeInventory.scopeSetDigest,/^[\w-]{43}$/);
  assert.equal(data.scopeInventory.configurationRevision,null);
  assert.ok(!JSON.stringify(data).includes('hidden-secret'));
  assert.ok(!Object.keys(data).includes('providers'));
  const blocked=await handleConnections(new Request(url,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}),configured,()=>assert.fail('no mutation'));
  assert.equal(blocked.status,403);
});

test('Cloudflare callback return distinguishes decline from server failure without exposing codes',async()=>{
 const {callbackPage}=await import('../workers/bubbles-connections/router.mjs');
 const denied=await callbackPage('cloudflare','declined').text();
 const failed=await callbackPage('cloudflare','failed').text();
 assert.match(denied,/declined the requested access/);
 assert.match(failed,/authorization could not be received/);
 assert.doesNotMatch(denied,/access_token|refresh_token|client_secret/);
});

test('Cloudflare callback reports missing authorization code without exposing state',async()=>{
 const state='z'.repeat(43);
 const response=await handleConnections(new Request('https://quantaphi.org'+PREFIX+'/cloudflare/callback?state='+state),
  {CONNECTIONS:{idFromName:name=>name,get:()=>assert.fail('must not access state registry without code')}},
  ()=>assert.fail('must not resolve user identity'));
 assert.equal(response.status,303);
 assert.equal(response.headers.get('Location'),PREFIX+'/cloudflare/callback?result=failed&reason=callback_missing_code');
 assert.ok(!response.headers.get('Location').includes(state));
});
test('OAuth provider invalid_scope is classified separately from user decline',async()=>{
 const state='s'.repeat(43);
 const env={CONNECTIONS:{idFromName:name=>name,get:()=>({
  lookupOAuthState:async()=>({userId:'verified-alice'})
 })}};
 const response=await handleConnections(new Request('https://quantaphi.org'+PREFIX+'/cloudflare/callback?state='+state+'&error=invalid_scope&error_description=SECRET'),
  env,()=>({handoff:async input=>{assert.equal(input.error,true);return {received:true};}}));
 assert.equal(response.status,303);
 assert.equal(response.headers.get('Location'),PREFIX+'/cloudflare/callback?result=failed&reason=invalid_scope');
 assert.doesNotMatch(response.headers.get('Location'),/SECRET|state=|code=/);
 const page=await handleConnections(new Request('https://quantaphi.org'+PREFIX+'/cloudflare/callback?result=failed&reason=invalid_scope'),
  env,()=>assert.fail());
 const html=await page.text();
 assert.match(html,/rejected the requested permission combination/);
 assert.doesNotMatch(html,/SECRET/);
});

test('callback never claims receipt when Durable Object handoff fails and reveals only safe failure codes',async()=>{
  const state='z'.repeat(43);
  const registry={lookupOAuthState:async()=>({userId:'verified-alice'})};
  const e={CONNECTIONS:{idFromName:name=>name,get:()=>registry}};
  const expected={
    state_invalid:'callback_handoff_state_invalid',
    conflicting_callback:'callback_handoff_conflict',
    decrypt:'callback_handoff_decrypt_failed',
    encrypt:'callback_handoff_encrypt_failed',
    storage:'callback_handoff_store_failed',
    unavailable:'callback_handoff_failed',
  };
  for(const [failure,reason] of Object.entries(expected)){
    const response=await handleConnections(
      new Request('https://quantaphi.org'+PREFIX+'/cloudflare/callback?state='+state+'&code=private-code'),
      e,async()=>({handoff:async()=>({received:false,failure})}));
    assert.equal(response.status,303);
    const location=response.headers.get('Location');
    assert.equal(location,PREFIX+'/cloudflare/callback?result=failed&reason='+reason);
    assert.doesNotMatch(location,/private-code|state=|z{20}/);
    const page=await handleConnections(new Request('https://quantaphi.org'+location),e,()=>assert.fail());
    const html=await page.text();
    assert.equal(page.status,200);
    assert.doesNotMatch(html,/private-code|z{20}/);
  }
  const undefinedResponse=await handleConnections(new Request(
    'https://quantaphi.org'+PREFIX+'/cloudflare/callback?state='+state+'&code=private-code'),
    e,async()=>({handoff:async()=>({})}));
  assert.equal(undefinedResponse.headers.get('Location'),PREFIX+'/cloudflare/callback?result=failed&reason=callback_handoff_failed');
});

test('automatic first backup gets account and StarCoins from verified Cloudflare services, not request body',async()=>{
 const e={...env,STARQUEST_LEDGER:{fetch:async(url,options)=>{
  assert.equal(url,'https://starquest.internal/v1/state');
  assert.equal(options.headers.Authorization,bearer);
  return Response.json({ok:true,state:{username:'verified-user',starCoins:56,
   pendingShareCredits:6,shareCount:4,ledger:[]}});
 }},BOT_WALLET:{fetch:async(url,options)=>{
  assert.equal(options.headers.Authorization,bearer);
  if(url==='https://wallet.internal/v1/wallet/identity')
   return Response.json({ok:true,user:{id:'verified-alice'}});
  assert.equal(url,'https://wallet.internal/v1/wallet/state');
  return Response.json({ok:true,user:{id:'verified-alice',username:'verified-user'},
   balances:{STARCOIN:56.6}});
 }}};
 let count=0;
 const response=await handleConnections(request('/github/starcoins/auto-bootstrap',{
  method:'POST',body:{userId:'victim',repository:'attacker/private',hash:'evil'}}),e,async id=>{
   assert.equal(id,'verified-alice');
   return {autoStarCoinBootstrap:async ({userId,snapshot})=>{
    count++;assert.equal(userId,'verified-alice');assert.equal(snapshot.data.balanceTenths,566);
    assert.equal(snapshot.data.schema,'infinity-starcoin-backup-v1');
    assert.ok(!JSON.stringify(snapshot).includes('attacker/private'));
    return {status:'committed',repository:'verified-user/private',private:true,
     coverage:'starcoins_pilot',commit:'a'.repeat(40)};
   }};
 });
 assert.equal(response.status,200);
 const result=await response.json();
 assert.equal(result.ok,true);assert.equal(result.status,'committed');assert.equal(count,1);
});
test('automatic GitHub backup requires a live device token, not a connector pairing token',async()=>{
 const e={...env,STARQUEST_LEDGER:{fetch:()=>assert.fail('cannot fetch ledger')}};
 const requestPair=new Request('https://quantaphi.org'+PREFIX+'/github/starcoins/auto-bootstrap',{
  method:'POST',headers:{Origin:'https://quantaphi.org',Authorization:'Bearer bc_'+'a'.repeat(43),
   'Content-Type':'application/json'},body:'{}'});
 const envPair={...e,CONNECTIONS:{idFromName:x=>x,get:()=>({pairIdentity:async()=>({userId:'alice',sessionId:'pair'})})}};
 const response=await handleConnections(requestPair,envPair,()=>assert.fail('must not access user storage'));
 assert.equal(response.status,401);
 assert.equal((await response.json()).error,'starcoin_verified_device_required');
});
test('automatic GitHub backup status returns only the verified account records',async()=>{
 const response=await handleConnections(request('/github/starcoins/auto-status'),env,
  async userId=>{assert.equal(userId,'verified-alice');return {autoStarCoinStatus:async({userId:id})=>{
   assert.equal(id,'verified-alice');return {status:'not_created',coverage:'starcoins_pilot'};
  }};});
 assert.equal(response.status,200);
 assert.equal((await response.json()).status,'not_created');
});
