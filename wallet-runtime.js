(function controlPhiBootstrap(){
  'use strict';
  if(window.ControlPhi?.version)return;

  const ROOT='https://www-infinity4.github.io/';
  const scriptElement=document.currentScript;
  const scriptSource=scriptElement?.src||`${ROOT}Control-Phi/control-phi.js`;
  const WALLET_ONLY=scriptElement?.dataset?.controlPhiWalletOnly==='true';
  const ASSET_ROOT=`${ROOT}Control-Phi/`;
  const NEWS_URL=`${ROOT}News-Phi/`;
  const SHARE_KEY='controlPhi:shareFeed:v1';
  const INTEREST_KEY='phiShared:interestSignals:v1';
  const CONTEXT_KEY='phiContext:events:v1';
  const CONTEXT_RETENTION_MS=7*24*60*60*1000;
  const WALLET_GUEST_KEY='starquest_guest_profile_v1';
  const WALLET_SESSION_KEY='starquest_session';
  const WALLET_USERS_KEY='starquest_users';
  const SHOP_CART_KEY='infinity_phi_shop_cart_v1';
  const MAX_SHARES=500;
  const DEDUPE_WINDOW_MS=1500;

  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
  const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
  const clean=(value,max=1200)=>String(value||'').replace(/\s+/g,' ').trim().slice(0,max);
  const slug=(value)=>clean(value,180).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'interest';
  const pageMeta=(name)=>document.querySelector(`meta[property="${name}"],meta[name="${name}"]`)?.content||'';
  const nowPlaying=()=>clean(document.querySelector('[data-now-playing], #nowTitle, #programTitle, #np-channel, .now-title')?.textContent||'',180);
  const pageChannel=()=>clean(document.body?.dataset?.channel||pageMeta('application-name')||pageMeta('og:site_name')||document.title.split(/[—|]/)[0]||document.querySelector('h1')?.textContent,100);

  function searchTerms(payload){
    const raw=[payload.title,payload.text,payload.channel,nowPlaying(),pageMeta('description')].filter(Boolean).join(' ');
    const words=clean(raw,600).replace(/https?:\/\/\S+/g,' ').replace(/[^\p{L}\p{N}' -]+/gu,' ').split(/\s+/).filter(word=>word.length>2);
    return [...new Set(words)].slice(0,18).join(' ');
  }

  function describe(payload,query){
    const title=clean(payload.title||document.title||'Shared from Infinity TV',180);
    const channel=clean(payload.channel||pageChannel(),100);
    const detail=clean(payload.text||nowPlaying()||pageMeta('description'),1000);
    const lead=`${title} was shared${channel?` from ${channel}`:''}.`;
    const context=detail&&detail.toLowerCase()!==title.toLowerCase()?detail:`The share points to ${clean(payload.url||location.href,300)} and preserves the program or subject as a News Phi research starting point.`;
    const next=`News Phi prepared the research query “${query}” from the information available at the moment of sharing. The outward share keeps the original channel URL and preview while News Phi records the share as an interest signal in the background.`;
    return [lead,context,next].join(' ');
  }

  const signatureOf=(payload)=>[payload.url,payload.title,payload.channel].map(value=>clean(value,300).toLowerCase()).join('|');
  const platformFromHref=(href='')=>{
    if(/(?:twitter\.com|x\.com)\//i.test(href))return 'x';
    if(/facebook\.com\//i.test(href))return 'facebook';
    if(/linkedin\.com\//i.test(href))return 'linkedin';
    if(/reddit\.com\//i.test(href))return 'reddit';
    if(/^mailto:/i.test(href))return 'email';
    return 'share';
  };

  function normalizePayload(input={}){
    return {
      title:clean(input.title||document.title,180),
      text:clean(input.text||nowPlaying()||pageMeta('description'),900),
      url:clean(input.url||location.href,900),
      image:clean(input.image||pageMeta('og:image')||pageMeta('twitter:image'),700),
      channel:clean(input.channel||pageChannel(),100)
    };
  }

  function buildTrackingUrl(payload,id,platform='share'){
    const target=clean(payload.url||location.href,900);
    if(!target)return NEWS_URL;
    try{
      const existing=new URL(target,location.href);
      if(existing.origin===new URL(NEWS_URL).origin&&existing.pathname.toLowerCase().includes('/news-phi/')&&existing.searchParams.get('phiTrack')==='1')return existing.href;
    }catch{}
    const query=searchTerms(payload)||payload.title;
    const params=new URLSearchParams({
      phiTrack:'1',
      shareId:id,
      target,
      title:payload.title,
      channel:payload.channel,
      query:clean(query,420),
      platform:clean(platform,40)
    });
    return `${NEWS_URL}?${params.toString()}`;
  }

  function recordActivity(action,topic='',extra={}){
    const safeAction=clean(action,40).toLowerCase();
    const safeTopic=clean(topic,180);
    if(!safeAction||!safeTopic||/\b(health|medical|religion|politic|election|sexual|race|ethnic|disability|addiction|password|login|bank|credit)\b/i.test(safeTopic))return null;
    const now=Date.now();
    const event={id:`ctx-${now.toString(36)}-${Math.random().toString(36).slice(2,8)}`,action:safeAction,topic:safeTopic,channel:pageChannel(),program:nowPlaying(),page:location.pathname,at:new Date(now).toISOString(),source:'control-phi',...extra};
    const events=read(CONTEXT_KEY,[]).filter(item=>now-Date.parse(item?.at||0)<CONTEXT_RETENTION_MS);
    const newest=events[0];
    if(newest&&newest.action===event.action&&newest.topic===event.topic&&now-Date.parse(newest.at||0)<1500)return newest;
    events.unshift(event);write(CONTEXT_KEY,events.slice(0,100));
    window.dispatchEvent(new CustomEvent('controlphi:activity',{detail:event}));return event;
  }

  function installContextBridge(){
    if(document.documentElement.dataset.controlPhiContext==='1')return;
    document.documentElement.dataset.controlPhiContext='1';
    document.addEventListener('submit',event=>{
      const form=event.target;if(!(form instanceof HTMLFormElement))return;
      const input=form.querySelector('input[type="search"],input[name="q"],input[name="query"]');
      const value=clean(input?.value,180);if(value)recordActivity('search',value);
    },true);
  }

  function recordInterest(kind,payload,extra={}){
    const program=clean(nowPlaying()||payload.title||payload.channel,180);
    const channel=clean(payload.channel||pageChannel(),100);
    const topicKey=`program:${slug(channel||'infinity')}:${slug(program||payload.title)}`;
    const signal={
      id:`interest-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`,
      kind,
      topicKey,
      program,
      channel,
      query:clean(extra.query||searchTerms(payload)||payload.title,420),
      url:payload.url,
      image:payload.image,
      hits:1,
      collectedAt:new Date().toISOString(),
      source:'control-phi',
      ...extra
    };
    const signals=read(INTEREST_KEY,[]);
    signals.unshift(signal);
    write(INTEREST_KEY,signals.slice(0,1200));
    window.dispatchEvent(new CustomEvent('newsphi:interest',{detail:signal}));
    return signal;
  }

  function walletStore(){
    const session=read(WALLET_SESSION_KEY,null);
    const users=read(WALLET_USERS_KEY,{});
    if(session&&session.key&&users&&users[session.key]){
      return {profile:users[session.key],save(profile){users[session.key]=profile;write(WALLET_USERS_KEY,users)}};
    }
    // Match rotating/masked wallet IDs only to a unique named profile.
    const named=String(session?.username||'').trim().toLowerCase();
    if(named&&users&&typeof users==='object'){
      const matches=Object.keys(users).filter(key=>key.toLowerCase()===named||String(users[key]?.username||'').trim().toLowerCase()===named);
      if(matches.length===1){
        const key=matches[0];
        return {profile:users[key],save(profile){users[key]=profile;write(WALLET_USERS_KEY,users)}};
      }
    }
    const guest=read(WALLET_GUEST_KEY,{key:'__guest__',username:'Guest',tokens:0,shareCount:0,pendingShareCredits:0,shareEvents:[],ledger:[],watchHistory:[],watchPositions:{},unlockedContent:{}});
    return {profile:guest,save(profile){write(WALLET_GUEST_KEY,profile)}};
  }

  function normalizeWallet(profile){
    const wallet=profile&&typeof profile==='object'?profile:{};
    wallet.tokens=Math.max(0,Number(wallet.tokens)||0);
    wallet.shareCount=Math.max(0,Number(wallet.shareCount)||0);
    wallet.pendingShareCredits=Math.max(0,Number(wallet.pendingShareCredits)||0);
    wallet.shareEvents=Array.isArray(wallet.shareEvents)?wallet.shareEvents:[];
    wallet.ledger=Array.isArray(wallet.ledger)?wallet.ledger:[];
    wallet.watchHistory=Array.isArray(wallet.watchHistory)?wallet.watchHistory:[];
    wallet.watchPositions=wallet.watchPositions&&typeof wallet.watchPositions==='object'?wallet.watchPositions:{};
    wallet.unlockedContent=wallet.unlockedContent&&typeof wallet.unlockedContent==='object'?wallet.unlockedContent:{};
    return wallet;
  }

  function decodeInfinityEnvelope(raw){
    if(!raw)return null;
    try{
      const parsed=JSON.parse(raw);
      if(parsed&&typeof parsed==='object'&&typeof parsed.data==='string'){
        const binary=atob(parsed.data),bytes=Uint8Array.from(binary,ch=>ch.charCodeAt(0));
        return JSON.parse(new TextDecoder().decode(bytes));
      }
      return parsed;
    }catch{return null}
  }

  function canonicalSearchCounts(){
    const records=new Map(),eventAliases=new Map();
    const fp=value=>{const text=JSON.stringify(value||{});let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)};
    const put=(id,source,query='',item={})=>{
      id=clean(id,500);if(!id)return;const eventId=String(item.sourceEventId||item.quantSearchId||item.data?.search_id||'');if(eventId){const canonical=eventAliases.get(eventId);if(canonical)id=canonical;else eventAliases.set(eventId,id)}
      const current=records.get(id)||{id,source:'legacy',query:''};
      const nextSource=String(source||'').toLowerCase();
      const rank=value=>value==='quanta'?4:value==='omni'?3:value==='infinity'?2:1;
      if(rank(nextSource)>rank(current.source))current.source=nextSource;
      if(query&&!current.query)current.query=clean(query,500);
      records.set(id,current);
    };
    const classify=(item,id='')=>{
      const source=String(item?.sourceSystem||item?.source||'').toLowerCase();
      const kind=String(item?.kind||item?.token_type||item?.type||'').toLowerCase();
      const key=String(id||item?.id||item?.tokenId||'').toLowerCase();
      if(source.includes('quanta')||kind==='quant'||key.startsWith('quant-'))return'quanta';
      if(source.includes('omni')||kind.includes('omni')||key.startsWith('omni-'))return'omni';
      if(source.includes('infinity')||kind==='research'||key.startsWith('phi-'))return'infinity';
      return'legacy';
    };
    try{
      const ledger=decodeInfinityEnvelope(localStorage.getItem('c13b0_infinity_token_ledger_v3'));
      if(Array.isArray(ledger))ledger.forEach(item=>{const id=item?.id||item?.tokenId;put(id,classify(item,id),item?.query,item)});
    }catch{}
    try{
      const phi=JSON.parse(localStorage.getItem('infinityPhi:searchTokens:v1')||'[]');
      if(Array.isArray(phi))phi.forEach(item=>put(item?.id,'infinity',item?.query));
    }catch{}
    try{
      const omni=JSON.parse(localStorage.getItem('omniPhi:history:v1')||'[]');
      if(Array.isArray(omni))omni.forEach(item=>{const query=String(item?.query||'').trim(),createdAt=String(item?.createdAt||''),id=item?.tokenId||item?.id||('omni-history-'+fp(['omni',query,createdAt]));if(query)put(id,'omni',query)});
    }catch{}
    try{
      const pending=JSON.parse(localStorage.getItem('omniPhi:pendingInfinitySearches:v1')||'[]');
      if(Array.isArray(pending))pending.forEach(item=>{const id=item?.tokenId||item?.id;if(item?.query&&id)put(id,'omni',item.query)});
      const last=JSON.parse(localStorage.getItem('omniPhi:lastSearchToken:v1')||'null');
      if(last?.query&&(last?.tokenId||last?.id))put(last.tokenId||last.id,'omni',last.query);
    }catch{}
    try{
      const quanta=JSON.parse(localStorage.getItem('quantaPhiBuildHistoryV1')||'[]');
      if(Array.isArray(quanta))quanta.forEach(item=>{const query=String(item?.query||'').trim(),createdAt=String(item?.created_at||item?.createdAt||''),id=item?.token_id||item?.tokenId||item?.id||('quant-history-'+fp(['quanta',query,createdAt]));if(query)put(id,'quanta',query)});
    }catch{}
    try{
      const state=read('infinity_unified_wallet_v1',null);
      const searches=Array.isArray(state?.searches)?state.searches:[];
      searches.forEach(item=>{const id=item?.tokenId||item?.id;put(id,classify(item,id),item?.query,item)});
      Object.entries(state?.tokens||{}).forEach(([key,item])=>{const kind=String(item?.token_type||item?.type||item?.kind||'').toLowerCase();if(/music|listening|alien|quant_data/.test(kind))return;const id=item?.tokenId||item?.id||key;put(id,classify(item,id),item?.query,item)});
    }catch{}
    try{
      const session=read(WALLET_SESSION_KEY,null),users=read(WALLET_USERS_KEY,{}),profiles=[];
      if(session?.key&&users?.[session.key])profiles.push(users[session.key]);
      profiles.push(read(WALLET_GUEST_KEY,{}));
      profiles.forEach(profile=>{
        (Array.isArray(profile?.infinitySearches)?profile.infinitySearches:[]).forEach(item=>{const id=item?.tokenId||item?.id;put(id,classify(item,id),item?.query,item)});
        (Array.isArray(profile?.infinityLedger)?profile.infinityLedger:[]).forEach(item=>{const id=item?.tokenId||item?.id;put(id,classify(item,id),item?.query,item)});
      });
    }catch{}
    let infinity=0,omni=0,quants=0,legacy=0;
    records.forEach(item=>{if(item.source==='quanta')quants++;else if(item.source==='omni')omni++;else if(item.source==='infinity')infinity++;else legacy++});
    let total=records.size;
    try{
      const stable=read('infinity_unified_token_count_v3',null);
      total=Math.max(total,Number(stable?.value)||0);
    }catch{}
    return{total,infinity,omni,quants,legacy:legacy+Math.max(0,total-records.size)};
  }

  const STARQUEST_ENDPOINT='https://starquest-ledger.marvaseater.workers.dev';
  const UNIFIED_WALLET_ENDPOINT='https://unified-wallet.marvaseater.workers.dev';
  const QUANTA_LEDGER_ENDPOINT='https://quanta-phi-ledger.marvaseater.workers.dev';
  const STARQUEST_DEVICE_PREFIX='starquest_ledger_device_v1:';
  function starQuestDeviceToken(){
    const parseToken=raw=>{
      const text=String(raw||'');
      if(/^sq_[A-Za-z0-9_-]{32,}$/.test(text))return text;
      try{const value=JSON.parse(text);return /^sq_[A-Za-z0-9_-]{32,}$/.test(String(value?.deviceToken||''))?String(value.deviceToken):''}catch{return ''}
    };
    try{
      const session=read(WALLET_SESSION_KEY,null),names=[session?.key,session?.username].filter(Boolean).map(value=>String(value).toLowerCase());
      for(const name of [...new Set(names)]){const token=parseToken(localStorage.getItem(STARQUEST_DEVICE_PREFIX+name));if(token)return token}
      const found=[];
      for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i)||'';if(!key.startsWith(STARQUEST_DEVICE_PREFIX))continue;const token=parseToken(localStorage.getItem(key));if(token&&!found.includes(token))found.push(token)}
      return found.length===1?found[0]:'';
    }catch{return ''}
  }
  async function phiCloudFetch(target,options={}){
    // StarQuest's own state endpoint uses its existing enrolled device token.
    // The Quant bridge intentionally accepts only Quant and Infinity routes.
    const bridge=new URL(target).origin===STARQUEST_ENDPOINT?null:(window.QuantaCloudConnection||window.StarQuestCloudLedger);
    if(bridge?.authenticatedFetch){try{return await bridge.authenticatedFetch(target,options)}catch(error){if(error?.message!=='ledger_not_connected')throw error}}
    const token=starQuestDeviceToken();if(!token)throw new Error('ledger_not_connected');
    const body=options.body&&typeof options.body==='object'?JSON.stringify(options.body):options.body;
    return fetch(target,{...options,body,headers:{...(options.headers||{}),'content-type':'application/json',authorization:'Bearer '+token},cache:options.cache||'no-store'});
  }
  let cloudStarState=null;
  let starCloudSyncStatus='Cached • checking StarQuest';
  let starCloudReadNumber=0;
  function setStarCloudStatus(message){
    starCloudSyncStatus=String(message||'');
    for(const item of document.querySelectorAll('[data-control-phi-star-sync]')){
      item.textContent=starCloudSyncStatus;
      item.dataset.confirmed=starCloudSyncStatus.startsWith('StarQuest confirmed')?'true':'false';
    }
  }
  async function refreshStarCoinCloud(){
    const readNumber=++starCloudReadNumber;
    const session=read(WALLET_SESSION_KEY,null);
    // session.key can be a masked/rotating wallet ID, not the account's username.
    // Compare the authenticated StarQuest username only to a real username;
    // still reject stale replies if the selected local account changes.
    const sessionKey=String(session?.key||'');
    const profiles=read(WALLET_USERS_KEY,{});
    const accountName=String(session?.username||profiles?.[sessionKey]?.username||'').trim().toLowerCase();
    setStarCloudStatus('Checking StarQuest…');
    try{
      // The older wallet reader returned an empty token if more than one
      // enrollment existed. Reuse the identity resolver already verified by
      // Quanta's payouts instead of silently leaving the cached total.
      const tokens=[];
      const add=token=>{if(/^sq_[A-Za-z0-9_-]{32,}$/.test(String(token||''))&&!tokens.includes(token))tokens.push(token)};
      const bridge=window.QuantaCloudConnection;
      if(typeof bridge?.resolveDeviceToken==='function'){
        try{add(await bridge.resolveDeviceToken())}
        catch(error){console.warn('StarQuest token resolution deferred',error)}
      }
      add(starQuestDeviceToken());
      if(!tokens.length)throw new Error('ledger_not_connected');
      let state=null,lastError='wallet_request_failed';
      for(const token of tokens){
        const response=await fetch(STARQUEST_ENDPOINT+'/v1/state',{
          method:'GET',headers:{authorization:'Bearer '+token},cache:'no-store',
          signal:AbortSignal.timeout(12000)
        });
        const payload=await response.json().catch(()=>({}));
        if(!response.ok||!payload?.ok||!payload?.state){
          lastError=String(payload?.error||('HTTP '+response.status));continue;
        }
        const candidate=payload.state;
        const verifiedUsername=String(candidate.username||'').trim().toLowerCase();
        if(!/^[a-z0-9_.-]{2,64}$/.test(verifiedUsername)||(accountName&&verifiedUsername!==accountName)){
          lastError='wallet_identity_mismatch';continue;
        }
        // A partial/invalid response is NOT an authoritative zero balance.
        // Retain the existing display and retry; never overwrite cached coins
        // with Number(undefined) || 0 after a transient API failure.
        const countFields=[candidate.starCoins,candidate.pendingShareCredits,candidate.shareCount];
        if(countFields.some(value=>value===null||value===undefined||value===''||typeof value==='boolean'||!Number.isSafeInteger(Number(value))||Number(value)<0)
          ||Number(candidate.pendingShareCredits)>9){
          lastError='incomplete_cloud_wallet_state';continue;
        }
        state=candidate;break;
      }
      if(!state)throw new Error(lastError);
      if(readNumber!==starCloudReadNumber)return null;
      const current=read(WALLET_SESSION_KEY,null);
      if(sessionKey!==String(current?.key||''))return null;
      const store=walletStore(),wallet=normalizeWallet(store.profile);
      const confirmed={starCoins:Math.max(0,Number(state.starCoins)||0),
        pendingShareCredits:Math.max(0,Math.min(9,Number(state.pendingShareCredits)||0)),
        shareCount:Math.max(0,Number(state.shareCount)||0),
        username:String(state.username||accountName||'Guest'),syncedAt:Date.now(),sessionKey};
      // An unresolved masked account must never be written into the Guest record.
      const mapped=wallet.key!=='__guest__'&&(!wallet.username||wallet.username==='Guest'||!state.username||String(wallet.username).trim().toLowerCase()===String(state.username).trim().toLowerCase());
      if(mapped){
        wallet.tokens=confirmed.starCoins;
        wallet.pendingShareCredits=confirmed.pendingShareCredits;
        wallet.shareCount=confirmed.shareCount;
        if(Array.isArray(state.ledger)&&state.ledger.length){
          const local=Array.isArray(wallet.ledger)?wallet.ledger:[];
          const byId=new Map([...local,...state.ledger].map(x=>[x?.id||x?.referenceId,x]));
          wallet.ledger=[...byId.values()].slice(-500);
        }
        if(Array.isArray(state.watchHistory))wallet.watchHistory=state.watchHistory.slice(-500);
        if(state.username)wallet.username=String(state.username);
        store.save(wallet);
      }
      cloudStarState=confirmed;
      refreshWalletUI();
      setStarCloudStatus('StarQuest confirmed • '+new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}));
      return cloudStarState;
    }catch(error){
      if(readNumber===starCloudReadNumber)setStarCloudStatus('Cached balance • StarQuest sync pending');
      if(error?.message!=='ledger_not_connected')console.warn('StarQuest wallet balance refresh deferred',error);
      return null;
    }
  }
  function refreshWalletOnOpen(){
    refreshWalletUI();
    void refreshAlienCoinCount();
    if(typeof refreshEngineeringAssets==='function')void refreshEngineeringAssets();
    // A modal cannot present an old saved number as if it were just checked.
    void (async()=>{
      await refreshStarCoinCloud();
      try{await window.QuantaStarCoinCloud?.flush?.()}catch{}
      try{await window.QuantaStarCoinCloud?.reconcile?.()}catch{}
      await refreshStarCoinCloud();
    })().catch(error=>console.warn('Wallet modal sync pending',error));
  }

  let cloudBalances={};
  function engineeringAssetValues(data,accountName){
    const empty={gits:null,bits:null};
    if(data?.ok!==true||typeof data.user?.id!=='string'||!data.user.id||!accountName||
      String(data.user.username||'').trim().toLowerCase()!==accountName)return empty;
    const integer=value=>Number.isSafeInteger(value)&&value>=0?value:null;
    return {gits:data.gits?.available===true?integer(data.gits.balance):null,
      bits:data.bubbleBits?.available===true?integer(data.bubbleBits.credited):null};
  }
  let engineeringAssetRead=0,engineeringAssets=null;
  function engineeringIdentity(){
    const session=read(WALLET_SESSION_KEY,null),key=String(session?.key||'');
    const profiles=read(WALLET_USERS_KEY,{});
    const name=String(session?.username||profiles?.[key]?.username||'').trim().toLowerCase();
    return key&&name&&name!=='guest'?JSON.stringify([key,name]):'';
  }
  function renderEngineeringAssets(){
    const panel=document.getElementById('controlPhiWalletPanel');
    const grid=panel?.querySelector('.cp-wallet-assets');
    if(grid&&!grid.querySelector('[data-control-phi-wallet-gits]')){
      for(const [label,attribute] of [['GITs','data-control-phi-wallet-gits'],['Bubble Bits','data-control-phi-wallet-bubble-bits']]){
        const tile=document.createElement('div');tile.className='cp-wallet-asset';
        const title=document.createElement('span');title.textContent=label;
        const count=document.createElement('strong');count.setAttribute(attribute,'');count.textContent='—';
        const hint=document.createElement('small');hint.textContent='Verified credits only';
        tile.append(title,count,hint);grid.appendChild(tile);
      }
    }
    const identity=engineeringIdentity();
    const current=identity&&engineeringAssets?.identity===identity?engineeringAssets:null;
    for(const [attribute,value] of [['data-control-phi-wallet-gits',current?.gits],['data-control-phi-wallet-bubble-bits',current?.bits]]){
      for(const element of document.querySelectorAll('['+attribute+']')){
        element.textContent=Number.isSafeInteger(value)&&value>=0?value.toLocaleString():'—';
      }
    }
  }
  async function refreshEngineeringAssets(){
    const number=++engineeringAssetRead,identity=engineeringIdentity();
    engineeringAssets=null;renderEngineeringAssets();
    if(!identity)return;
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
    try{
      const response=await phiCloudFetch(UNIFIED_WALLET_ENDPOINT+'/v1/wallet/state',{cache:'no-store',signal:controller.signal});
      const data=await response.json();
      if(number!==engineeringAssetRead||identity!==engineeringIdentity()||!response.ok)return;
      const [,name]=JSON.parse(identity);
      engineeringAssets={identity,...engineeringAssetValues(data,name)};
    }catch{/* No local or public snapshot substitutes for authenticated credits. */}
    finally{clearTimeout(timer);if(number===engineeringAssetRead)renderEngineeringAssets()}
  }
  async function refreshCloudBalances(){
    const assets=window.PhiAssetBalances,epochs=Object.fromEntries(['INFINITY','QUANT','MUSIC_QUANT'].map(code=>[code,assets?.beginRead(code)]));
    const readAsset=async(code,url)=>{
      try{
        const response=await phiCloudFetch(url,{cache:'no-store'});
        if(!response.ok)return;
        const data=await response.json().catch(()=>({}));
        const balance=(code==='INFINITY'||code==='MUSIC_QUANT')?Number(data?.balances?.[code]):Number(data?.balance);
        if(!Number.isFinite(balance))return;
        const value=Math.max(0,balance);
        if(assets&&code in epochs){if(assets.accept(code,value,epochs[code]))cloudBalances[code]=value}else cloudBalances[code]=value;
      }catch(error){if(error?.message!=='ledger_not_connected')console.warn(code+' cloud balance refresh deferred',error)}
    };
    await Promise.all([
      readAsset('INFINITY',UNIFIED_WALLET_ENDPOINT+'/v1/wallet/state'),
      readAsset('QUANT',QUANTA_LEDGER_ENDPOINT+'/v1/quants/state'),
      readAsset('MUSIC_QUANT',UNIFIED_WALLET_ENDPOINT+'/v1/wallet/state'),
      refreshStarCoinCloud(),
      refreshEngineeringAssets()
    ]);
    refreshWalletUI();
  }
  // Manual recovery uses the SAME confirmed StarQuest ledger as the Media Star.
  // Never turn a pending receipt into an optimistic spendable balance.
  document.addEventListener('click',event=>{
    const button=event.target.closest?.('[data-control-phi-sync-stars]');
    if(!button||button.disabled)return;
    button.disabled=true;button.textContent='Syncing…';
    void (async()=>{
      try{
        await window.QuantaStarCoinCloud?.flush?.();
        await window.QuantaStarCoinCloud?.reconcile?.();
        await flushStarReceipts();
        await refreshStarCoinCloud();
      }finally{button.disabled=false;button.textContent='Sync StarCoins'}
    })();
  });
  document.addEventListener('starquest:ledger-connected',refreshCloudBalances);
  window.addEventListener('load',refreshCloudBalances);
  window.addEventListener('focus',refreshCloudBalances);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refreshStarCoinCloud()});
  // Media Star confirms the same account's whole coins. Re-read the authoritative
  // StarQuest state including the tenths earned by actions, instead of copying it.
  window.addEventListener('phi:media-star-wallet-synced',()=>{void refreshStarCoinCloud()});
  window.addEventListener('quantaphi:star-coins-cloud',event=>{
    const state=event?.detail;
    if(Array.isArray(state?.settled)&&state.settled.length||state?.wallet_state)
      void refreshStarCoinCloud();
  });
  window.addEventListener('infinity-wallet-updated',refreshCloudBalances);
  window.addEventListener('bubbles:bit-credit',()=>void refreshEngineeringAssets());
  document.addEventListener('starquest:auth-changed',()=>{void refreshCloudBalances();void refreshAlienCoinCount()});
  window.addEventListener('storage',event=>{
    if(event.key==='alien-coin-wallet-session-v1')void refreshAlienCoinCount();
  });
  window.addEventListener('phi:asset-balances',refreshWalletUI);
  window.addEventListener('musicquant:cloud-synced',refreshWalletUI);
  window.addEventListener('musicquant:changed',refreshWalletUI);
  function auxiliaryBalances(){
    let quants=0,infinity=0,musicQuants=0;
    const canonical=canonicalSearchCounts();
    try{
      const state=read('infinity_unified_wallet_v1',null);
      const id=state?.currentWalletId;
      const w=id&&state?.wallets?.[id];
      if(w?.balances){
        quants=Math.max(0,Number(w.balances.QUANT)||0);
        infinity=Math.max(0,Number(w.balances.INFINITY)||0);
        musicQuants=Math.max(0,Number(w.balances.MUSIC_QUANT)||0);
      }
      musicQuants=Math.max(musicQuants,Math.max(0,Number(state?.musicQuants)||0));
    }catch{}
    try{quants=Math.max(quants,Math.max(0,Number(localStorage.getItem('quantaPhiTokens'))||0))}catch{}
    try{const playable=(JSON.parse(localStorage.getItem('musicPhi:quants:v1')||'[]')||[]).length,listening=(JSON.parse(localStorage.getItem('musicPhi:listeningQuants:v1')||'[]')||[]).length;musicQuants=Math.max(musicQuants,playable+listening)}catch{}
    const assets=window.PhiAssetBalances,owned=assets?.snapshot?.();
    const localMusic=Number(window.MusicQuantCloud?.localCount)||musicQuants;
    const musicState=window.MusicQuantCloud?.state;
    const hasCloud=code=>Object.prototype.hasOwnProperty.call(cloudBalances,code)&&Number.isFinite(Number(cloudBalances[code]));
    const ownedBalance=(code,fallback)=>{
      if(hasCloud(code))return Math.max(0,Number(cloudBalances[code]));
      const item=owned?.[code];if(item&&(item.cloud||item.pending))return Math.max(0,Number(item.balance)||0);
      return Math.max(0,Number(fallback)||0);
    };
    return {
      quants:ownedBalance('QUANT',quants),
      infinity:ownedBalance('INFINITY',canonical.infinity),
      omni:canonical.omni,
      quantaWebsites:canonical.quants,
      legacy:canonical.legacy,
      total:ownedBalance('INFINITY',canonical.total),
      musicQuants:ownedBalance('MUSIC_QUANT',localMusic), // Dedicated receipt count is not Unified Wallet balance.
      pianoQuants:Number(window.MusicQuantCloud?.pianoCount)||0,
      listeningQuants:Number(window.MusicQuantCloud?.listeningCount)||0
    };
  }

  // Alien Coin is a separate token inventory, never an inferred Infinity/Quant balance.
  // Unknown, disconnected and failed reads must not be painted as zero owned tokens.
  let alienCoinCloud={count:null,status:'Not connected'},alienCoinReadEpoch=0;
  function alienCoinCount(){return alienCoinCloud.count}
  async function refreshAlienCoinCount(){
    const epoch=++alienCoinReadEpoch;
    let session='';try{session=localStorage.getItem('alien-coin-wallet-session-v1')||''}catch{}
    if(!session){alienCoinCloud={count:null,status:'Connect Alien Coin to verify holdings'};refreshWalletUI();return null}
    alienCoinCloud={count:null,status:'Checking Alien Coin ledger…'};refreshWalletUI();
    try{
      // Read through the already registered QuantaPhi same-origin proxy.
      // Never send an account bearer token from a third-party copy of this UI.
      if(location.origin!=='https://quantaphi.org')throw new Error('canonical_origin_required');
      const response=await fetch('/alien-coin/api/tokens',{
        headers:{Authorization:'Bearer '+session},credentials:'omit',cache:'no-store',
        signal:AbortSignal.timeout(12000)
      });
      const data=await response.json().catch(()=>null);
      let stillSelected='';try{stillSelected=localStorage.getItem('alien-coin-wallet-session-v1')||''}catch{}
      if(epoch!==alienCoinReadEpoch||stillSelected!==session)return null;
      if(!response.ok||!Array.isArray(data?.tokens))throw new Error('unverified_account_or_response');
      const count=data.tokens.length;
      alienCoinCloud={count,status:'Confirmed token records returned by Alien Coin; not a cash valuation'};
      refreshWalletUI();return count;
    }catch(error){
      if(epoch!==alienCoinReadEpoch)return null;
      alienCoinCloud={count:null,status:'Alien Coin ledger unavailable or not authorized; holdings unchanged'};
      refreshWalletUI();return null;
    }
  }

  function walletSnapshot(){
    const store=walletStore();
    const wallet=normalizeWallet(store.profile);
    const assets=auxiliaryBalances();
    const session=read(WALLET_SESSION_KEY,null);
    const verified=cloudStarState&&cloudStarState.sessionKey===String(session?.key||'')?cloudStarState:null;
    const whole=verified?verified.starCoins:wallet.tokens;
    const tenths=verified?verified.pendingShareCredits:wallet.pendingShareCredits;
    const starCoins=Math.round((whole+(tenths/10))*10)/10;return {balance:starCoins,starCoins,wholeStarCoins:whole,progressToNextCoin:tenths,shareCount:verified?verified.shareCount:wallet.shareCount,username:verified?verified.username:wallet.username||'Guest',totalTokens:assets.total,quants:assets.quants,omni:assets.omni,infinity:assets.infinity,quantaWebsites:assets.quantaWebsites,legacy:assets.legacy,musicQuants:assets.musicQuants,pianoQuants:assets.pianoQuants,listeningQuants:assets.listeningQuants,alienCoins:alienCoinCount(),alienCoinStatus:alienCoinCloud.status,cardoneNotesStatus:'Research reference only · no verified owned value'};
  }

  function importLegacyStarCoinBalance(amount,source='legacy'){
    const legacy=Math.round(Math.max(0,Number(amount)||0)*10)/10;
    const store=walletStore();
    const wallet=normalizeWallet(store.profile);
    const current=Math.round((wallet.tokens+(wallet.pendingShareCredits/10))*10)/10;
    if(!(legacy>current+0.0001)){
      refreshWalletUI();
      return {...walletSnapshot(),restored:false,legacy,current};
    }
    const whole=Math.floor(legacy+1e-9);
    const tenths=Math.max(0,Math.min(9,Math.round((legacy-whole)*10)));
    wallet.tokens=whole;
    wallet.pendingShareCredits=tenths;
    wallet.shareCount=Math.max(wallet.shareCount,whole*10+tenths);
    const referenceId='legacy-starcoin:'+clean(source,120);
    wallet.ledger.push({
      id:'tx-legacy-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),
      type:'legacy_balance_recovery',
      amount:Math.round((legacy-current)*10)/10,
      balance:wallet.tokens,
      pendingShareCredits:wallet.pendingShareCredits,
      reason:'Recovered legacy StarCoin balance',
      referenceId,
      createdAt:Date.now(),
      source:'control-phi-recovery'
    });
    wallet.ledger=wallet.ledger.slice(-500);
    store.save(wallet);
    const detail={balance:wallet.tokens,progressToNextCoin:wallet.pendingShareCredits,restored:true,legacy,previous:current,source};
    window.dispatchEvent(new CustomEvent('controlphi:wallet-change',{detail}));
    refreshWalletUI();
    return {...walletSnapshot(),...detail};
  }

  function refreshWalletUI(){
    const snapshot=walletSnapshot();
    renderEngineeringAssets();
    const panel=document.getElementById('controlPhiWalletPanel');
    if(panel&&!panel.querySelector('[data-coin-wallet-registry]')){
      const group=document.createElement('section');
      group.dataset.coinWalletRegistry='1';group.setAttribute('aria-label','Infinity braided coin registry');
      group.style.cssText='margin:12px 0;padding:10px;border:1px solid #6c869d;border-radius:12px;background:#142335;color:#fff';
      const title=document.createElement('strong');title.textContent='Infinity braided coins · wallet registry';
      const alien=document.createElement('a');alien.href='/infinity-coin-cards.html#alien-coin';alien.textContent='Alien Coin · view owned token details';
      const cardone=document.createElement('a');cardone.href='/infinity-coin-cards.html#cardone-notes';cardone.textContent='Cardone Capital Notes · research reference';
      for(const link of [alien,cardone])link.style.cssText='display:block;color:#bde6ff;margin-top:8px;font-size:13px';
      const note=document.createElement('p');note.textContent='Cardone is not an owned security, balance or mint. Alien Coin holdings require a verified server response.';
      note.style.cssText='margin:8px 0 0;color:#d4e2eb;font-size:11px';
      const status=document.createElement('small');status.dataset.controlPhiWalletAlienStatus='1';status.style.cssText='display:block;margin-top:8px;color:#b5d5e8';
      group.append(title,alien,cardone,note,status);panel.append(group);
    }
    if(panel&&!panel.querySelector('[data-crusher-research-history]')){
      const link=document.createElement('a');link.dataset.crusherResearchHistory='1';
      link.href='/bitcoin-crusher/?history=1#researchHistory';link.textContent='Open research article history';
      link.style.cssText='display:block;margin-top:12px;color:#e6c5ff;text-decoration:underline';panel.appendChild(link);
    }
    document.querySelectorAll('[data-control-phi-wallet-balance]').forEach(el=>{const value=String(snapshot.balance);if(el.textContent!==value)el.textContent=value});
    document.querySelectorAll('[data-control-phi-wallet-progress]').forEach(el=>{const value=`${snapshot.progressToNextCoin}/10`;if(el.textContent!==value)el.textContent=value});
    document.querySelectorAll('[data-control-phi-wallet-menu-balance]').forEach(el=>{const value=`${snapshot.balance} ⭐`;if(el.textContent!==value)el.textContent=value});
    document.querySelectorAll('[data-control-phi-wallet-menu-progress]').forEach(el=>{const value=`${snapshot.progressToNextCoin}/10`;if(el.textContent!==value)el.textContent=value});
    document.querySelectorAll('[data-control-phi-wallet-total]').forEach(el=>{const value=String(snapshot.totalTokens);if(el.textContent!==value)el.textContent=value});
        document.querySelectorAll('[data-control-phi-wallet-quants]').forEach(el=>{const value=String(snapshot.quants);if(el.textContent!==value)el.textContent=value});
    document.querySelectorAll('[data-control-phi-wallet-omni]').forEach(el=>{const value=String(snapshot.omni);if(el.textContent!==value)el.textContent=value});
    document.querySelectorAll('[data-control-phi-wallet-legacy]').forEach(el=>{const value=String(snapshot.legacy);if(el.textContent!==value)el.textContent=value});
    document.querySelectorAll('[data-control-phi-wallet-infinity]').forEach(el=>{const value=String(snapshot.infinity);if(el.textContent!==value)el.textContent=value});
    document.querySelectorAll('[data-control-phi-wallet-quanta-websites]').forEach(el=>{const value=String(snapshot.quantaWebsites);if(el.textContent!==value)el.textContent=value});
    document.querySelectorAll('[data-control-phi-wallet-piano]').forEach(el=>{const value=String(snapshot.pianoQuants);if(el.textContent!==value)el.textContent=value});
    document.querySelectorAll('[data-control-phi-wallet-listening]').forEach(el=>{const value=String(snapshot.listeningQuants);if(el.textContent!==value)el.textContent=value});
    document.querySelectorAll('[data-control-phi-wallet-music-quants]').forEach(el=>{const value=String(snapshot.musicQuants);if(el.textContent!==value)el.textContent=value});
    document.querySelectorAll('[data-control-phi-wallet-alien-coins]').forEach(el=>{const value=snapshot.alienCoins===null?'—':String(snapshot.alienCoins);if(el.textContent!==value)el.textContent=value});
    document.querySelectorAll('[data-control-phi-wallet-alien-status]').forEach(el=>{if(el.textContent!==snapshot.alienCoinStatus)el.textContent=snapshot.alienCoinStatus});
    const button=document.getElementById('controlPhiWalletButton');
    const buttonMarkup=`<span class="cp-wallet-button-label">Wallet</span><span aria-hidden="true">⭐</span><strong>${snapshot.balance}</strong><small>${snapshot.progressToNextCoin}/10</small>`;
    if(button && button.innerHTML!==buttonMarkup)button.innerHTML=buttonMarkup;
    const name=document.querySelector('[data-control-phi-wallet-name]');
    if(name&&name.textContent!==snapshot.username)name.textContent=snapshot.username;
    return snapshot;
  }

  function recentConfirmedShare(wallet,now,reference=''){
    const ref=clean(reference||location.href,700);
    const ownReceipt=wallet.shareEvents.some(event=>{
      const when=Number(event?.createdAt||0);
      return when&&Math.abs(now-when)<3500&&event?.confirmed!==false&&event?.verified!==false&&event?.source==='control-phi-fallback'&&clean(event?.contentId,700)===ref;
    });
    if(ownReceipt)return true;
    return wallet.ledger.some(entry=>{
      const when=Number(entry?.createdAt||entry?.at||0);
      return when&&Math.abs(now-when)<3500&&(entry?.type==='share_credit'||entry?.type==='share_reward');
    });
  }

  const REWARD_QUEUE='phi:pendingStarCoinReceipts:v1';
  let rewardSyncing=false;
  async function queueStarReceipt(id,reference,method){
    const rawId=String(id||'');
    let receiptId='';
    try{
      if(globalThis.crypto?.subtle&&typeof TextEncoder==='function'){
        const bytes=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(rawId));
        receiptId='phi-reward:'+Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
      }
    }catch(error){console.warn('Star Coin receipt digest fallback used',error)}
    if(!receiptId){
      let hash=2166136261;
      for(let i=0;i<rawId.length;i++){hash^=rawId.charCodeAt(i);hash=Math.imul(hash,16777619)}
      receiptId='phi-reward:fnv1a-'+(hash>>>0).toString(16).padStart(8,'0');
    }
    const items=read(REWARD_QUEUE,[]);
    if(!items.some(x=>x.attemptId===receiptId)){
      const saved=write(REWARD_QUEUE,[...items,{attemptId:receiptId,contentId:reference,method}]);
      if(!saved){console.warn('Star Coin receipt could not be persisted locally');return false}
    }
    void flushStarReceipts();
    return true;
  }
  // StarQuest, not the Quanta action catalog, owns spendable StarCoin rewards.
  // Always use the enrolled StarQuest device identity, including restored Cloudflare
  // accounts. The Infinity wallet class alone may be unavailable on this page.
  let lastStarPayoutStatus='';
  function starPayoutStatus(message,pending=0){
    const detail={message,pending,confirmed:pending===0,updatedAt:Date.now()};
    if(message!==lastStarPayoutStatus){
      lastStarPayoutStatus=message;
      try{window.dispatchEvent(new CustomEvent('quantaphi:starcoin-payout-status',{detail}))}catch{}
    }
    let indicator=document.getElementById('quantaStarPayoutStatus');
    if(!indicator&&message){
      const button=document.getElementById('controlPhiWalletButton');
      if(button){
        indicator=document.createElement('small');
        indicator.id='quantaStarPayoutStatus';
        indicator.setAttribute('role','status');
        indicator.setAttribute('aria-live','polite');
        indicator.style.cssText='display:inline-block;margin:4px 8px;color:#805500;font:600 11px system-ui;max-width:250px;vertical-align:middle';
        button.insertAdjacentElement('afterend',indicator);
      }
    }
    if(indicator){indicator.textContent=message;indicator.hidden=!message;indicator.dataset.pending=String(pending>0)}
  }
  async function starQuestPayoutToken(){
    const bridge=window.QuantaCloudConnection;
    let token=starQuestDeviceToken();
    if(!token&&typeof bridge?.resolveDeviceToken==='function'){
      try{token=await bridge.resolveDeviceToken()}catch(error){console.warn('StarQuest device recovery deferred',error)}
    }
    if(!token){
      const Wallet=window.InfinityCloudWallet||window.InfinityUnifiedWallet;
      try{if(Wallet)token=new Wallet({appName:document.title}).token()}catch{}
    }
    return /^sq_[A-Za-z0-9_-]{32,}$/.test(String(token||''))?token:'';
  }
  async function flushStarReceipts(){
    if(rewardSyncing)return {pending:read(REWARD_QUEUE,[]).length};
    const queued=read(REWARD_QUEUE,[]);
    if(!queued.length)return {pending:0,ok:true};
    rewardSyncing=true; // Lock before resolving credentials, including simultaneous button taps.
    let token='';
    try{token=await starQuestPayoutToken()}catch(error){console.warn('StarQuest token lookup deferred',error)}
    if(!token){
      rewardSyncing=false;
      starPayoutStatus(queued.length+' StarCoin reward'+(queued.length===1?'':'s')+' pending wallet connection',queued.length);
      return {pending:queued.length,ok:false,reason:'ledger_not_connected'};
    }
    let lastError='';
    try{
      for(const receipt of read(REWARD_QUEUE,[])){
        const response=await fetch(STARQUEST_ENDPOINT+'/v1/shares',{
          method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},
          body:JSON.stringify(receipt),signal:AbortSignal.timeout(12000),cache:'no-store'});
        const payload=await response.json().catch(()=>({}));
        if(!response.ok||payload.ok!==true||!(payload.credited===true||payload.duplicate===true)){
          lastError=String(payload.error||'HTTP '+response.status);
          break;
        }
        // Remove only once StarQuest acknowledges credit or the same receipt ID.
        const remaining=read(REWARD_QUEUE,[]).filter(x=>x.attemptId!==receipt.attemptId);
        if(!write(REWARD_QUEUE,remaining)){
          lastError='reward_receipt_storage_unavailable';break;
        }
      }
    }catch(error){lastError=String(error?.message||error||'network_error')}
    finally{rewardSyncing=false}
    const remaining=read(REWARD_QUEUE,[]).length;
    if(remaining){
      if(lastError)console.warn('StarCoin payout receipts retained for retry',lastError);
      starPayoutStatus(remaining+' StarCoin reward'+(remaining===1?'':'s')+' pending sync',remaining);
      // If another tap was queued during this request, drain it without waiting for a reload.
      if(!lastError)setTimeout(()=>{void flushStarReceipts()},100);
    }else{
      starPayoutStatus('StarCoin wallet synced',0);
      void refreshStarCoinCloud();
    }
    return {pending:remaining,ok:!remaining,reason:lastError};
  }
  for(const event of ['load','online','focus'])window.addEventListener(event,flushStarReceipts);
  document.addEventListener('starquest:ledger-connected',flushStarReceipts);
  document.addEventListener('starquest:auth-changed',flushStarReceipts);
  window.addEventListener('quantaphi:wallet-linked',flushStarReceipts);
  window.addEventListener('online',()=>{void flushStarReceipts()});

  function ensureResearchSpinCredit(receipt){
    const ref=clean(receipt?.reference_id||'',800);
    if(!ref||receipt?.kind!=='spin'||Number(receipt?.tenths)!==10)return {...walletSnapshot(),awarded:0,alreadyRecorded:false};
    const store=walletStore(),wallet=normalizeWallet(store.profile);
    const eventKey='cloud-research-spin:'+ref;
    const applied=Array.isArray(wallet.cloudSpinReceipts)?wallet.cloudSpinReceipts:[];
    if(applied.includes(ref)||wallet.ledger.some(x=>x?.referenceId===eventKey))return {...walletSnapshot(),awarded:0,alreadyRecorded:true};
    const now=Date.now();
    wallet.tokens+=1;
    wallet.cloudSpinReceipts=[...applied,ref].slice(-10000);
    wallet.ledger.push({id:'tx-research-'+now.toString(36)+'-'+Math.random().toString(36).slice(2,8),
      type:'research_spin_credit',amount:1,balance:wallet.tokens,pendingShareCredits:wallet.pendingShareCredits,
      reason:clean(receipt.research?.title||'Sourced research spin',180),referenceId:eventKey,
      research:receipt.research||null,createdAt:now,source:'quanta-phi-cloud'});
    wallet.ledger=wallet.ledger.slice(-500);store.save(wallet);
    const detail={awarded:1,balance:wallet.tokens,kind:'research-spin',referenceId:ref};
    window.dispatchEvent(new CustomEvent('controlphi:wallet-change',{detail}));
    refreshWalletUI();
    return detail;
  }

  function ensureActionCredit(reference='',kind='collect'){
    const store=walletStore();
    const wallet=normalizeWallet(store.profile);
    const ref=clean(reference||location.href,700);
    const eventKey=`action:${clean(kind,40)}:${ref}`;
    const already=wallet.ledger.some(entry=>entry?.referenceId===eventKey||(entry?.type===`${kind}_credit`&&entry?.referenceId===ref));
    if(already){void queueStarReceipt(eventKey,ref,kind);refreshWalletUI();return {...walletSnapshot(),awarded:0,alreadyRecorded:true}}
    const now=Date.now();
    wallet.pendingShareCredits+=1;
    let awarded=0;
    while(wallet.pendingShareCredits>=10){wallet.pendingShareCredits-=10;wallet.tokens+=1;awarded+=1}
    wallet.ledger.push({id:`tx-action-${now.toString(36)}-${Math.random().toString(36).slice(2,8)}`,type:`${clean(kind,40)}_credit`,amount:awarded,balance:wallet.tokens,pendingShareCredits:wallet.pendingShareCredits,reason:`${kind} reward credit`,referenceId:eventKey,createdAt:now,source:'control-phi'});
    wallet.ledger=wallet.ledger.slice(-500);
    store.save(wallet);
    queueStarReceipt(eventKey,ref,kind);
    const detail={progressToNextCoin:wallet.pendingShareCredits,awarded,balance:wallet.tokens,source:'control-phi',kind};
    window.dispatchEvent(new CustomEvent('controlphi:wallet-change',{detail}));
    refreshWalletUI();
    return detail;
  }

  function ensureShareCredit(reference='',method='web_share_api'){
    const store=walletStore();
    const wallet=normalizeWallet(store.profile);
    const now=Date.now();
    if(recentConfirmedShare(wallet,now,reference)){
      refreshWalletUI();
      return {...walletSnapshot(),awarded:0,alreadyRecorded:true};
    }
    const attemptId=`controlphi-share-${now.toString(36)}-${Math.random().toString(36).slice(2,8)}`;
    wallet.shareCount+=1;
    wallet.pendingShareCredits+=1;
    wallet.shareEvents.push({id:attemptId,attemptId,contentId:clean(reference||location.href,700),method,confirmed:true,verified:true,createdAt:now,source:'control-phi-fallback'});
    let awarded=0;
    while(wallet.pendingShareCredits>=10){wallet.pendingShareCredits-=10;wallet.tokens+=1;awarded+=1}
    wallet.ledger.push({id:`tx-${attemptId}`,type:awarded?'share_reward':'share_credit',amount:awarded,balance:wallet.tokens,pendingShareCredits:wallet.pendingShareCredits,reason:awarded?'Share reward: 10 completed shares':`Confirmed share receipt ${wallet.pendingShareCredits}/10`,referenceId:attemptId,createdAt:now,source:'control-phi-fallback'});
    wallet.shareEvents=wallet.shareEvents.slice(-250);
    wallet.ledger=wallet.ledger.slice(-500);
    store.save(wallet);
    queueStarReceipt(attemptId,clean(reference||location.href,500),method);
    const detail={progressToNextCoin:wallet.pendingShareCredits,awarded,balance:wallet.tokens,shareCount:wallet.shareCount,source:'control-phi-fallback'};
    window.dispatchEvent(new CustomEvent('starquest:share-progress',{detail}));
    window.dispatchEvent(new CustomEvent('controlphi:wallet-change',{detail}));
    refreshWalletUI();
    return detail;
  }

  function shopCart(){const items=read(SHOP_CART_KEY,[]);return Array.isArray(items)?items:[]}

  function reconcileCollectedAds(){const items=shopCart();let credited=0;items.forEach(item=>{const ref=clean(item?.id||item?.url||item?.title,700);if(!ref)return;const result=ensureActionCredit(ref,'collect');if(!result?.alreadyRecorded)credited+=1});return {items:items.length,credited,...walletSnapshot()}}

  function injectWalletIntoMenu(){
    const nav=document.querySelector('details.channel-menu nav,details[data-channel-menu] nav,.qmenu,#controlPhiPanel .control-phi-links');
    if(!nav)return;
    let item=document.getElementById('controlPhiWalletMenuButton');
    if(!item){
      item=document.createElement('button');
      item.id='controlPhiWalletMenuButton';
      item.type='button';
      item.setAttribute('aria-label','Open StarCoin wallet');
      item.innerHTML='<span aria-hidden="true">⭐</span><span class="cp-wallet-menu-name"><strong>Unified Wallet</strong><small>StarCoin · Quants · Music Quants · Infinity · Alien Coin · GITs · Bubble Bits · Cardone Notes reference</small></span><span class="cp-wallet-menu-value"><strong data-control-phi-wallet-menu-balance>0 ⭐</strong><small><span data-control-phi-wallet-quants>0</span> Q · <span data-control-phi-wallet-music-quants>0</span> MQ · <span data-control-phi-wallet-total>0</span> Infinity · <span data-control-phi-wallet-alien-coins>—</span> Alien</small></span>';
      item.addEventListener('click',()=>document.getElementById('controlPhiWalletButton')?.click());
    }
    if(item.parentElement!==nav)nav.prepend(item);
    let cart=document.getElementById('controlPhiShopCartMenuButton');if(!cart){cart=document.createElement('button');cart.id='controlPhiShopCartMenuButton';cart.type='button';cart.innerHTML='<span aria-hidden="true">🛒</span><span class="cp-wallet-menu-name"><strong>Shopping Cart</strong><small>Collected advertisements</small></span><span class="cp-wallet-menu-value"><strong data-control-phi-cart-count>0</strong><small>saved ads</small></span>';cart.addEventListener('click',()=>location.assign('https://www-infinity4.github.io/Shop-Phi/?view=cart'))}if(cart.parentElement!==nav)item.insertAdjacentElement('afterend',cart);document.querySelectorAll('[data-control-phi-cart-count]').forEach(el=>el.textContent=String(shopCart().length));
    cart.hidden=true;
    refreshWalletUI();
  }

  function watchWalletMenu(){
    if(window.__controlPhiWalletMenuObserver||!document.body)return;
    const observer=new MutationObserver(()=>{if(document.querySelector('details.channel-menu nav,details[data-channel-menu] nav,.qmenu,#controlPhiPanel .control-phi-links')&&!document.getElementById('controlPhiWalletMenuButton'))injectWalletIntoMenu()});
    observer.observe(document.body,{childList:true,subtree:true});
    window.__controlPhiWalletMenuObserver=observer;
  }

  function injectWallet(){
    const prebuilt=document.getElementById('controlPhiWalletButton');
    const prebuiltPanel=document.getElementById('controlPhiWalletPanel');
    if(prebuilt&&prebuiltPanel){
      prebuilt.onclick=event=>{event.stopPropagation();prebuiltPanel.hidden=!prebuiltPanel.hidden;prebuilt.setAttribute('aria-expanded',String(!prebuiltPanel.hidden));if(!prebuiltPanel.hidden)refreshWalletOnOpen()};
      prebuilt.dataset.controlPhiWalletBound='1';
      injectWalletIntoMenu();watchWalletMenu();refreshWalletUI();return
    }
    const existingTrigger=prebuilt||document.querySelector('[data-control-phi-wallet-trigger]');
    const style=document.createElement('style');
    style.id='controlPhiWalletStyle';
    style.textContent='#controlPhiWalletButton{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:7px 10px;border:1px solid rgba(255,255,255,.18);border-radius:12px;background:#141923;color:#fff;font:800 13px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.22)}#controlPhiWalletButton small{opacity:.72;font-size:10px}#controlPhiWalletButton.control-phi-wallet-floating{position:fixed;right:68px;bottom:16px;z-index:10001;background:#0b1020}#controlPhiWalletPanel{position:fixed;right:16px;bottom:68px;z-index:10002;width:min(330px,calc(100vw - 32px));padding:14px;border:1px solid rgba(255,255,255,.18);border-radius:16px;background:#080b12;color:#fff;box-shadow:0 24px 70px rgba(0,0,0,.58);font:500 14px/1.45 system-ui,sans-serif}#controlPhiWalletPanel[hidden]{display:none}#controlPhiWalletPanel .cp-wallet-row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:7px 0}#controlPhiWalletPanel .cp-wallet-assets{display:grid;grid-template-columns:repeat(2,1fr);gap:7px;margin:10px 0}#controlPhiWalletPanel .cp-wallet-asset{border:1px solid rgba(255,255,255,.13);border-radius:11px;padding:9px 6px;text-align:center;background:#111827}#controlPhiWalletPanel .cp-wallet-asset span,#controlPhiWalletPanel .cp-wallet-asset small{display:block;font-size:10px;color:#cbd5e1}#controlPhiWalletPanel .cp-wallet-asset strong{display:block;font-size:18px;margin:3px 0}#controlPhiWalletPanel strong{font-size:18px}#controlPhiWalletPanel p{margin:10px 0 0;color:#cbd5e1;font-size:12px}#controlPhiWalletMenuButton{width:100%;min-height:50px;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:9px;padding:9px 11px;margin:2px 0 5px;border:1px solid rgba(255,221,89,.34);border-radius:12px;background:linear-gradient(135deg,rgba(122,83,12,.38),rgba(18,15,9,.92));color:#fff;text-align:left;cursor:pointer;font:800 12px/1.2 system-ui,sans-serif}#controlPhiWalletMenuButton>span:first-child{font-size:18px}.cp-wallet-menu-name,.cp-wallet-menu-value{display:grid;gap:2px}.cp-wallet-menu-name small,.cp-wallet-menu-value small{font-size:10px;color:#d8c985}.cp-wallet-menu-value{justify-items:end}';
    document.head.appendChild(style);
    const button=existingTrigger||document.createElement('button');
    button.id='controlPhiWalletButton';button.type='button';button.setAttribute('aria-label','Open unified wallet');button.setAttribute('aria-expanded','false');
    const panel=document.createElement('section');panel.id='controlPhiWalletPanel';panel.hidden=true;panel.setAttribute('aria-label','Unified wallet');panel.innerHTML='<div class="cp-wallet-row"><span data-control-phi-wallet-name>Guest</span><strong>Unified Wallet</strong></div><div class="cp-wallet-assets"><div class="cp-wallet-asset"><span>Star Coins</span><strong><span data-control-phi-wallet-balance>0</span> ⭐</strong><small data-control-phi-wallet-progress>0/10</small><small data-control-phi-star-sync>Cached • checking StarQuest</small><button type="button" data-control-phi-sync-stars style="margin-top:7px;border:1px solid #d7b85d;background:#ffe99d;border-radius:9px;padding:6px;color:#382600;font-weight:800;font-size:11px">Sync StarCoins</button></div><div class="cp-wallet-asset"><span>Owned Infinity tokens</span><strong data-control-phi-wallet-total>0</strong><small>One website token type</small></div><div class="cp-wallet-asset"><span>Created through Infinity Phi</span><strong data-control-phi-wallet-infinity>0</strong><small>tokens</small></div><div class="cp-wallet-asset"><span>Created through Omni Phi</span><strong data-control-phi-wallet-omni>0</strong><small>tokens</small></div><div class="cp-wallet-asset"><span>Quants</span><strong data-control-phi-wallet-quants>0</strong><small>Independent spendable balance</small></div><div class="cp-wallet-asset"><span>Created through QuantaPhi</span><strong data-control-phi-wallet-quanta-websites>0</strong><small>Infinity tokens</small></div><div class="cp-wallet-asset"><span>Legacy / metadata pending</span><strong data-control-phi-wallet-legacy>0</strong><small>counted, details not recovered yet</small></div><div class="cp-wallet-asset"><span>Music Quants</span><strong data-control-phi-wallet-music-quants>0</strong><small><span data-control-phi-wallet-piano>0</span> five-note + <span data-control-phi-wallet-listening>0</span> listening</small></div><div class="cp-wallet-asset"><span>Alien Coins</span><strong data-control-phi-wallet-alien-coins>—</strong><small>Only confirmed token records</small></div></div><p>Each search creates an Infinity website token and a separate Quant. Spending either changes only that asset. Music Quants combine five-note and listening records.</p>';
    const host=document.querySelector('.head-actions,.qbalances,[data-control-phi-wallet-host]');
    if(!existingTrigger){if(host)host.appendChild(button);else{button.classList.add('control-phi-wallet-floating');document.body.appendChild(button)}}
    document.body.appendChild(panel);
    const toggle=()=>{panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden)refreshWalletOnOpen()};
    button.onclick=event=>{event.stopPropagation();toggle()};button.dataset.controlPhiWalletBound='1';
    document.addEventListener('click',event=>{if(panel.hidden||event.target===button||button.contains(event.target)||panel.contains(event.target)||event.target?.closest?.('#controlPhiWalletMenuButton'))return;panel.hidden=true;button.setAttribute('aria-expanded','false')});
    injectWalletIntoMenu();
    watchWalletMenu();
    refreshWalletUI();
    refreshAlienCoinCount();
    void refreshCloudBalances();
  }

  function recordShare(input={}){
    const now=new Date();
    const payload=normalizePayload(input);
    const query=clean(input.searchQuery||searchTerms(payload)||payload.title,500);
    const signature=signatureOf(payload);
    const feed=read(SHARE_KEY,[]);
    const newest=feed[0];
    if(newest&&newest.shareSignature===signature&&Date.now()-Date.parse(newest.collectedAt||0)<DEDUPE_WINDOW_MS)return newest;
    const id=clean(input.id,120)||`share-${now.getTime().toString(36)}-${Math.random().toString(36).slice(2,9)}`;
    const trackingUrl=clean(input.trackingUrl||buildTrackingUrl(payload,id,input.platform||input.shareMethod||'share'),1800);
    const event={id,storyKey:id,title:payload.title||'Shared story',extract:describe(payload,query),url:payload.url,image:payload.image,domain:payload.channel||location.hostname,channel:payload.channel,searchQuery:query,collectedAt:now.toISOString(),kind:'shared-news',shareConfirmed:input.shareConfirmed!==false,shareMethod:clean(input.shareMethod||'web_share_api',60),platform:clean(input.platform||'',40),trackingUrl,shareSignature:signature,source:'control-phi'};
    feed.unshift(event);
    write(SHARE_KEY,feed.slice(0,MAX_SHARES));
    recordInterest('share',payload,{query,shareId:id,platform:event.platform,trackingUrl});
    recordActivity('share',query,{shareId:id});
    window.dispatchEvent(new CustomEvent('controlphi:shared',{detail:event}));
    return event;
  }

  function sharePlan(data={},platform='share'){
    const payload=normalizePayload(data);
    const id=`share-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,9)}`;
    return {id,payload,platform,trackingUrl:buildTrackingUrl(payload,id,platform)};
  }

  function installShareBridge(){
    if(typeof navigator.share!=='function'||navigator.share.__controlPhi)return;
    const nativeShare=navigator.share.bind(navigator);
    const wrapped=async(data={})=>{
      const plan=sharePlan(data,'web_share_api');
      const outgoing={...data,title:data.title||plan.payload.title,text:data.text||plan.payload.text,url:plan.payload.url};
      const result=await nativeShare(outgoing);
      recordShare({...plan.payload,id:plan.id,trackingUrl:plan.trackingUrl,shareConfirmed:true,shareMethod:'web_share_api',platform:'external'});
      // QuantaPhi page actions use a single authenticated server payout,
      // issued by QuantaStarCredit AFTER this native share succeeds.
      if(!window.__quantaStarServerSettlement)setTimeout(()=>ensureShareCredit(plan.payload.url,'web_share_api'),900);
      return result;
    };
    wrapped.__controlPhi=true;
    try{Object.defineProperty(navigator,'share',{configurable:true,value:wrapped})}catch{try{navigator.share=wrapped}catch{}}
  }

  function installShareLinkBridge(){
    if(document.documentElement.dataset.controlPhiShareLinks==='1')return;
    document.documentElement.dataset.controlPhiShareLinks='1';
    document.addEventListener('click',event=>{
      const anchor=event.target&&event.target.closest?event.target.closest('a[href]'):null;
      if(!anchor)return;
      let shareUrl;
      try{shareUrl=new URL(anchor.href,location.href)}catch{return}
      if(!/(twitter\.com\/intent\/tweet|x\.com\/intent\/post|facebook\.com\/sharer|linkedin\.com\/sharing|reddit\.com\/submit|mailto:)/i.test(shareUrl.href))return;
      const platform=platformFromHref(shareUrl.href);
      let target=location.href;
      if(shareUrl.protocol!=='mailto:')target=shareUrl.searchParams.get('url')||shareUrl.searchParams.get('u')||location.href;
      const plan=sharePlan({title:document.title,text:nowPlaying()||pageMeta('description'),url:target,image:pageMeta('og:image')||pageMeta('twitter:image'),channel:pageChannel()},platform);
      if(shareUrl.protocol!=='mailto:'){
        if(shareUrl.searchParams.has('u'))shareUrl.searchParams.set('u',plan.payload.url);else shareUrl.searchParams.set('url',plan.payload.url);
        anchor.href=shareUrl.href;
      }
      recordShare({...plan.payload,id:plan.id,trackingUrl:plan.trackingUrl,shareConfirmed:false,shareMethod:'share_link',platform});
    },true);
  }

  function installCrossTabBridge(){
    window.addEventListener('storage',event=>{
      if(event.key===SHARE_KEY)window.dispatchEvent(new CustomEvent('controlphi:shared',{detail:{external:true}}));
      if(event.key===INTEREST_KEY)window.dispatchEvent(new CustomEvent('newsphi:interest',{detail:{external:true}}));
      if([WALLET_USERS_KEY,WALLET_SESSION_KEY].includes(event.key)||event.key===null)void refreshEngineeringAssets();
      if([WALLET_GUEST_KEY,WALLET_USERS_KEY,WALLET_SESSION_KEY,'c13b0_infinity_token_ledger_v3','infinityPhi:searchTokens:v1','omniPhi:history:v1','quantaPhiBuildHistoryV1','infinity_unified_wallet_v1','infinity_unified_token_count_v3'].includes(event.key||''))refreshWalletUI();
    });
    window.addEventListener('starquest:share-progress',refreshWalletUI);
    window.addEventListener('controlphi:wallet-change',refreshWalletUI);
    window.addEventListener('infinity-shop-cart-updated',()=>{reconcileCollectedAds();injectWalletIntoMenu()});
  }

  function injectCosmo(){
    if(document.querySelector('script[data-control-phi-cosmo]'))return;
    const script=document.createElement('script');
    script.src=`${ROOT}Cosmo/channel-loader.js?v=20260914-editor2`;
    script.dataset.controlPhiCosmo='1';
    document.body.appendChild(script);
  }

  function injectChannelGuide(){
    if(document.querySelector('script[data-control-phi-guide]'))return;
    const script=document.createElement('script');
    script.src=`${ASSET_ROOT}channel-guide.js?v=20260914-guide1`;
    script.dataset.controlPhiGuide='1';
    document.body.appendChild(script);
  }

  function injectRemote(){
    injectWallet();
    injectCosmo();
    injectChannelGuide();
    if(document.getElementById('controlPhiButton'))return;
    const existingMenu=document.querySelector('details.channel-menu, details[data-channel-menu]');
    if(existingMenu){
      const nav=existingMenu.querySelector('nav')||existingMenu.appendChild(document.createElement('nav'));
      const filter=existingMenu.querySelector('input[type="search"]');
      fetch(`${ASSET_ROOT}channels.json`,{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject()).then(data=>{
        nav.innerHTML=data.channels.map(item=>`<a href="${ROOT}${encodeURIComponent(item.path).replace(/%2F/g,'/')}/" data-name="${item.name.toLowerCase()}">${item.name}</a>`).join('');
        injectWalletIntoMenu();
        if(filter)filter.dispatchEvent(new Event('input'));
      }).catch(()=>{});
      existingMenu.dataset.controlPhi='connected';
      return;
    }
    const css=document.createElement('link');css.rel='stylesheet';css.href=`${ASSET_ROOT}control-phi.css`;document.head.appendChild(css);
    const button=document.createElement('button');button.id='controlPhiButton';button.type='button';button.setAttribute('aria-label','Open Control Phi channels');button.setAttribute('aria-expanded','false');button.textContent='☰';
    const panel=document.createElement('aside');panel.id='controlPhiPanel';panel.setAttribute('aria-hidden','true');panel.innerHTML='<div class="control-phi-head"><strong>Control Phi</strong><button type="button" aria-label="Close channels">×</button></div><p class="control-phi-news">Completed shares feed <a href="'+NEWS_URL+'">News Phi</a> while outward links keep the original channel source and preview.</p><input class="control-phi-search" type="search" placeholder="Find a channel" aria-label="Find a channel"><nav class="control-phi-links" aria-label="Infinity channels"><a href="'+NEWS_URL+'">News Phi</a></nav>';
    document.body.append(button,panel);
    const toggle=(open)=>{panel.classList.toggle('open',open);panel.setAttribute('aria-hidden',String(!open));button.setAttribute('aria-expanded',String(open))};
    button.addEventListener('click',()=>toggle(!panel.classList.contains('open')));panel.querySelector('.control-phi-head button').addEventListener('click',()=>toggle(false));
    const nav=panel.querySelector('.control-phi-links');const input=panel.querySelector('input');
    fetch(`${ASSET_ROOT}channels.json`,{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject()).then(data=>{nav.innerHTML=data.channels.map(item=>`<a href="${ROOT}${encodeURIComponent(item.path).replace(/%2F/g,'/')}/" data-name="${item.name.toLowerCase()}">${item.name}</a>`).join('');injectWalletIntoMenu();filter()}).catch(()=>{});
    function filter(){const term=input.value.trim().toLowerCase();nav.querySelectorAll('a').forEach(a=>a.hidden=!!term&&!a.textContent.toLowerCase().includes(term))}input.addEventListener('input',filter);
  }

  const AD_PHI_ENDPOINT='https://ad-phi.marvaseater.workers.dev';
  const SENSITIVE_AD_TOPICS=/\b(politic|election|religion|health|medical|sexual|race|ethnic|disability|addiction)\b/i;
  function safeAdTopic(input){
    const value=String(input||'').trim().toLowerCase().replace(/\s+/g,' ').slice(0,80);
    return value&&!SENSITIVE_AD_TOPICS.test(value)?value:'';
  }
  async function requestSponsoredCard(topic,placement='phi'){
    const safe=safeAdTopic(topic);if(!safe)return null;
    const url=AD_PHI_ENDPOINT+'/v1/ads/next?topic='+encodeURIComponent(safe)+'&placement='+encodeURIComponent(String(placement||'phi').slice(0,80));
    const response=await fetch(url,{cache:'no-store',credentials:'omit'});
    const payload=await response.json().catch(()=>({}));
    return response.ok&&payload?.ad?payload.ad:null;
  }
  async function renderSponsoredCard(host,topic,placement='phi'){
    const el=typeof host==='string'?document.querySelector(host):host;if(!el)return null;
    const ad=await requestSponsoredCard(topic,placement).catch(()=>null);
    if(!ad){el.replaceChildren();el.hidden=true;return null}
    el.hidden=false;el.replaceChildren();
    const card=document.createElement('article');card.className='control-phi-sponsored-card';
    const label=document.createElement('small');label.textContent='SPONSORED';
    const title=document.createElement('strong');title.textContent=String(ad.title||'Sponsored');
    const body=document.createElement('p');body.textContent=String(ad.body||'');
    const link=document.createElement('a');link.href=String(ad.destinationUrl||'#');link.target='_blank';link.rel='noopener sponsored';link.textContent=String(ad.advertiser||'Visit advertiser');
    card.append(label,title,body,link);el.append(card);return ad;
  }
  function latestExplicitAdTopic(){
    const items=read(INTEREST_KEY,[]);
    if(!Array.isArray(items))return '';
    for(let i=items.length-1;i>=0;i--){const x=items[i]||{};const t=safeAdTopic(x.query||x.title||x.topic||x.reference||'');if(t)return t}
    return '';
  }
  function installSponsoredSlot(){
    if(document.querySelector('[data-control-phi-ad]'))return;
    const host=document.createElement('aside');host.dataset.controlPhiAd='1';host.setAttribute('aria-label','Sponsored');
    host.style.cssText='margin:12px auto;padding:10px;max-width:760px;border:1px solid rgba(127,127,127,.35);border-radius:12px;';
    const mount=()=>{if(!document.body.contains(host))document.body.appendChild(host);const t=latestExplicitAdTopic();if(t)renderSponsoredCard(host,t,location.pathname).catch(()=>{});else host.hidden=true};
    mount();setInterval(mount,30000);
  }
  window.ControlPhi={version:'1.9.3',sourceCounts:canonicalSearchCounts,recordShare,trackingUrl:(input={})=>{const plan=sharePlan(input,input.platform||'share');return plan.trackingUrl},openNews:()=>location.assign(NEWS_URL),shareFeed:()=>read(SHARE_KEY,[]).slice(),interestFeed:()=>read(INTEREST_KEY,[]).slice(),wallet:walletSnapshot,recordActivity,contextFeed:()=>read(CONTEXT_KEY,[]).slice(),ensureShareCredit,ensureActionCredit,ensureResearchSpinCredit,reconcileCollectedAds,shopCart,importLegacyStarCoinBalance,refreshWallet:refreshWalletUI,refreshCloudWallet:refreshCloudBalances,requestSponsoredCard,renderSponsoredCard};
  // When QuantaPhi rendered buttons before Control Phi finished loading,
  // their reward intents were persisted, not misrepresented as paid locally.
  const QUANTA_DEFERRED_ACTIONS='quantaPhi:pendingStarCoinWalletActions:v1';
  function flushDeferredQuantaActions(){
    const queued=read(QUANTA_DEFERRED_ACTIONS,[]);
    if(!Array.isArray(queued)||!queued.length)return;
    const remaining=[];
    for(const item of queued.slice(0,500)){
      const kind=clean(item?.kind,50),ref=clean(item?.ref,700);
      if(!ref||!['collect','share','star','build_image','fix_image','extract','compare'].includes(kind))continue;
      try{
        if(window.__quantaStarServerSettlement){
          const cloud=window.QuantaStarCoinCloud;
          if(!cloud?.record?.(kind,ref,item?.card||{title:document.title,reference:ref}))remaining.push(item);
        }else if(kind==='share')ensureShareCredit(ref,'web_share_api');
        else ensureActionCredit(ref,kind);
      }catch(error){remaining.push(item)}
    }
    if(remaining.length!==queued.length)write(QUANTA_DEFERRED_ACTIONS,remaining);
    void flushStarReceipts();
  }
  window.addEventListener('load',flushDeferredQuantaActions);
  document.addEventListener('starquest:ledger-connected',flushDeferredQuantaActions);
  window.addEventListener('online',flushDeferredQuantaActions);
  setTimeout(flushDeferredQuantaActions,0);
  installShareBridge();
  installShareLinkBridge();
  installCrossTabBridge();
  installContextBridge();
  const boot=()=>{WALLET_ONLY?injectWallet():injectRemote();reconcileCollectedAds();installSponsoredSlot();void refreshCloudBalances()};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();