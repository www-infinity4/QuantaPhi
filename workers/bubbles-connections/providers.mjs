// Only trusted server configuration supplies clients, secrets and callbacks.
import {connectionFailureCode} from './completion.mjs';
export {resolveCloudflareScopeConfig} from './scope-config.mjs';

// Generated plugins cannot add arbitrary token endpoints to this registry.
const GOOGLE_SCOPES = Object.freeze({
  'identity.read':'openid',
  'gmail.read':'https://www.googleapis.com/auth/gmail.readonly',
  'drive.read':'https://www.googleapis.com/auth/drive.readonly',
  'drive.write':'https://www.googleapis.com/auth/drive.file',
  'sheets.read':'https://www.googleapis.com/auth/spreadsheets.readonly',
  'sheets.write':'https://www.googleapis.com/auth/spreadsheets',
  'calendar.read':'https://www.googleapis.com/auth/calendar.events.readonly',
  'calendar.write':'https://www.googleapis.com/auth/calendar.events'
});
async function jsonResponse(response, code) {
  if (!response.ok) throw Error(code + '_' + response.status);
  const value = await response.json();
  if (value.error) throw Error(code + '_rejected');
  return value;
}
function tokenFields(value) {
  if (typeof value.access_token !== 'string' || !value.access_token || !/^bearer$/i.test(value.token_type || '')) throw Error('provider_token_invalid');
  if (!Number.isFinite(value.expires_in) || value.expires_in <= 0) throw Error('expiring_token_required');
  return {accessToken:value.access_token, refreshToken:value.refresh_token || null, expiresIn:value.expires_in};
}
function callback(config) {
  const url = new URL(config.redirectUri);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw Error('callback_configuration_invalid');
  if (!config.clientId || !config.clientSecret) throw Error('provider_not_configured');
  return url.href;
}
export function googleAdapter(config, request = (...args)=>globalThis.fetch(...args)) {
  const redirectUri = callback(config);
  return {
    id:'google',
    authorization({state, challenge, actions}) {
      // Empty actions are identity-only consent (openid/email), never implicit Google data access.
      if (!Array.isArray(actions) || actions.some(a => !Object.hasOwn(GOOGLE_SCOPES, a))) throw Error('unsupported_action');
      const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      url.search = new URLSearchParams({client_id:config.clientId, redirect_uri:redirectUri, response_type:'code',
        scope:[...new Set(['openid','email',...actions.map(a => GOOGLE_SCOPES[a])])].join(' '),
        state, code_challenge:challenge, code_challenge_method:'S256', access_type:'offline',
        prompt:'consent select_account', include_granted_scopes:'true'}).toString();
      return url.href;
    },
    async refresh({refreshToken, actions}) {
      const value = await jsonResponse(await request('https://oauth2.googleapis.com/token', {
        method:'POST', redirect:'manual', signal:AbortSignal.timeout(15000),
        body:new URLSearchParams({client_id:config.clientId, client_secret:config.clientSecret,
          grant_type:'refresh_token', refresh_token:refreshToken})
      }), 'google_refresh');
      const scopes = typeof value.scope === 'string' ? new Set(value.scope.split(/\s+/)) : null;
      return {...tokenFields(value), grantedActions:actions.filter(a => !scopes || scopes.has(GOOGLE_SCOPES[a]))};
    },
    async revoke({refreshToken, accessToken}) {
      const response = await request('https://oauth2.googleapis.com/revoke', {
        method:'POST', redirect:'manual', signal:AbortSignal.timeout(15000),
        body:new URLSearchParams({token:refreshToken || accessToken})
      });
      if (!response.ok) throw Error('google_revoke_failed');
    },
    async exchange({code, verifier, actions}) {
      const value = await jsonResponse(await request('https://oauth2.googleapis.com/token', {
        method:'POST', redirect:'manual', signal:AbortSignal.timeout(15000),
        body:new URLSearchParams({client_id:config.clientId, client_secret:config.clientSecret, redirect_uri:redirectUri,
          grant_type:'authorization_code', code, code_verifier:verifier})
      }), 'google_exchange');
      const tokens = tokenFields(value);
      const identity = await jsonResponse(await request('https://openidconnect.googleapis.com/v1/userinfo', {
        redirect:'manual', signal:AbortSignal.timeout(15000), headers:{Authorization:'Bearer '+tokens.accessToken}
      }), 'google_identity');
      if (typeof identity.sub !== 'string' || !identity.sub) throw Error('provider_identity_invalid');
      const scopes = new Set(String(value.scope || '').split(/\s+/));
      return {...tokens, subject:identity.sub,
        verifiedEmail:identity.email_verified===true&&typeof identity.email==='string'&&
          /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identity.email)&&identity.email.length<=254
          ?identity.email.toLowerCase():null,
        label:identity.email_verified === true ? String(identity.email || identity.sub) : identity.sub,
        grantedActions:actions.filter(a => scopes.has(GOOGLE_SCOPES[a]))};
    }
  };
}

