import {summarizeProviderVerification,summarizeGlobalIdentity} from './bubbles-provider-verification.mjs';
const API = '/api/bubbles/connections';
const GOOGLE_HANDOFF_TIMEOUT_MS=45000;
const CLOUDFLARE_HANDOFF_TIMEOUT_MS=45000;
const NAMES = {cloudflare:'Cloudflare',google:'Google',github:'GitHub',ebay:'eBay',walmart:'Walmart',ibm:'IBM',anthropic:'Anthropic'};
export function availableCloudflareLoginActions(provider) {
  if(provider?.id!=='cloudflare'||provider.configured!==true||!Array.isArray(provider.actions))return [];
  return ['account.read','projects.build','ledger.read','projects.full'].filter(action=>provider.actions.includes(action));
}

export function providerAuthorizationActions(provider) {
  if(!provider?.configured)return [];
  if(provider.id!=='cloudflare')return provider.id==='github'?['repository.read']:[];
  const available=provider.authorizationActions??provider.actions;
  const required=['account.read','projects.build','ledger.read','projects.full'];
  if(Array.isArray(available)&&available.includes('owner.full'))return ['owner.full'];
  return Array.isArray(available)?required.filter(action=>available.includes(action)):
    provider.fullProjectConfigured===false||provider.scopeSetupRequired===true?['account.read']:required;
}
export async function resolveConnectorWalletToken(root=window){
  const bridge=root.QuantaCloudConnection;
  // An already saved device credential does not depend on third-party
  // storage or the legacy iframe. The server still verifies the bearer.
  if(bridge?.hasCredential?.()===true){
    const local=await bridge.resolveDeviceToken?.();
    if(/^sq_[A-Za-z0-9_-]{32,}$/.test(local||''))return local;
  }
  const recovery=bridge?.ready;
  if(recovery)await recovery;
  const resolved=await bridge?.resolveDeviceToken?.();
  if(/^sq_[A-Za-z0-9_-]{32,}$/.test(resolved||''))return resolved;
  if(bridge?.resolveDeviceToken)throw Error('verified_wallet_required');
  for(const Wallet of [root.InfinityCloudWallet,root.InfinityUnifiedWallet]){
    if(!Wallet)continue;
    try{return new Wallet().token();}catch{}
  }
  throw Error('verified_wallet_required');
}
export function connectionCodeMessage(error) {
  const messages={
    verified_wallet_required:'This browser has no verified wallet session. Open Account Connections in the browser that holds your existing wallet.',
    too_many_requests:'Wait ten seconds before creating another code.',
    wallet_validation_unavailable:'The connection service cannot reach the wallet verification service. Code creation is blocked until that connection is restored.',
    origin_not_allowed:'The connection request was rejected because its website origin was not accepted. Open Account Connections on https://quantaphi.org.',
    connection_operation_failed:'The server failed while verifying the wallet or creating the code (connection_operation_failed). This needs a service repair.',
    connections_not_configured:'The account connection service setup is incomplete (connections_not_configured).',
    connection_response_invalid:'The connection endpoint returned an unreadable response (connection_response_invalid).',
    connection_timeout:'The connection check timed out after ten seconds. Chat is still available; try again.',
    TimeoutError:'The connection request timed out. Check your connection and try once more.',
    AbortError:'The connection request was interrupted. Try once more.',
    TypeError:'The connection request could not reach the service. Check your connection and try once more.'
  };
  return messages[error?.message]||messages[error?.name]||'Code creation failed (account_connection_unavailable). The service needs further diagnosis.';
}
export function providerSignInErrorMessage(code,provider='cloudflare'){
  const value=String(code||'');
  const providerName=NAMES[provider]||'account';
  if(value==='callback_session_mismatch'||value==='verified_wallet_required')
    return 'Bubbles could not verify this browser session. Return to the original Bubbles browser and sign in again.';
  if(value==='state_invalid_or_used'||value==='state_expired')
    return 'This authorization was already used or expired. Start a new '+providerName+' authorization.';
  if(value==='connection_timeout')
    return providerName+' sign-in timed out. Try again.';
  if(/^google_(?:exchange|identity|refresh)_3\d{2}$/.test(value))
    return 'Google returned an unexpected redirect during secure authorization. Bubbles blocked it to protect your credentials. Diagnostic: '+value+'.';
  if(/^google_exchange_(?:[45]\d{2}|rejected)$/.test(value))
    return 'Google rejected the token exchange. Diagnostic: '+value+'.';
  if(/^google_identity_(?:[45]\d{2}|rejected)$/.test(value))
    return 'Google issued a token, but Bubbles could not verify the account. Diagnostic: '+value+'.';
  if(/^cloudflare_exchange_(?:[45]\d{2}|rejected)_invalid_client$/.test(value))
    return 'Cloudflare rejected the Bubbles OAuth client credentials. The server client configuration needs repair. Diagnostic: '+value+'.';
  if(/^cloudflare_exchange_(?:[45]\d{2}|rejected)_invalid_grant$/.test(value))
    return 'Cloudflare rejected the authorization code or PKCE verification. Start a fresh sign-in. Diagnostic: '+value+'.';
  if(/^cloudflare_(?:exchange|refresh)_(?:[45]\d{2}|rejected)(?:_(?:invalid_client|invalid_grant|invalid_scope|invalid_request|unauthorized_client|unsupported_grant_type|server_error|temporarily_unavailable))?$/.test(value))
    return 'Cloudflare could not complete the token exchange. Diagnostic: '+value+'.';
  if(/^cloudflare_identity_[45]\d{2}$/.test(value))
    return 'Cloudflare issued a token, but its User Details API could not verify the account. Diagnostic: '+value+'.';
  if(['provider_response_invalid','provider_identity_invalid','provider_token_invalid','expiring_token_required','provider_response_too_large','vault_key_unavailable','vault_key_invalid'].includes(value))
    return 'Bubbles could not verify or securely save the account connection. Diagnostic: '+value+'.';
  if(/^connection_complete_(?:state|exchange|seal|store|handoff_read|handoff_decrypt|handoff_store|receipt_seal|receipt_store|unknown)_(?:timeout|type|internal)_(?:token_redirect|login_redirect|external_redirect|other_redirect|receiver|context|redirect|headers|url|timeout|network|function|unknown)$/.test(value))
    return 'Bubbles could not finish the account connection. Diagnostic: '+value+'.';
  if(value==='connection_operation_failed')
    return providerName+' returned to Bubbles, but Bubbles could not complete the account connection. Please retry; the connector needs repair if this repeats.';
  if(value==='cloudflare_client_scopes_unavailable')
    return 'The Bubbles Cloudflare OAuth application requires configuration before this permission can be authorized.';
  if(value==='provider_not_configured')
    return 'The Bubbles '+providerName+' OAuth application requires configuration before this permission can be authorized.';
  if(value==='provider_response_invalid'||value==='provider_identity_invalid'||value.startsWith('cloudflare_exchange'))
    return 'Cloudflare did not return a usable authorization. Retry the Bubbles Cloudflare connection.';
  return 'Bubbles could not confirm the authorization. Retry '+providerName+' sign-in.';
}
// One active OAuth attempt per browser window.
const oauthOwners=new WeakMap();
export class AccountConnections {
  constructor({token,request = (...args)=>fetch(...args),root = window,timeoutMs=10000}) {
    this.token=token;this.request=request;this.root=root;this.pending=null;this.timeoutMs=Math.max(1,Number(timeoutMs)||10000);
  }
  async call(path,body,timeoutMs=this.timeoutMs) {
    // Cover wallet readiness, the network request AND JSON parsing. AbortController
    // alone cannot settle a hung bridge or a fetch mock that ignores abort.
    const controller=new AbortController();
    let timer;
    const attempt=async()=>{
      const credential=path==='/pair/redeem'?'':await this.token();
      if(controller.signal.aborted)
        throw Error('connection_timeout');
      const response=await this.request(API+path,{method:body?'POST':'GET',cache:'no-store',
        headers:{...(credential?{Authorization:'Bearer '+credential}:{}),...(body?{'Content-Type':'application/json'}:{})},
        ...(body?{body:JSON.stringify(body)}:{}),signal:controller.signal});
      let data;
      try {data=await response.json();} catch {throw Error('connection_response_invalid');}
      if(!response.ok||!data.ok)throw Error(data.error||'account_connection_unavailable');
      return data;
    };
    try {
      return await Promise.race([attempt(),new Promise((_,reject)=>{
        timer=setTimeout(()=>{controller.abort();reject(Error('connection_timeout'));},timeoutMs);
      })]);
    } finally {clearTimeout(timer);}
  }
  readPendingHandoff() {
    if(oauthOwners.has(this.root)&&
       oauthOwners.get(this.root)!==this)return null;
    try{
      const saved=JSON.parse(this.root.sessionStorage?.getItem('bubbles:oauth-pending:v1')||'null');
      if(saved&&['github','google','cloudflare'].includes(saved.provider)&&
        /^[A-Za-z0-9_-]{43}$/.test(saved.state)&&Number.isFinite(saved.expiresAt)&&
        saved.expiresAt>Date.now()&&saved.expiresAt<=Date.now()+300000&&saved.flow==='same-window')return saved;
    }catch{}
    this.clearPendingHandoff();
    return null;
  }
  clearPendingHandoff() {
    try{this.root.sessionStorage?.removeItem('bubbles:oauth-pending:v1');}catch{}
  }
  trackHandoff({provider,state,expiresAt},popup,onComplete) {
    const expiredMessage='Authorization was not completed within five minutes. Start again and tap Authorize on '+(NAMES[provider]||provider)+'.';
    const pending={timer:null,pollTimer:null,polling:false,finished:false,onReturn:null,popup};
    this.pending=pending;
    const finish=(error,account)=>{
      if(this.pending!==pending||pending.finished)return;
      pending.finished=true;
      this.cleanup();
      this.clearPendingHandoff();
      try{popup?.close();}catch{}
      onComplete(error,account);
    };
    const poll=async()=>{
      if(this.pending!==pending||pending.polling||pending.finished)return;
      pending.polling=true;
      try{
        const input={provider,state};
        const timeoutMs=provider==='google'?Math.max(this.timeoutMs,GOOGLE_HANDOFF_TIMEOUT_MS):
          provider==='cloudflare'?Math.max(this.timeoutMs,CLOUDFLARE_HANDOFF_TIMEOUT_MS):this.timeoutMs;
        let data=state?await this.call('/handoff/status',input):
          await this.call('/handoff/'+provider+'/resume',{},timeoutMs);
        if(state&&data.status==='received')data=await this.call('/handoff/finish',input,timeoutMs);
        if(data.status==='connected'&&data.account)finish(null,data.account);
        else if(data.status==='declined')finish(Error('Account authorization was declined.'));
        else if(data.status==='expired')finish(Error(expiredMessage));
        else if(data.status==='missing')finish(Error('No recent '+(NAMES[provider]||provider)+' return matched this wallet session. Use the browser and Bubbles wallet that started sign-in, or start again here.'));
      }catch(error){
        // Callback/code exchange failures cannot be cured by polling. Surface a
        // recoverable, sanitized error now rather than waiting five minutes and
        // incorrectly reporting that the user never authorized the account.
        const code=String(error?.message||'');
        if(!['connection_timeout','AbortError','TimeoutError','TypeError','refresh_in_progress'].includes(code)){
          finish(Error(providerSignInErrorMessage(code,provider)));
        }
      }finally{
        pending.polling=false;
        if(this.pending===pending&&!pending.finished)
          pending.pollTimer=this.root.setTimeout(()=>void poll(),2500);
      }
    };
    pending.onReturn=()=>{
      if(this.pending!==pending||pending.finished)return;
      // A closed popup is not a failed authorization: the provider callback
      // may still be sealing its receipt on the server when focus returns.
      // Keep polling the wallet-bound handoff until its verified result,
      // explicit cancellation, or the original five-minute expiry.
      void poll();
    };
    this.root.addEventListener?.('focus',pending.onReturn);
    this.root.addEventListener?.('pageshow',pending.onReturn);
    this.root.document?.addEventListener?.('visibilitychange',pending.onReturn);
    pending.timer=this.root.setTimeout(()=>finish(Error(expiredMessage)),
      Math.max(1,expiresAt-Date.now()));
    void poll();
  }
  resumePending(onComplete,{recoverGoogle=false,recoverCloudflare=false}={}) {
    if(this.pending||oauthOwners.has(this.root))return false;
    const recoveryProvider=recoverGoogle?'google':recoverCloudflare?'cloudflare':null;
    const saved=this.readPendingHandoff()||(recoveryProvider?{provider:recoveryProvider,expiresAt:Date.now()+300000}:null);
    if(!saved)return false;
    oauthOwners.set(this.root,this);
    this.trackHandoff(saved,null,onComplete);
    return true;
  }
  async connect(provider,actions,onComplete,options={}) {
    if(this.pending||oauthOwners.has(this.root))
      throw Error('Finish the current sign-in window first.');
    oauthOwners.set(this.root,this);
    // Open synchronously on the user's tap where supported. Android WebViews
    // may block window.open; use same-window navigation with session-bound
    // short-lived state as a fallback, never a provider code or wallet token.
    // Navigate the initiating browser directly. Android Chrome/PWA/WebView must
    // never receive an empty popup while /start is resolving asynchronously.
    // The callback resumes from this tab's sealed short-lived session state.
    const sameWindow=options.preferPopup===true?false:Boolean(this.root.location?.assign&&this.root.sessionStorage);
    let popup=null;
    try{
    if(!sameWindow){
      try{popup=this.root.open?.('about:blank','bubbles-account-connect','popup,width=520,height=720')||null;}catch{}
      if(!popup)throw Error('This viewer cannot open sign-in. Open Account Connections in Chrome.');
    }
      const result=await this.call('/start',{provider,actions});
      const authorization=new URL(result.authorizationUrl),state=authorization.searchParams.get('state');
      const expectedHost=provider==='google'?'accounts.google.com':provider==='github'?'github.com':provider==='cloudflare'?'dash.cloudflare.com':'';
      if(authorization.protocol!=='https:'||authorization.hostname!==expectedHost||authorization.port||
         !/^[A-Za-z0-9_-]{43}$/.test(state||''))throw Error('Sign-in address rejected.');
      const returnPath=this.root.location?.pathname==='/bubbles-accounts.html'?'/bubbles-accounts.html':'/bubbles.html';
      const saved={provider,state,returnPath,flow:sameWindow?'same-window':'popup',expiresAt:Date.now()+Math.min(300,Math.max(1,Number(result.expiresIn)||300))*1000};
      try{this.root.sessionStorage?.setItem('bubbles:oauth-pending:v1',JSON.stringify(saved));}
      catch{if(!popup)throw Error('This viewer cannot preserve sign-in. Open Account Connections in Chrome.');}
      this.trackHandoff(saved,popup,onComplete);
      if(sameWindow)this.root.location.assign(authorization.href);
      else popup.location.href=authorization.href;
    }catch(error){
      try{popup?.close();}catch{}
      this.cleanup();
      this.clearPendingHandoff();
      throw error;
    }finally{
      if(!this.pending&&oauthOwners.get(this.root)===this)
        oauthOwners.delete(this.root);
    }
  }
  cancelConnect() {
    if(oauthOwners.get(this.root)!==this||!this.pending)return;
    const pending=this.pending;
    this.cleanup();
    this.clearPendingHandoff();
    try{pending?.popup?.close();}catch{}
  }
  cleanup() {
    const pending=this.pending;
    if(!pending)return;
    this.pending=null;
    if(oauthOwners.get(this.root)===this)
      oauthOwners.delete(this.root);
    if(pending.timer)this.root.clearTimeout(pending.timer);
    if(pending.pollTimer)this.root.clearTimeout(pending.pollTimer);
    if(pending.onReturn){
      this.root.removeEventListener?.('focus',pending.onReturn);
      this.root.removeEventListener?.('pageshow',pending.onReturn);
      this.root.document?.removeEventListener?.('visibilitychange',pending.onReturn);
    }
  }
}
function element(tag,text,className='') {
  const node=document.createElement(tag);node.textContent=text;if(className)node.className=className;return node;
}
export function mountGlobalIdentity(container,{copyText=text=>navigator.clipboard.writeText(text)}={}){
 const card=element('article','','ba-verification-row'),number=element('output',''),
   status=element('p','Check your account to view its number.','ba-muted'),copy=element('button','Copy account number','ba-control');
 number.id='bubblesGlobalUserId';number.style.overflowWrap='anywhere';number.style.display='block';
 number.style.fontSize='1.125rem';number.style.lineHeight='1.65';number.style.letterSpacing='.04em';
 number.setAttribute('aria-label','New World ID account number');
 status.setAttribute('role','status');copy.type='button';copy.disabled=true;
 let activeNumber='';
 copy.addEventListener('click',async()=>{
  const value=activeNumber;if(!value)return;
  try{await copyText(value);if(activeNumber===value)status.textContent='Account number copied.';}
  catch{if(activeNumber===value)status.textContent='Clipboard unavailable. Select the number to copy it.';}
 });
 card.append(element('h3','New World ID'),
  element('p','Your QuantaPhi account number stays the same across your enrolled devices. Sign-in still requires your account credentials.','ba-muted'),number,copy,status);
 container.append(card);
 return {render(session){
  const id=summarizeGlobalIdentity(session);activeNumber=id?.number||'';
  number.textContent=activeNumber;copy.disabled=!id;
  status.textContent=id?'Verified account number.':
   'Account number unavailable until this account check succeeds. Use Check connected accounts to retry.';
 }};
}
export function mountConnections(container,{token}) {
  const sessionKey='bubbles:connector-session:v1';
  const returnProvider=new URLSearchParams(window.location?.search||'').get('return');
  const recoverGoogle=returnProvider==='google';
  const recoverCloudflare=returnProvider==='cloudflare';
  const clearProviderReturn=()=>{
    if(!recoverGoogle&&!recoverCloudflare)return;
    try{
      const url=new URL(window.location.href);
      url.searchParams.delete('return');
      window.history.replaceState(window.history.state,'',url.href);
    }catch{}
  };
  const paired=()=>{try{const value=JSON.parse(sessionStorage.getItem(sessionKey)||'null');return value?.expiresAt>Date.now()?value.token:'';}catch{return '';}};
  const client=new AccountConnections({token:async()=>{const session=paired();if(session)return session;try{return await token();}catch{return '';}}}),section=element('section','','ba-connection-section'),status=element('p','Choose an account service.','ba-muted');
  const refresh=element('button','Check connected accounts','ba-control'),catalog=element('div','','ba-provider-catalog'),accounts=element('div','');
  catalog.id='bubblesProviderCatalog';
  const verification=element('section','','ba-verification-center'),verificationRows=element('div','','ba-verification-list');
  verification.id='bubblesVerificationCenter';
  verification.setAttribute('aria-label','Provider Verification Center');
  verification.append(element('h2','Verification Center'));
  const globalIdentity=mountGlobalIdentity(verification);
  verification.append(element('p','Google, GitHub and Cloudflare are checked separately against this wallet-bound session. Provider sign-in does not authorize owner-only builds.','ba-muted'),verificationRows);
  const renderVerification=(providers,accountData,verifiedSession=true)=>{
    const states=summarizeProviderVerification(providers,accountData,{verifiedSession});
    verificationRows.replaceChildren();
    for(const provider of states){
      const card=element('article','','ba-verification-row');card.dataset.status=provider.status;
      const mark=provider.connected?'✓ ':'',title=element('h3',mark+provider.label+' · '+provider.status.replaceAll('_',' '));
      card.append(title,element('p',provider.explanation,'ba-muted'));
      if(provider.accountLabel)card.append(element('p','Account: '+provider.accountLabel,'ba-muted'));
      card.append(element('p',provider.verifiedAt?'Last verified: '+new Date(provider.verifiedAt).toLocaleString():
        'Last verified: not available from provider records','ba-muted'));
      if(provider.updatedAt)card.append(element('p','Server record updated: '+new Date(provider.updatedAt).toLocaleString(),'ba-muted'));
      if(provider.connected)card.append(element('p',provider.grantedActions.length?
        'Recorded capability grants: '+provider.grantedActions.join(', '):
        'No account-level tool grants recorded. Sign-in alone does not permit tool execution.','ba-muted'));
      if(provider.connected&&provider.missingActions.length)card.append(element('p','Not approved / unavailable: '+provider.missingActions.join(', '),'ba-muted'));
      if(provider.reconnectAvailable&&(!provider.connected||provider.missingActions.length)){
        const link=element('a',provider.connected?'Review provider permissions below':'Sign in or reconnect below','ba-control');
        link.href='#bubblesProviderCatalog';card.append(link);
      }
      verificationRows.append(card);
    }
  };
  const cancel=element('button','Cancel sign-in','ba-control');cancel.type='button';cancel.hidden=true;
  refresh.type='button';status.setAttribute('role','status');
  const scopes=element('fieldset',''),googleStatus=element('p','','ba-muted');
  googleStatus.setAttribute('role','status');
  scopes.append(element('legend','Google access'),element('p','Basic Google sign-in is available without Gmail or Drive. Select any extra account access you want Bubbles to request.','ba-muted'));
  scopes.addEventListener('change',()=>{googleStatus.textContent='';});
  cancel.addEventListener('click',()=>{
    client.cancelConnect();clearProviderReturn();cancel.hidden=true;googleStatus.textContent='';
    status.textContent='Sign-in cancelled. You can try again.';void load();
  });
  const selections=[];
  for(const [name,action] of [['Find Drive files','drive.read'],['Read spreadsheets','sheets.read'],['Read calendar events','calendar.read'],['Read Gmail messages','gmail.read']]) {
    const label=element('label',''),check=document.createElement('input');check.type='checkbox';check.value=action;label.append(check,document.createTextNode(' '+name+' '));scopes.append(label);selections.push(check);
  }
  section.append(element('h2','Your accounts'),status,verification,catalog,cancel,accounts,refresh);container.append(section);
  renderVerification(null,null,false);
  const walletEmail=element('section','','ba-provider-card ba-wallet-email');
  walletEmail.append(element('h2','StarCoin wallet email updates'),
    element('p','Verify your wallet balance in real time. Choose a daily or weekly email preference after you connect a Google-verified address. Email delivery is not active until a sender is configured.','ba-muted'));
  const emailStatus=element('p','Wallet email is not enrolled.','ba-muted');emailStatus.setAttribute('role','status');
  const frequency=document.createElement('select');frequency.className='ba-field';frequency.setAttribute('aria-label','StarCoin wallet email frequency');
  for(const [value,label] of [['weekly','Weekly balance email'],['daily','Daily balance email']]){
    const option=document.createElement('option');option.value=value;option.textContent=label;frequency.append(option);
  }
  const preview=element('button','Verify my StarCoin balance','ba-control');
  const enroll=element('button','Save wallet email preference','ba-control');
  const unsubscribe=element('button','Disable wallet email updates','ba-control');
  for(const button of [preview,enroll,unsubscribe])button.type='button';
  let verifiedGoogleId=null;
  preview.addEventListener('click',async()=>{
    preview.disabled=true;emailStatus.textContent='Reconciling StarCoins with Unified Wallet and StarQuest…';
    try{
      const result=await client.call('/wallet-email/preview',{});
      emailStatus.textContent='Verified wallet balance: '+(Number(result.balanceTenths)/10).toFixed(1)+
        ' StarCoins as of '+new Date(result.asOf).toLocaleString()+'. No email was sent.';
    }catch(error){emailStatus.textContent='Balance could not be verified: '+String(error.message||'wallet unavailable').slice(0,120);}
    finally{preview.disabled=false}
  });
  enroll.addEventListener('click',async()=>{
    if(!verifiedGoogleId){emailStatus.textContent='Connect a Google account with a verified email address before enrolling.';return;}
    enroll.disabled=true;
    try{
      const result=await client.call('/wallet-email/preferences',{action:'enroll',cadence:frequency.value,connectionId:verifiedGoogleId});
      emailStatus.textContent='Verified address: '+result.email+'. '+frequency.value+
        ' preference saved. Delivery is pending an approved email sender; no messages are scheduled yet.';
    }catch(error){emailStatus.textContent='Preference not saved: '+String(error.message||'connection unavailable').slice(0,120);}
    finally{enroll.disabled=false;}
  });
  unsubscribe.addEventListener('click',async()=>{
    unsubscribe.disabled=true;
    try{
      await client.call('/wallet-email/preferences',{action:'disable'});
      emailStatus.textContent='Wallet email preference disabled. No balance email will be sent.';
    }catch(error){emailStatus.textContent='Could not disable preference: '+String(error.message||'connection unavailable').slice(0,120);}
    finally{unsubscribe.disabled=false}
  });
  walletEmail.append(frequency,preview,enroll,unsubscribe,emailStatus);
  section.append(walletEmail);
  const pairing=element('details','','ba-pairing');pairing.append(element('summary','Advanced: connect another browser (optional)'));
  pairing.append(element('p','On your phone, open Bubbles on quantaphi.org in the browser with your existing wallet. Open these account settings and create a two-minute code. Enter it here. This grants account-connector access for 15 minutes, without transferring your wallet token. Keep the code private.'));
  const create=element('button','Create connection code on this device','ba-control'),redeem=element('button','Connect this browser','ba-control'),end=element('button','End this browser connection','ba-control'),code=document.createElement('input'),output=element('p','');
  code.type='password';code.autocomplete='off';code.maxLength=43;code.setAttribute('aria-label','Two-minute connector pairing code');
  for(const button of [create,redeem,end])button.type='button';
  create.addEventListener('click',async()=>{create.disabled=true;output.textContent='Checking this device’s wallet…';try{const data=await client.call('/pair/create',{});output.textContent='Private code (expires in two minutes): '+data.code;setTimeout(()=>{output.textContent='Code expired. Create another if needed.';},data.expiresIn*1000);}catch(error){output.textContent=connectionCodeMessage(error);}finally{create.disabled=false;}});
  redeem.addEventListener('click',async()=>{redeem.disabled=true;try{const data=await client.call('/pair/redeem',{code:code.value.trim()});sessionStorage.setItem(sessionKey,JSON.stringify({token:data.token,expiresAt:data.expiresAt}));code.value='';output.textContent='This browser is connected for 15 minutes.';await load();}catch{output.textContent='Connection failed. Use a fresh code from your verified phone.';}finally{redeem.disabled=false;}});
  end.addEventListener('click',async()=>{try{if(paired())await client.call('/pair/end',{});sessionStorage.removeItem(sessionKey);output.textContent='Browser connection ended.';await load();}catch{output.textContent='Could not end the server session. Try again; it expires automatically after 15 minutes.';}});
  pairing.append(create,output,code,redeem,end);section.append(pairing);
  let loadVersion=0,cloudflareRecoveryAttempted=false,cloudflareRecoveryFailure='';
  async function load() {
    const version=++loadVersion;
    refresh.disabled=true;
    globalIdentity.render(null);
    // Identity remains readable when an optional provider account read fails.
    // Never retain the previous user's number during a refresh or sign-out.
    const identityCheck=client.call('/session').then(session=>{
      if(version===loadVersion)globalIdentity.render(session);
    }).catch(()=>{if(version===loadVersion)globalIdentity.render(null);});
    try {
      let [data,dataAccounts,settings]=await Promise.all([client.call('/catalog'),client.call('/accounts'),
        client.call('/wallet-email/preferences',{action:'read'}).catch(()=>null)]);
      // Recover a previously authorized Cloudflare callback that the Android
      // browser never completed. This does NOT open Cloudflare, mint permissions
      // or claim dashboard login as Bubbles authorization. Server binds it to
      // the same verified wallet and initiating session; missing means no grant.
      const alreadyConnected=Array.isArray(dataAccounts.accounts)&&dataAccounts.accounts.some(account=>
        account.provider==='cloudflare'&&account.status==='connected'&&
        Number.isFinite(account.expiresAt)&&account.expiresAt>Date.now()+30000);
      // Do not hold the sign-in button hostage to a stalled 45-second
      // recovery check. Build the card and attach its click handler first.
      const shouldRecover=!cloudflareRecoveryAttempted&&!client.pending&&!alreadyConnected;
      if(shouldRecover)cloudflareRecoveryAttempted=true;
      // An account read started before OAuth finished must not repaint older
      // sign-in buttons after the verified connection has been loaded.
      if(version!==loadVersion)return;
      renderVerification(data,dataAccounts,true);
      catalog.replaceChildren();accounts.replaceChildren();
      const activeConnection=account=>account.status==='connected'&&
        Number.isFinite(account.expiresAt)&&account.expiresAt>Date.now()+30000;
      const signedIn=new Map();
      verifiedGoogleId=null;
      for(const account of dataAccounts.accounts||[]){
        if(activeConnection(account)&&!signedIn.has(account.provider))signedIn.set(account.provider,account);
      }
      const googleAccount=signedIn.get('google');
      verifiedGoogleId=googleAccount?.id||null;
      if(settings){
        frequency.value=settings.cadence||'weekly';
        if(settings.enabled)emailStatus.textContent='Verified address: '+settings.email+
          '. '+settings.cadence+' preference saved. Delivery pending sender setup; no email is scheduled.';
        else if(settings.status==='verification_expired')emailStatus.textContent='Google verification expired. Reconnect before balance emails can be enabled.';
        else emailStatus.textContent='No verified wallet email enrolled. Google connection and sender setup are required.';
      }else emailStatus.textContent='Wallet email preferences unavailable until your Unified Wallet is connected.';
      const unavailable=element('details','','ba-unavailable');unavailable.append(element('summary','Other account services'));
      for(const provider of data.providers) {
        const providerName=NAMES[provider.id]||provider.id;
        if(!provider.configured){unavailable.append(element('p',providerName+' — connection setup is not available yet.','ba-muted'));continue;}
        const card=element('div','','ba-provider-card');
        const existing=signedIn.get(provider.id);
        const upgrade=provider.id==='cloudflare'&&existing&&
          Array.isArray(provider.actions)&&provider.actions.includes('owner.full')&&
          !existing.grantedActions?.includes('owner.full');
        if(existing){
          card.dataset.status='connected';
          const connected=element('p',providerName+' signed in ✓'+(existing.label?' as '+existing.label:''),'ba-provider-connected');
          connected.setAttribute('role','status');
          card.append(connected);
          // Cloudflare and GitHub stay signed in; a second Google identity
          // can be authorized without disconnecting this wallet's first one.
          if(provider.id!=='google'){
            catalog.append(card);
            continue;
          }
        }
        if(upgrade)card.append(element('p','Project tools require separate Cloudflare approval.','ba-muted'));
        const button=element('button',provider.id==='google'&&existing?'Connect another Google account':
          upgrade?'Review Cloudflare project access':'Sign in with '+providerName,'ba-control');
        button.type='button';button.disabled=Boolean(client.pending);button.dataset.provider=provider.id;
        button.classList.add('ba-signin-button');
        button.setAttribute('aria-label',button.textContent);
        // Cloudflare errors must appear beside the button the visitor
        // tapped, not on a distant status line above the entire catalog.
        const localCloudflareStatus=provider.id==='cloudflare'?element('p','','ba-muted'):null;
        if(localCloudflareStatus)localCloudflareStatus.setAttribute('role','status');
        const signInStatus=provider.id==='google'?googleStatus:
          localCloudflareStatus||status;
        if(provider.id==='google')card.append(scopes,button,googleStatus);
        else if(localCloudflareStatus)card.append(button,localCloudflareStatus);
        else card.append(button);
        if(provider.id==='cloudflare'){
          card.append(element('p','Bubbles has not confirmed a saved Cloudflare authorization for this wallet. It checked for a previously received return without opening another sign-in. Cloudflare dashboard login alone does not complete this connection.','ba-muted'));
          // The Cloudflare dashboard link is not an OAuth callback and made
          // an already-logged-in owner appear to be sent in circles.
          if(provider.fullProjectConfigured===false)
            card.append(element('p','Additional project permissions need Bubbles OAuth client setup. More scopes in the Cloudflare dashboard do not automatically change this sign-in request.','ba-muted'));
        }
        const availableActions=provider.id==='cloudflare'?
          availableCloudflareLoginActions(provider).filter(action=>action==='account.read'):
          providerAuthorizationActions(provider);
        if(provider.id!=='google'&&!availableActions.length){
          button.disabled=true;
          card.append(element('p','This provider has no registered sign-in permissions. Application setup is required.','ba-muted'));
        }
        button.addEventListener('click',async()=>{
          if(client.pending){signInStatus.textContent='Finish or cancel the current sign-in first.';return;}
          // Google identity-only consent never requires Gmail or Drive.
          // Ordinary account sign-in never requests the full project toolkit.
          // The separate, explicit project review remains in account settings.
          const actions=provider.id==='google'?['identity.read',...selections.filter(c=>c.checked).map(c=>c.value)]:
            availableActions;
          if(!actions.length){signInStatus.textContent='Account sign-in is not configured.';return;}
          button.disabled=true;button.setAttribute('aria-busy','true');
          signInStatus.textContent='Opening secure '+providerName+' sign-in…';
          try {await client.connect(provider.id,actions,async(error,account)=>{
            cancel.hidden=true;
            if(error){
              // A timed-out return cannot leave its old disabled button behind.
              // Rebuild from the verified account catalog, then retain the error.
              const message=error.message;
              await load();signInStatus.textContent=message;
            }else{status.textContent='Connected '+account.label+'.';void load();}
          });cancel.hidden=false;
            signInStatus.textContent=provider.id==='cloudflare'
              ?'On Cloudflare, select your account and tap Authorize to finish connecting Bubbles.'
              :'Continue on '+providerName+' to authorize Bubbles, then return here.';
          }catch(error){signInStatus.textContent=providerSignInErrorMessage(error.message,provider.id);}
          finally{button.disabled=Boolean(client.pending);button.removeAttribute('aria-busy');}
        });catalog.append(card);
      }
      if(unavailable.childNodes.length>1)catalog.append(unavailable);
      for(const account of dataAccounts.accounts) {
        const row=element('div','','ba-account-card');
        row.append(element('p',(NAMES[account.provider]||account.provider)+' · '+account.label+' · '+
          (account.status==='connected'&&!activeConnection(account)?'reconnect required':account.status)));
        if(account.provider==='cloudflare'&&activeConnection(account)){
          const grants=account.grantedActions||[];
          const access=grants.includes('projects.full')?'Full project access approved.':
            grants.includes('projects.build')?'Approved: deploy Workers, Pages and D1 projects. Additional project permissions are not yet approved.':
            'Account connected. Project deployment permission is not yet approved.';
          row.append(element('p',access,'ba-muted'));
          const provider=data.providers.find(entry=>entry.id==='cloudflare');
          const available=provider?providerAuthorizationActions(provider):[];
          if(available.includes('owner.full')&&!grants.includes('owner.full')){
            const manage=element('details','','ba-optional-project-permissions');
            const review=element('button','Review project permissions','ba-control');
            review.type='button';
            const info=element('p','Signed in. Additional project permissions are optional and require your authorization.','ba-muted');
            info.setAttribute('role','status');
            review.addEventListener('click',async()=>{
              if(client.pending){info.textContent='Finish or cancel the current review first.';return;}
              review.disabled=true;info.textContent='Opening optional Cloudflare permission review…';
              try{
                await client.connect('cloudflare',['owner.full'],async error=>{
                  cancel.hidden=true;await load();
                  if(error)status.textContent=providerSignInErrorMessage(error.message,'cloudflare');
                });
                cancel.hidden=false;
              }catch(error){info.textContent=providerSignInErrorMessage(error.message,'cloudflare');}
              finally{review.disabled=false;}
            });
            manage.append(element('summary','Manage Cloudflare project access'),info,review);
            row.append(manage);
          }
        }
        if(account.status!=='disconnected') {
          const button=element('button','Disconnect','ba-control');button.type='button';
          button.addEventListener('click',async()=>{
            if(['github','cloudflare'].includes(account.provider)){
              const providerName=account.provider==='github'?'GitHub':'Cloudflare';
              if(!window.confirm('Disconnect '+providerName+' from Bubbles? This can stop repository builds, Cloudflare deployments and related tools until you reconnect. Your existing repositories and deployments will not be deleted by this action.'))return;
            }
            button.disabled=true;try{
            const result=await client.call('/disconnect',{id:account.id});await load();
            status.textContent=result.providerRevocation==='failed'?'Disconnected in Bubbles. Provider revocation failed; remove Bubbles access in that service’s account settings.':'Account disconnected.';
          }catch(error){status.textContent=error.message;button.disabled=false;}});row.append(button);
        }
        if(account.provider==='google'&&activeConnection(account)){
          const gmailGranted=account.grantedActions?.includes('gmail.read');
          const panel=element('section','','ba-gmail-reader');
          panel.append(element('h3','Gmail · read-only in Bubbles'));
          if(!gmailGranted){
            panel.append(element('p','Gmail permission was not granted. Disconnect and reconnect Google, selecting Read Gmail messages, if you want Bubbles to read your inbox.','ba-muted'));
          }else{
            const query=document.createElement('input');query.type='search';query.maxLength=160;
            query.placeholder='Find an email (optional)';query.setAttribute('aria-label','Search your connected Gmail inbox');query.className='ba-field';
            const search=element('button','Read Gmail inbox','ba-control');search.type='button';
            const results=element('div','');results.setAttribute('role','status');
            search.addEventListener('click',async()=>{
              search.disabled=true;results.replaceChildren(element('p','Reading Gmail with your approved Google account…'));
              try{
                const listing=await client.call('/read',{id:account.id,operation:'gmail.search',args:{query:query.value}});
                const messages=Array.isArray(listing.data?.messages)?listing.data.messages.slice(0,20):[];
                results.replaceChildren(element('p',messages.length+' message references from Gmail. No email was sent or changed.'));
                for(const message of messages){
                  if(!/^[A-Za-z0-9_-]{5,100}$/.test(message.id||''))continue;
                  const preview=await client.call('/read',{id:account.id,operation:'gmail.message',args:{messageId:message.id}});
                  const headers=preview.data?.payload?.headers||[];
                  const header=name=>String(headers.find(h=>h.name?.toLowerCase()===name.toLowerCase())?.value||'').slice(0,250);
                  const card=element('article','','ba-provider-card');
                  card.append(element('strong',header('Subject')||'(no subject)'));
                  card.append(element('p','From: '+(header('From')||'Unknown')+' · '+header('Date'),'ba-muted'));
                  card.append(element('p',String(preview.data?.snippet||'').slice(0,450)));
                  results.append(card);
                }
              }catch(error){results.replaceChildren(element('p','Gmail read failed: '+String(error.message||'connection unavailable').slice(0,150)));}
              finally{search.disabled=false;}
            });
            panel.append(query,search,results);
          }
          row.append(panel);
        }
        if(account.provider==='github'&&activeConnection(account)){
          const inspect=element('button','Check GitHub repositories','ba-control');inspect.type='button';
          const result=element('div','');result.setAttribute('role','status');
          inspect.addEventListener('click',async()=>{inspect.disabled=true;result.textContent='Checking installed repositories with GitHub…';try{
            const data=await client.call('/github/repositories',{id:account.id});
            result.replaceChildren(element('p',data.repositories.length+' repositories verified by GitHub.'));
            for(const repo of data.repositories)result.append(element('p',repo.name+' · '+(repo.permissions.write?'write available':repo.permissions.read?'read available':'permissions unconfirmed')));
            if(data.truncated)result.append(element('p','More repositories may exist beyond this bounded check.'));
          }catch{result.textContent='GitHub repository verification failed. No repository action was performed.';}finally{inspect.disabled=false;}});
          const test=element('button','Run GitHub connection test','ba-control');test.type='button';
          test.addEventListener('click',async()=>{test.disabled=true;result.textContent='Creating an isolated test branch and receipt…';try{const receipt=await client.call('/github/test',{id:account.id});result.replaceChildren(element('p','Verified commit: '+receipt.commit),element('p','Test branch: '+receipt.branch));const link=element('a','Open verified GitHub commit');link.href=receipt.url;link.target='_blank';link.rel='noopener noreferrer';result.append(link);}catch{result.textContent='Test did not return a verified commit. Check GitHub before retrying.';}finally{test.disabled=false;}});
          if(data.starcoinBackupEnabled!==true){
            row.append(inspect,test,result);
          }else{
          // One private GitHub repository per Cloudflare wallet, StarCoins only.
          // GitHub identity never authorizes wallet credits or Robot Brain.
          const walletRepo=document.createElement('select');
          walletRepo.setAttribute('aria-label','Choose a private StarCoin backup repository');
          walletRepo.className='ba-field';
          const placeholder=document.createElement('option');
          placeholder.value='';placeholder.textContent='Choose a private repository';walletRepo.append(placeholder);
          const backup=element('button','Back up StarCoins','ba-control');
          const compare=element('button','Verify StarCoin backup','ba-control');
          const createPrivate=element('button','Create private StarCoin repository','ba-control');
          const backupStatus=element('p','This backs up only the StarCoin account currently verified in Cloudflare. If your usual coins are missing, recover the original wallet before choosing a repository. GitHub cannot restore or award credits.','ba-muted');
          backupStatus.setAttribute('role','status');
          for(const b of [backup,compare,createPrivate])b.type='button';
          backup.disabled=true;compare.disabled=true;
          async function loadPrivateRepositories(){
            const data=await client.call('/github/repositories',{id:account.id});
            walletRepo.replaceChildren(placeholder);
            for(const repo of data.repositories.filter(r=>r.private===true&&r.permissions.write)){
              const choice=document.createElement('option');choice.value=repo.name;
              choice.textContent=repo.name;walletRepo.append(choice);
            }
            backup.disabled=!walletRepo.value;
            compare.disabled=!walletRepo.value;
            if(walletRepo.options.length<=1)backupStatus.textContent='Install Bubbles GitHub App with Contents write access to one private repository.';
          }
          walletRepo.addEventListener('change',()=>{
            const ready=!!walletRepo.value;backup.disabled=!ready;compare.disabled=!ready;
          });
          for(const [b,mode,path] of [[backup,'write','backup'],[compare,'verify','verify']]){
            b.addEventListener('click',async()=>{
              if(!walletRepo.value)return;
              b.disabled=true;backupStatus.textContent=mode==='write'?'Checking Cloudflare and GitHub…':'Comparing GitHub with Cloudflare…';
              try {
                const receipt=await client.call('/github/starcoins/'+path,
                  {id:account.id,repository:walletRepo.value});
                backupStatus.replaceChildren(element('strong','StarCoin: '+receipt.status+' '),
                  element('span',' · repository '+receipt.repository));
                if(receipt.url){
                  const link=element('a',' View verified commit');link.href=receipt.url;
                  link.target='_blank';link.rel='noopener noreferrer';backupStatus.append(link);
                }
                if(receipt.status==='cloud_advanced_review_needed')
                  backupStatus.append(element('span',' New Cloudflare activity needs a fresh backup; no balances changed.'));
              }catch(error){
                backupStatus.textContent='Backup not changed: '+error.message+'. No wallet balances were modified.';
              }finally{b.disabled=false;}
            });
          }
          createPrivate.addEventListener('click',async()=>{
            createPrivate.disabled=true;
            backupStatus.textContent='Requesting one private repository under your authorized GitHub account…';
            try{
              const result=await client.call('/github/starcoins/create-repository',{id:account.id});
              backupStatus.textContent=result.status==='ready_to_back_up'
                ?'Private repository created. Select it and back up StarCoins.'
                :'Repository created; grant the Bubbles GitHub App access to that repository before backup.';
              if(/^[-A-Za-z0-9_.]+\/[-A-Za-z0-9_.]+$/.test(result.repository||'')){
                const link=element('a',' Open private GitHub repository');
                link.href='https://github.com/'+result.repository;
                link.target='_blank';link.rel='noopener noreferrer';backupStatus.append(link);
              }
              await loadPrivateRepositories();
              walletRepo.value=result.repository;
              backup.disabled=!walletRepo.value;compare.disabled=!walletRepo.value;
            }catch(error){backupStatus.textContent='Private repository not created: '+error.message;}
            finally{createPrivate.disabled=false;}
          });
          // Backup controls are unrelated to signing in. Keep them optional,
          // collapsed and inert until explicitly opened by the account owner.
          const backupTools=element('details','','ba-optional-backup');
          backupTools.append(element('summary','Optional StarCoin backup'),
            walletRepo,backup,compare,createPrivate,backupStatus);
          let backupLoaded=false;
          backupTools.addEventListener('toggle',()=>{
            if(!backupTools.open||backupLoaded)return;
            backupLoaded=true;
            void loadPrivateRepositories().catch(()=>{
              backupStatus.textContent='GitHub repository list is unavailable. No backup was written.';
            });
          });
          row.append(inspect,test,result,backupTools);
          }
        }
        accounts.append(row);
        if(account.provider==='cloudflare'&&activeConnection(account)){
          const chooser=element('div','','ba-cloudflare-account-select');
          const statusLine=element('p','Choose a Cloudflare account that you own or can manage. Nothing will be deployed automatically.','ba-muted');
          statusLine.setAttribute('role','status');
          const list=document.createElement('select');list.className='ba-field';
          list.setAttribute('aria-label','Select my Cloudflare account');
          const confirm=element('button','Use this Cloudflare account','ba-control');confirm.type='button';confirm.disabled=true;
          const loadAccounts=async()=>{
            list.replaceChildren();
            const response=await client.call('/cloudflare/accounts',{id:account.id});
            const empty=document.createElement('option');empty.value='';empty.textContent='Choose account';list.append(empty);
            for(const cf of response.accounts){
              const option=document.createElement('option');option.value=cf.id;option.textContent=cf.name;list.append(option);
            }
            if(response.truncated)statusLine.textContent='The account list is incomplete. No other account can be selected without verification.';
            list.addEventListener('change',()=>{confirm.disabled=!list.value;});
          };
          confirm.addEventListener('click',async()=>{
            confirm.disabled=true;try{
              const response=await client.call('/cloudflare/select-account',{id:account.id,accountId:list.value});
              statusLine.textContent=response.account.name+' selected and verified. Cloudflare storage is not provisioned yet; no deployment or data migration was performed.';
            }catch{statusLine.textContent='Account selection failed verification. No account was changed.';}
            finally{confirm.disabled=!list.value;}
          });
          chooser.append(statusLine,list,confirm);accounts.append(chooser);
          void loadAccounts().catch(()=>{statusLine.textContent='Could not list the accounts authorized by Cloudflare. No account has been selected.';});
        }
        if(account.provider==='google'&&account.status==='connected') {
          const tools=element('details','');tools.append(element('summary','Use this Google account'));
          const output=element('pre','');output.style.whiteSpace='pre-wrap';output.style.maxHeight='22rem';output.style.overflow='auto';
          for(const [name,operation,action,kind,placeholder] of [
            ['Find Drive files','drive.list','drive.read',null,'File name to find'],
            ['Read spreadsheet','sheets.values','sheets.read','sheets','Spreadsheet ID'],
            ['Read calendar events','calendar.events','calendar.read','calendars','Calendar ID (or primary)']
          ]) {
            const control=element('div',''),value=document.createElement('input'),button=element('button',name,'ba-control');
            value.className='ba-field';value.placeholder=placeholder;value.setAttribute('aria-label',placeholder);value.maxLength=200;button.type='button';
            button.disabled=!account.grantedActions.includes(action);control.append(value);
            let range=null;
            if(kind==='sheets'){range=document.createElement('input');range.className='ba-field';range.value='A1:E20';range.setAttribute('aria-label','Spreadsheet range');range.maxLength=200;control.append(range);}
            button.addEventListener('click',async()=>{
              button.disabled=true;output.textContent='Reading the selected account…';
              try{
                const selection=value.value.trim();
                if(kind&&!selection)throw Error('Enter the resource you want to read.');
                if(kind)await client.call('/select-resource',{id:account.id,kind,resourceId:selection});
                const args=kind==='sheets'?{spreadsheetId:selection,range:range.value.trim()}:kind==='calendars'?{calendarId:selection,timeMin:new Date().toISOString()}:{query:selection};
                const result=await client.call('/read',{id:account.id,operation,args});
                output.textContent=JSON.stringify(result.data,null,2).slice(0,12000);status.textContent='Google confirmed the result.';
              }catch(error){output.textContent='Read failed: '+error.message;}
              finally{button.disabled=false;}
            });control.append(button);tools.append(control);
          }
          tools.append(output);accounts.append(tools);
        }
      }
      status.textContent=client.pending?'Complete or cancel the current sign-in.':
        cloudflareRecoveryFailure?cloudflareRecoveryFailure:
        dataAccounts.accounts.length?'Account connection status verified.':'No connected accounts yet.';
      cancel.hidden=!client.pending;
      if(shouldRecover){
        // Recovery is wallet-bound and read-only until the provider token is
        // actually exchanged; it must never delay attaching the login button.
        void client.call('/handoff/cloudflare/resume',{},CLOUDFLARE_HANDOFF_TIMEOUT_MS)
          .then(recovered=>{
            if(recovered.status==='connected'&&recovered.account&&!client.pending)
              return load();
          }).catch(error=>{
            cloudflareRecoveryFailure=providerSignInErrorMessage(error?.message,'cloudflare');
            if(version===loadVersion&&!client.pending)status.textContent=cloudflareRecoveryFailure;
          });
      }
      return signedIn;
    }catch(error) {
      if(version===loadVersion){
        // A failed refresh is never a current provider verification receipt.
        renderVerification(null,null,false);
        catalog.replaceChildren();accounts.replaceChildren();
        status.textContent=error?.message==='verified_wallet_required'?
          'This browser has no verified Bubbles account session. Open Bubbles in the browser where you are signed in.':
          'Could not verify account connections. Please retry.';
      }
    }finally {await identityCheck;if(version===loadVersion)refresh.disabled=false;}
  }
  refresh.addEventListener('click',()=>void load());
  if(client.resumePending(async(error,account)=>{
    cancel.hidden=true;
    clearProviderReturn();
    if(error){
      // Failed or expired handoffs must remain visible and must not redirect.
      const message=error.message;
      await load();status.textContent=message;
    }else{
      // Verify directly against the wallet-authenticated server before any
      // automatic return to chat. UI loads may overlap an older stale fetch.
      let verifiedReturn=false;
      if((recoverGoogle||recoverCloudflare)&&account?.id){
        try{
          const latest=await client.call('/accounts');
          verifiedReturn=Array.isArray(latest.accounts)&&latest.accounts.some(record=>
            record.id===account.id&&record.provider===returnProvider&&
            record.status==='connected'&&Number.isFinite(record.expiresAt)&&
            record.expiresAt>Date.now()+30000);
        }catch{}
      }
      await load();
      if(verifiedReturn&&typeof window.location?.replace==='function'){
        let destination='/bubbles.html';
        if(returnProvider==='google'){
          try{
            if(sessionStorage.getItem('bubbles:gemini-card-return:v1')==='1'){
              sessionStorage.removeItem('bubbles:gemini-card-return:v1');
              destination='/?gemini=ready#gemini';
            }
          }catch{}
        }
        window.location.replace(destination);
      }
      else status.textContent='Connected '+account.label+'.';
    }
  },{recoverGoogle,recoverCloudflare})){cancel.hidden=false;status.textContent='Finishing account authorization securely…';}
  return {client,refresh:load};
}