async function githubRequest(url,options){const response=await globalThis.fetch(url,{...options,redirect:'manual'});if(response.status>=300&&response.status<400){let kind='missing';try{const target=new URL(response.headers.get('Location'),url);kind=target.origin!=='https://github.com'?'external':target.pathname==='/login/oauth/access_token'?'token':target.pathname.startsWith('/login')?'login':'other';}catch{}throw TypeError('github_token_redirect_'+kind);}return response;}
export function githubAdapter(config, request = githubRequest) {
  const redirectUri = callback(config);
  return {
    id:'github',
    async connectionTest({accessToken}) {
      const verified=await this.repositories({accessToken});
      const repository='www-infinity4/QuantaPhi';
      if(!verified.repositories.some(r=>r.name===repository&&r.permissions.write))throw Error('repository_write_not_verified');
      const headers={Authorization:'Bearer '+accessToken,Accept:'application/vnd.github+json','Content-Type':'application/json','User-Agent':'Bubbles-User-Connections','X-GitHub-Api-Version':'2022-11-28'};
      const call=async(path,body)=>jsonResponse(await request('https://api.github.com/repos/'+repository+path,{method:body?'POST':'GET',headers,redirect:'manual',signal:AbortSignal.timeout(15000),...(body?{body:JSON.stringify(body)}:{})}),'github_test');
      const repo=await call(''),base=await call('/git/ref/heads/'+encodeURIComponent(repo.default_branch));
      if(!/^[a-f0-9]{40}$/.test(base.object?.sha||''))throw Error('provider_response_invalid');
      const branch='bubbles-connection-test-'+crypto.randomUUID();
      await call('/git/refs',{ref:'refs/heads/'+branch,sha:base.object.sha});
      const content=btoa('# Bubbles GitHub connection test\n\nVerified an authenticated write from the Bubbles account connector.\nGenerated at '+new Date().toISOString()+'\n');
      const response=await request('https://api.github.com/repos/'+repository+'/contents/test-receipt.md',{method:'PUT',headers,redirect:'manual',signal:AbortSignal.timeout(15000),body:JSON.stringify({message:'Record Bubbles authenticated connection test',branch,content})});
      const receipt=await jsonResponse(response,'github_test');
      if(!/^[a-f0-9]{40}$/.test(receipt.commit?.sha||''))throw Error('provider_response_invalid');
      return {repository,branch,commit:receipt.commit.sha,url:'https://github.com/'+repository+'/commit/'+receipt.commit.sha,status:'commit_verified'};
    },
    async createPrivateBackupRepository({accessToken}) {
      // This method is invoked only after a real user explicitly requests one
      // repository on their own GitHub account. It may require GitHub App
      // Repository creation permission and repository installation access.
      const headers={Authorization:'Bearer '+accessToken,Accept:'application/vnd.github+json',
        'Content-Type':'application/json','User-Agent':'Bubbles-User-Connections',
        'X-GitHub-Api-Version':'2022-11-28'};
      const response=await request('https://api.github.com/user/repos',{
        method:'POST',headers,redirect:'manual',signal:AbortSignal.timeout(15000),
        body:JSON.stringify({name:'infinity-starcoins-backup',private:true,auto_init:true,
          description:'Private StarCoin history mirror, verified against QuantaPhi Cloudflare D1',has_issues:false,has_wiki:false})
      });
      if(response.status===403)throw Error('github_repository_creation_permission_required');
      if(response.status===422)throw Error('github_repository_already_exists');
      if(response.status!==201)throw Error('github_repository_creation_unavailable');
      const created=await response.json();
      if(created.private!==true||!/^[-A-Za-z0-9_.]+\/infinity-starcoins-backup$/.test(created.full_name||''))
        throw Error('github_repository_creation_unverified');
      const verified=await this.repositories({accessToken});
      const installed=verified.repositories.some(repo=>repo.name===created.full_name&&repo.private&&repo.permissions.write);
      return {repository:created.full_name,url:created.html_url,
        status:installed?'ready_to_back_up':'needs_github_app_repository_installation',
        private:true};
    },
    // Create only for the verified GitHub subject attached to this wallet.
    // The user has already approved the backup connection in Bubbles setup.
    // Colliding names are never adopted or overwritten implicitly.
    async createOwnedPrivateLedgerRepository({accessToken,repositoryName,expectedSubject}) {
      if(!/^infinity-wallet-backup-[a-f0-9]{16}$/.test(repositoryName||'')||
        !/^[1-9]\d{0,19}$/.test(String(expectedSubject||'')))throw Error('backup_invalid_request');
      const headers={Authorization:'Bearer '+accessToken,Accept:'application/vnd.github+json',
        'Content-Type':'application/json','User-Agent':'Bubbles-User-Connections',
        'X-GitHub-Api-Version':'2022-11-28'};
      const me=await jsonResponse(await request('https://api.github.com/user',{
        headers,redirect:'error',signal:AbortSignal.timeout(15000)}),'github_identity');
      if(!Number.isSafeInteger(me.id)||String(me.id)!==String(expectedSubject)||
        !/^[A-Za-z0-9-]{1,39}$/.test(me.login||''))throw Error('github_account_identity_mismatch');
      const response=await request('https://api.github.com/user/repos',{
        method:'POST',headers,redirect:'error',signal:AbortSignal.timeout(15000),
        body:JSON.stringify({name:repositoryName,private:true,auto_init:true,
          description:'Private Bubbles wallet evidence; Cloudflare is authoritative',
          has_issues:false,has_wiki:false,has_projects:false})});
      if(response.status===403)throw Error('github_repository_creation_permission_required');
      if(response.status===422)throw Error('github_repository_name_collision_review_required');
      if(response.status!==201)throw Error('github_repository_creation_unavailable');
      const created=await response.json();
      const fullName=me.login+'/'+repositoryName;
      if(created.private!==true||created.full_name!==fullName||
        created.owner?.id!==me.id||created.name!==repositoryName||
        !Number.isSafeInteger(created.id)||created.id<=0)
        throw Error('github_repository_creation_unverified');
      return {repository:fullName,repositoryId:created.id,status:'created_private',private:true};
    },
    async repositories({accessToken}) {
      const headers={Authorization:'Bearer '+accessToken,Accept:'application/vnd.github+json','User-Agent':'Bubbles-User-Connections','X-GitHub-Api-Version':'2022-11-28'};
      const read=async path=>jsonResponse(await request('https://api.github.com'+path,{headers,redirect:'manual',signal:AbortSignal.timeout(15000)}),'github_repositories');
      const catalog=await read('/user/installations?per_page=100');
      if(!Array.isArray(catalog.installations))throw Error('provider_response_invalid');
      const repositories=[];
      for(const installation of catalog.installations.slice(0,20)){
        if(!Number.isSafeInteger(installation.id)||installation.id<=0)continue;
        const data=await read('/user/installations/'+installation.id+'/repositories?per_page=100');
        if(!Array.isArray(data.repositories))throw Error('provider_response_invalid');
        for(const repo of data.repositories){
          if(!Number.isSafeInteger(repo.id)||!/^[-A-Za-z0-9_.]+\/[-A-Za-z0-9_.]+$/.test(repo.full_name||''))continue;
          repositories.push({id:repo.id,name:repo.full_name,installationId:installation.id,private:repo.private===true,permissions:{read:repo.permissions?.pull===true,write:repo.permissions?.push===true,admin:repo.permissions?.admin===true}});
        }
      }
      return {repositories,truncated:Number(catalog.total_count)>20||Number(catalog.total_count)>catalog.installations.length};
    },
    authorization({state, challenge, actions}) {
      if (actions.some(a => !['repository.read','repository.fork','repository.write'].includes(a))) throw Error('unsupported_action');
      const url = new URL('https://github.com/login/oauth/authorize');
      // GitHub App permissions are configured on the App and installation.
      // Never request broad OAuth-App `repo` scope as a visitor shortcut.
      url.search = new URLSearchParams({client_id:config.clientId, redirect_uri:redirectUri, state,
        code_challenge:challenge, code_challenge_method:'S256'}).toString();
      return url.href;
    },
    async refresh({refreshToken, actions}) {
      const value = await jsonResponse(await request('https://github.com/login/oauth/access_token', {
        method:'POST', redirect:'manual', signal:AbortSignal.timeout(15000), headers:{Accept:'application/json','User-Agent':'Bubbles-User-Connections'},
        body:new URLSearchParams({client_id:config.clientId, client_secret:config.clientSecret,
          grant_type:'refresh_token', refresh_token:refreshToken})
      }), 'github_refresh');
      const tokens = tokenFields(value);
      if (!tokens.refreshToken) throw Error('github_rotation_incomplete');
      return {...tokens, grantedActions:[...actions]};
    },
    async revoke({accessToken}) {
      const response = await request('https://api.github.com/applications/'+encodeURIComponent(config.clientId)+'/token', {
        method:'DELETE', redirect:'manual', signal:AbortSignal.timeout(15000),
        headers:{Authorization:'Basic '+btoa(config.clientId+':'+config.clientSecret),
          Accept:'application/vnd.github+json', 'Content-Type':'application/json', 'User-Agent':'Bubbles-User-Connections'},
        body:JSON.stringify({access_token:accessToken})
      });
      if (!response.ok && response.status !== 404) throw Error('github_revoke_failed');
    },
    async exchange({code, verifier}) {
      const value = await jsonResponse(await request('https://github.com/login/oauth/access_token', {
        method:'POST', redirect:'manual', signal:AbortSignal.timeout(15000), headers:{Accept:'application/json','User-Agent':'Bubbles-User-Connections'},
        body:new URLSearchParams({client_id:config.clientId, client_secret:config.clientSecret, redirect_uri:redirectUri, code, code_verifier:verifier})
      }), 'github_exchange');
      const tokens = tokenFields(value);
      const identity = await jsonResponse(await request('https://api.github.com/user', {
        redirect:'manual', signal:AbortSignal.timeout(15000),
        headers:{Authorization:'Bearer '+tokens.accessToken, Accept:'application/vnd.github+json', 'User-Agent':'Bubbles-User-Connections'}
      }), 'github_identity');
      if (!Number.isSafeInteger(identity.id) || identity.id <= 0) throw Error('provider_identity_invalid');
      // Identity is not repository authority. A repository-selection adapter
      // must verify installation membership and effective permissions first.
      return {...tokens, subject:String(identity.id), label:String(identity.login), grantedActions:[]};
    }
  };
}

// Cloudflare OAuth is separate from Cloudflare Access and from a StarQuest
// wallet credential. It grants only the permissions the account owner approves.
// Server tokens are encrypted in the existing user-scoped Durable Object vault.
const CLOUDFLARE_SCOPES=Object.freeze({
  'account.read':['user-details.read','memberships.read'],
  'projects.build':['workers-scripts.admin','d1.write','page.write'],
  'ledger.read':['d1.read'],
  // One owner-approved full PROJECT toolkit. Not billing, membership changes,
  // API-token administration, or arbitrary account-level impersonation.
  'projects.full':[
    'workers-scripts.admin','workers-routes.read','workers-routes.write',
    'd1.read','d1.write','page.read','page.write',
    'workers-kv-storage.read','workers-kv-storage.write',
    'workers-r2.read','workers-r2.write',
    'queues.read','queues.write',
    'ai.read','ai.write','browser-rendering.read','browser-rendering.write',
    'containers.read','containers.write','workers-observability.read',
    'dns.read','dns.write'
  ]
});
const FULL_ACTION='owner.full';
// A single request for the exact server-provisioned client scope inventory.
// Do not infer authorization from the global Cloudflare scope catalog.
const cfScopes=(actions,allowlist)=>{
 const all=allowlist?Array.from(allowlist):[];
 return [...new Set(actions.flatMap(action=>{
  if(action===FULL_ACTION){
   if(all.length<25||all.length>1000)throw Error('cloudflare_client_scopes_unavailable');
   return all;
  }
  if(!Object.hasOwn(CLOUDFLARE_SCOPES,action))throw Error('unsupported_action');
  return CLOUDFLARE_SCOPES[action];
 }))];
};
// Cloudflare OAuth clients may request only scopes registered on THAT client.
// The ChatGPT Cloudflare plugin's grant cannot be reused by Bubbles.
// Set this allowlist from the Bubbles OAuth application's verified client
// registration, not from a guessed global list of available API scopes.
export function cloudflareAvailableActions(approvedScopes) {
  const allowed=new Set(String(approvedScopes||'').split(/[\s,]+/).filter(Boolean));
  const actions=Object.keys(CLOUDFLARE_SCOPES).filter(action=>
    CLOUDFLARE_SCOPES[action].every(scope=>allowed.has(scope)));
  if(allowed.size>=25&&allowed.size<=1000)actions.push(FULL_ACTION);
  return actions;
}
export function cloudflareScopeInventory(allowedScopes){
  const configured=new Set(String(allowedScopes||'').split(/[\s,]+/).filter(Boolean));
  const available=cloudflareAvailableActions(allowedScopes);
  const loginActions=available.includes(FULL_ACTION)?[FULL_ACTION]:
    ['account.read','projects.build','ledger.read','projects.full']
    .filter(action=>available.includes(action));
  const requested=cfScopes(loginActions,configured);
  return Object.freeze({
    serverAllowlistCount:configured.size,
    signInRequestScopeCount:requested.length,
    // This is not a verified registration count: the OAuth management API may
    // require a separate OAuth Client Read permission.
    clientRegistrationVerified:false
  });
}
const cfGranted=(actions,scope,allowlist)=>actions.filter(action=>
 action===FULL_ACTION
  ? allowlist?.size>=25&&Array.from(allowlist).every(s=>scope.has(s))
  : CLOUDFLARE_SCOPES[action]?.every(s=>scope.has(s)));
export function cloudflareAdapter(config,request=(...args)=>globalThis.fetch(...args)){
  const redirectUri=callback(config);
  const approvedScopes=config.allowedScopes===undefined?null:
    new Set(String(config.allowedScopes||'').split(/[\s,]+/).filter(Boolean));
  const basic='Basic '+btoa(config.clientId+':'+config.clientSecret);
  const form=fields=>({method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{Authorization:basic,'Content-Type':'application/x-www-form-urlencoded',Accept:'application/json'},
    body:new URLSearchParams(fields)});
  // Only reflect standardized OAuth errors, never provider descriptions,
  // tokens, codes, or arbitrary response text. Both token paths use this.
  const tokenResponse=async(response,stage)=>{
    const reader=response.body?.getReader();
    const chunks=[];let size=0;
    if(!reader)throw Error('provider_response_invalid');
    try {
      while(true){
        const {done,value}=await reader.read();if(done)break;
        size+=value.byteLength;
        if(size>65536){await reader.cancel();throw Error('provider_response_too_large');}
        chunks.push(value);
      }
    } finally {reader.releaseLock();}
    const bytes=new Uint8Array(size);let offset=0;
    for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
    let value;try{value=JSON.parse(new TextDecoder().decode(bytes));}catch{
      throw Error(response.ok?'provider_response_invalid':stage+'_'+response.status);
    }
    if(!value||typeof value!=='object'||Array.isArray(value))throw Error('provider_response_invalid');
    const allowed=new Set(['invalid_client','invalid_grant','invalid_scope','invalid_request',
      'unauthorized_client','unsupported_grant_type','server_error','temporarily_unavailable']);
    if(!response.ok||value?.error){
      const suffix=allowed.has(value?.error)?'_'+value.error:'';
      throw Error(stage+'_'+(response.ok?'rejected':response.status)+suffix);
    }
    return value;
  };
  const tokens=async fields=>tokenFields(await jsonResponse(
    await request('https://dash.cloudflare.com/oauth2/token',form(fields)),'cloudflare_exchange'));
  const withScope=(token,value,actions)=>{
    const scopes=new Set(String(value.scope||'').trim().split(/\s+/).filter(Boolean));
    return {...token,grantedActions:cfGranted(actions,scopes,approvedScopes)};
  };
  return {
    id:'cloudflare',
    async checkClient(){
      // Cloudflare validates the existing confidential client while rejecting
      // this deliberately fictitious grant. No person is signed in and no
      // real state or user code is submitted to the provider.
      try {
        await tokenResponse(await request('https://dash.cloudflare.com/oauth2/token',
          form({grant_type:'authorization_code',client_id:config.clientId,redirect_uri:redirectUri,
            code:'bubbles-setup-probe-'+crypto.randomUUID(),
            code_verifier:crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','')})),
          'cloudflare_exchange');
        return {status:'unverified',reason:'unexpected_provider_response'};
      } catch(error) {
        const reason=connectionFailureCode(error);
        return {status:/^cloudflare_exchange_(?:[45]\d{2}|rejected)_invalid_grant$/.test(reason)
          ?'client_accepted':/^cloudflare_exchange_(?:[45]\d{2}|rejected)_invalid_client$/.test(reason)
            ?'client_rejected':'unverified',reason};
      }
    },
    async accounts({accessToken}){
      // This endpoint uses only the connected user's encrypted token. No platform
      // account token, user-supplied URL or arbitrary account identifier is used.
      const accounts=[],seen=new Set();
      for(let page=1;page<=5;page++){
        const url='https://api.cloudflare.com/client/v4/accounts?page='+page+'&per_page=50';
        const response=await request(url,{redirect:'manual',signal:AbortSignal.timeout(15000),
          headers:{Authorization:'Bearer '+accessToken,Accept:'application/json'}});
        const data=await jsonResponse(response,'cloudflare_accounts');
        if(data.success!==true||!Array.isArray(data.result))throw Error('provider_response_invalid');
        for(const a of data.result){
          if(!/^[a-f0-9]{32}$/.test(a?.id||'')||seen.has(a.id))continue;
          seen.add(a.id);
          accounts.push({id:a.id,name:typeof a.name==='string'?a.name.slice(0,160):'Cloudflare account'});
        }
        if(!data.result_info||page>=data.result_info.total_pages)break;
      }
      return {accounts,truncated:accounts.length>=250};
    },
    authorization({state,challenge,actions}){
      if(!actions.length)throw Error('unsupported_action');
      const requested=cfScopes(actions,approvedScopes);
      if(approvedScopes && requested.some(scope=>!approvedScopes.has(scope)))
        throw Error('cloudflare_client_scopes_unavailable');
      const url=new URL('https://dash.cloudflare.com/oauth2/auth');
      url.search=new URLSearchParams({response_type:'code',client_id:config.clientId,
        redirect_uri:redirectUri,state,scope:requested.join(' '),
        code_challenge:challenge,code_challenge_method:'S256'}).toString();
      return url.href;
    },
    async exchange({code,verifier,actions}){
      const raw=await tokenResponse(await request('https://dash.cloudflare.com/oauth2/token',
        form({grant_type:'authorization_code',client_id:config.clientId,
          redirect_uri:redirectUri,code,code_verifier:verifier})),'cloudflare_exchange');
      const token=tokenFields(raw);
      // The registered Bubbles OAuth client has 386 Cloudflare API scopes,
      // including user-details.read, but no OIDC openid protocol scope.
      // The OpenID /userinfo endpoint is therefore not a valid identity
      // dependency for this client. Verify the OAuth bearer via Cloudflare's
      // User Details API instead; never use the app-owner's platform token.
      const identity=await jsonResponse(await request('https://api.cloudflare.com/client/v4/user',
        {redirect:'manual',signal:AbortSignal.timeout(15000),
          headers:{Authorization:'Bearer '+token.accessToken,Accept:'application/json'}}),'cloudflare_identity');
      if(identity?.success!==true||!/^[a-f0-9]{32}$/i.test(identity?.result?.id||''))
        throw Error('provider_identity_invalid');
      return {...withScope(token,raw,actions),subject:identity.result.id,
        label:typeof identity.result.email==='string'&&identity.result.email.length<320?
          identity.result.email:'Cloudflare account'};
    },
    async refresh({refreshToken,actions}){
      if(!refreshToken)throw Error('reconnect_required');
      const raw=await tokenResponse(await request('https://dash.cloudflare.com/oauth2/token',
        form({grant_type:'refresh_token',client_id:config.clientId,refresh_token:refreshToken})),'cloudflare_refresh');
      const token=tokenFields(raw);
      return {...withScope(token,raw,actions),refreshToken:token.refreshToken||refreshToken};
    },
    async revoke({accessToken,refreshToken}){
      const token=refreshToken||accessToken;
      const response=await request('https://dash.cloudflare.com/oauth2/revoke',
        form({token,client_id:config.clientId}));
      if(!response.ok)throw Error('cloudflare_revoke_failed');
    }
  };
}

export const CONNECTOR_REQUIREMENTS = Object.freeze({
  cloudflare:'Public Cloudflare OAuth client, account-bound consent and scoped project permissions',
  github:'Registered GitHub App, expiring user tokens, installation and repository selection',
  google:'Registered Google OAuth client, configured APIs and required consent verification',
  ebay:'Registered eBay application; approved Offer API access before enabling buyer bids',
  walmart:'Supported consumer buyer authorization and checkout integration must be verified',
  ibm:'Choose IBM product and supported project authentication before enabling actions',
  anthropic:'Supported Claude API credentials or approved integration; consumer login is not assumed API access'
});
