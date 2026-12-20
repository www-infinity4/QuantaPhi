import {createCardArtwork,mountCardTools} from './quanta-card-experience.mjs?v=20261102-cardimages1';
import {findDiscovery} from './quanta-feed-catalog.mjs';
import {mountOfficialViewer} from './quanta-official-viewer.mjs';
import {mountAvatarAiCard} from './avatar-ai-card.mjs';
import {MOTORCYCLE_SOURCES} from './motorcycle-quick-cards.mjs';
import {CREATOR_SOURCES} from './creator-post-catalog.mjs';
import {YOUTUBE_CREATOR_SOURCES} from './youtube-creator-catalog.mjs';
import {JULIE_DERU_SOURCES} from './julie-deru-catalog.mjs';
import {CREATOR_MIX_SOURCE,LANDING_AUTISM_SOURCE,AGORA_SOU_MAE_SOURCE,AUTISM_OUT_LOUD_SOURCE} from './youtube-creator-mixed-core.mjs';
import {REVIEWED_OWNER_VIDEO_CARDS} from './youtube-owner-video-links.mjs';
import {FAMILY_TV_SOURCE} from './family-parenting-tv-core.mjs';
import {MILK_MAMAS_SOURCE} from './milk-mamas-catalog.mjs';
import {lookupQuickCard} from './quick-card-search-core.mjs?v=20261028-search1';
import {AI_VENTURES} from './infinity-ai-ventures.mjs';
import {AccountConnections,resolveConnectorWalletToken} from './bubbles-connections.mjs?v=20261106-cloudflare-click-fixed7';
import {mountSourceFeature} from './source-quick-card-features.mjs';
/* Infinity source quick cards — official links and one consented Bubbles specialist.
 * Public preview, not publisher endorsement, trending API, logged-in session,
 * content scraping, or an automated sender. Provider adapters enrich these in
 * a separate review once real licensing and source receipts exist.
 */
const source=(id,name,kind,feature,official,featureUrl,focus,details,extra={})=>Object.freeze({
 id,name,kind,feature,official,featureUrl,focus,details,...extra
});
export const QUICK_CARD_SOURCES=Object.freeze([
 source('google','Google','Search','Search the web','https://www.google.com/','https://www.google.com/search','Search intent, cited original results and comparisons. No invented rankings.','Submit a real Google query with a dedicated search bar.',{searchParameter:'q'}),
 source('youtube','YouTube','Video','Trending and popular videos','https://www.youtube.com/','https://www.youtube.com/feed/trending','Find verified channel uploads, popular videos and authorized YouTube player embeds.','Discover videos on the official YouTube trending destination. An actual in-card reel needs YouTube API video IDs and permitted embeds.'), 
 source('facebook','Facebook','Social','Local groups and events','https://www.facebook.com/','https://www.facebook.com/events/','Help signed-in users navigate groups, events and voluntary local interests without assuming their location.','Facebook local items require Facebook sign-in and explicit location consent. This independent card cannot read private feeds.'), 
 source('instagram','Instagram','Social','Explore photos and reels','https://www.instagram.com/','https://www.instagram.com/explore/','Explain image attribution and discover explicitly authorized media via supported Instagram APIs or embeds.','Explore photos and reels at Instagram. Real images require authorized media/official embeds, not scraped CDN images.'), 
 source('chatgpt','ChatGPT','AI','Open the real ChatGPT website and sign in','https://chatgpt.com/','https://chatgpt.com/','Open the original ChatGPT app and authenticate on chatgpt.com, without copying credentials or impersonating its sessions.','One-tap official sign-in and an optional real website frame. Framing depends on the provider and browser; your private conversation is not synchronized to QuantaPhi.'),
 source('avatar-ai','Avatar AI','AI · Personal context','Carry your Avatar AI prompt into ChatGPT','https://chatgpt.com/','https://chatgpt.com/','Help the visitor copy or drag a reusable starter prompt into their own ChatGPT account, where only authorized memories and connected sources can be used.','Public suggestion, not account sync, automatic chat scanning, an autonomous agent, or a paid subscription. The visitor chooses when to paste and send.'),
 source('gemini','Google Gemini','AI · Planning','Ask Gemini first through Bubbles','https://gemini.google.com/','https://gemini.google.com/','Gemini offers the first research/engineering plan. Independently check model advice before acting.','Use the real Gemini API only with verified Bubbles owner access, or continue in the official Gemini app.'),
 source('claude','Anthropic Claude','AI · Review','Review the Gemini plan with Claude','https://claude.ai/','https://claude.ai/','Claude independently reviews proposed changes, tests and possible hazards; no generated text is execution authorization.','The card can ask Bubbles for an authenticated Anthropic API response, if configured; otherwise use the official Claude interface.'),
 source('copilot','GitHub Copilot','AI · Coding','Review work with GitHub Copilot','https://github.com/copilot','https://github.com/copilot/agents','GitHub Copilot cloud agent can work on appropriately enabled repositories through approved GitHub issues and PRs.','Open the official GitHub Copilot interface. This card does not inherit private repository permissions or claim a direct Copilot chat API.'), 
 source('microsoft-ai-builder','Microsoft AI · Bubbles Builder','AI · Engineering','Build from your Microsoft AI examples','https://github.com/microsoft/AI','https://github.com/www-infinity4/AI3','Use the owner Microsoft AI example fork as read-only reference. Keep the same job in QuantaPhi #1912 and route authorized changes through the existing signed Moltnook runner, persistent checkpoint, exact-head tests and independent review.','This fork contains samples, not an installed Microsoft Agent Framework. No automatic publishing, no paid API, no inherited GitHub login and no independent writer permissions.',{secondUrl:'https://github.com/www-infinity4/AI3',secondLabel:'Your Microsoft AI fork'}),
 source('x','X / Grok','Social','Trends, posts and Grok','https://x.com/','https://x.com/explore','Explore verified public X posts, native embeds and the separate Grok product only when allowed.','Open the X Explore interface. Post streams and Grok need supported provider authorization.',{secondUrl:'https://x.com/i/grok',secondLabel:'Open Grok'}),
 source('reddit','Reddit','Community','Popular communities and discussions','https://www.reddit.com/','https://www.reddit.com/r/popular/','Find relevant communities and explain posts only from explicitly permitted Reddit sources.','Open Reddit popular. Commercial reuse and embedding require provider permission; no unlicensed card feed.',{extraControls:[{label:'Open Reddit',href:'https://www.reddit.com/',icon:'link'}]}), 
 source('tiktok','TikTok','Video','Discover popular short videos','https://www.tiktok.com/','https://www.tiktok.com/explore','Curate original creators with verified post URLs and approved TikTok Embed Player.','Open TikTok Explore. A real player reel needs actual authorized post IDs and player use; no fabricated trends.'), 
 source('whatsapp','WhatsApp','Messaging','Open your WhatsApp conversations','https://www.whatsapp.com/','https://web.whatsapp.com/','Help draft a message for the visitor. Never read contacts, send a message or reveal a conversation without per-action consent and an authorized integration.','Open the official WhatsApp Web client. Private messages cannot be embedded or accessed by QuantaPhi.',{secondUrl:'https://www.whatsapp.com/business/',secondLabel:'Business messaging information'}),
 source('bing','Bing','Search','Search the web','https://www.bing.com/','https://www.bing.com/search','Assist with query formulation, source checking and comparison, not fabricated Bing results.','Submit a real Bing query with a dedicated search bar.',{searchParameter:'q'}),
 source('yahoo-news','Yahoo News','News','Latest Yahoo News','https://news.yahoo.com/','https://news.yahoo.com/','Compare dated, attributed original Yahoo News stories from an authorized feed only.','Visit Yahoo News for current headlines. An in-card list needs an authorized, fresh attributed data source.'), 
 source('cnn','CNN','News','Latest CNN headlines and video','https://www.cnn.com/','https://www.cnn.com/','Summarize verified, dated CNN links neutrally; distinguish reporting from opinion and do not impersonate CNN.','CNN latest articles open at CNN. Legacy CNN RSS is not a dependable live feed; verify fresh sources.'), 
 source('fox-one','FOX One','TV · Streaming','Watch the exact FOX One video advertisement','https://www.fox.com/','https://x.com/foxone/status/2113352129427730641','Help visitors discover FOX One sports, news and entertainment. Cite original content and do not invent X playback rights.','Official embedded FOX One X post plus real search and collection actions. Playback and mute/autoplay are controlled by X and the browser.'),
 source('fox-one-live-news','FOX One · Live News','News · Video','FOX One video spot · Watch FOX News live','https://www.fox.com/stream/fox-news','https://x.com/foxone/status/2070282166190408122','Present the original FOX One video spot and help viewers find FOX News streaming through FOX One. Do not imply affiliation, free live access, video rights, or guaranteed autoplay.','Official FOX One post embed. Full FOX News live viewing requires an eligible FOX One subscription or TV provider sign-in. The video embed depends on X and browser support.',{secondUrl:'https://www.fox.com/',secondLabel:'Explore all FOX One channels'}),
 source('fox-news','Fox News','News','Fox News headlines and viewer submissions','https://www.foxnews.com/','https://www.foxnews.com/','Help users research Fox reports and draft a news tip with source evidence. Submission requires a real Fox-approved destination and the visitor’s explicit approval.','View Fox News. Video submissions are draft-only until an authenticated, publisher-approved handoff is built.',{secondUrl:'https://www.foxnews.com/contact',secondLabel:'Contact Fox News'}),
 source('tv-guide','TV Guide','TV','Find tonight’s shows and TV recommendations','https://www.tvguide.com/','https://www.tvguide.com/','Find programs, schedules and credited trailers using a licensed/verified TV listing source and the user’s choice of region.','Open TV Guide to choose shows. The live local schedule needs a licensed guide feed and explicit region selection.'), 
 source('starmaker','StarMaker','Karaoke','Find a song and sing karaoke','https://www.starmakerstudios.com/en/songs','https://www.starmakerstudios.com/en/songs','Help with song selection, harmonies and vocal practice; recording needs explicit microphone permission and a real licensed backing track.','Open official StarMaker karaoke. QuantaPhi must not copy paid backing tracks, lyrics or recordings without rights.',{secondUrl:'https://play.google.com/store/apps/details?id=com.starmakerinteractive.starmaker',secondLabel:'Open StarMaker on Android'}),
 ...MOTORCYCLE_SOURCES,
 source('google-maps','Google Maps','Navigation','Show my location in a map','https://www.google.com/maps/','https://www.google.com/maps/','Explain places and directions without silently reading or storing location.','Use a consented OpenStreetMap preview and a Google Maps link. No Google Maps API key is configured.'),
 source('spotify','Spotify','Music','Play Spotify or your device music','https://open.spotify.com/','https://open.spotify.com/','Help users find Spotify content and play files they choose locally.','Load an official Spotify embed from a public link or play local audio. No account cloning or synchronized Spotify library.'),
 source('capcut','CapCut / Quick Edit','Video','Turn images and videos into short captioned clips','https://www.capcut.com/','https://www.capcut.com/','Guide a local browser edit and optional CapCut handoff, not an unauthorized CapCut session.','Infinity Quick Edit exports a silent local clip where supported. CapCut opens separately.'),
 source('amazon','Amazon Shopping','Shopping','Search Amazon products','https://www.amazon.com/','https://www.amazon.com/s','Compare provider-listed offers without inventing promotions.','Search Amazon directly. Trending product feeds require approved provider access.',{searchParameter:'k'}),
 source('temu','Temu','Shopping','Explore Temu deals','https://www.temu.com/','https://www.temu.com/','Compare pricing and terms at the official source; never fabricate ads.','Open Temu for its current offers.'),
 source('walmart','Walmart','Shopping','Search Walmart products','https://www.walmart.com/','https://www.walmart.com/search','Compare products without inventing stock or prices.','Search Walmart directly.',{searchParameter:'q'}),
 source('wikipedia','Wikipedia','Reference','Search encyclopedic articles','https://en.wikipedia.org/','https://en.wikipedia.org/w/index.php','Cross-check articles against primary references.','Search real Wikipedia pages at the original source.',{searchParameter:'search'}),
 source('pinterest','Pinterest','Images','Explore ideas and visual inspiration','https://www.pinterest.com/','https://www.pinterest.com/','Brainstorm ideas and credit original artists without scraping images.','Browse Pinterest directly. Signed-in boards require Pinterest authorization.')
]);
// Carry one source-backed technology research card into the ACTIVE Oracle
// source bank; the archived discovery feed is NOT a visible homepage carousel.
// The source adapter reuses the same verified original catalog record and tools.
const PCLA_DISCOVERY=findDiscovery('pcla-picocela');
export const ACTIVE_SOURCE_CARDS=Object.freeze([
 ...QUICK_CARD_SOURCES,
 // Existing first-party product entries. The same Oracle carousel moves their
 // original card nodes; no new Bubbles model/session is instantiated here.
 ...AI_VENTURES.map(v=>source(v.id,v.name,v.kind,v.feature,v.official,v.featureUrl,
   v.focus,v.details,{venture:true,businessModel:v.businessModel,readiness:v.readiness})),
 ...CREATOR_SOURCES,
 ...YOUTUBE_CREATOR_SOURCES,
 ...JULIE_DERU_SOURCES,
 CREATOR_MIX_SOURCE,
 LANDING_AUTISM_SOURCE,
 AGORA_SOU_MAE_SOURCE,
 AUTISM_OUT_LOUD_SOURCE,
 ...REVIEWED_OWNER_VIDEO_CARDS,
 FAMILY_TV_SOURCE,
 MILK_MAMAS_SOURCE,
 ...(PCLA_DISCOVERY?[source(PCLA_DISCOVERY.id,PCLA_DISCOVERY.name,PCLA_DISCOVERY.category,
   PCLA_DISCOVERY.feature,PCLA_DISCOVERY.official,PCLA_DISCOVERY.url,
   PCLA_DISCOVERY.study,PCLA_DISCOVERY.study,PCLA_DISCOVERY)]:[])
]);
// Only expose source cards that contain a usable real action (search, player,
// message draft, model selection, local recording, or approved provider embed). These are
// independent tools, not claims of publisher data access or affiliation.
export const PUBLIC_SOURCE_IDS=Object.freeze([
 'google','bing','youtube','reddit','x','tiktok','starmaker','fox-one','fox-one-live-news',
 'cnn','fox-news','yahoo-news','tv-guide','facebook','instagram','whatsapp',
 'chatgpt','avatar-ai','gemini','claude','copilot','microsoft-ai-builder','harley-davidson','indian-motorcycle','pcla-picocela',
 'google-maps','spotify','capcut','amazon','temu','walmart','wikipedia','pinterest',
 ...CREATOR_SOURCES.map(c=>c.id),
 ...YOUTUBE_CREATOR_SOURCES.map(c=>c.id),
 ...JULIE_DERU_SOURCES.map(c=>c.id),
 CREATOR_MIX_SOURCE.id,
 LANDING_AUTISM_SOURCE.id,
 AGORA_SOU_MAE_SOURCE.id,
 AUTISM_OUT_LOUD_SOURCE.id,
 ...REVIEWED_OWNER_VIDEO_CARDS.map(c=>c.id),
 FAMILY_TV_SOURCE.id,
 MILK_MAMAS_SOURCE.id,
 ...AI_VENTURES.map(v=>v.id)
]);
export const isPublicSourceCard=card=>Boolean(card&&PUBLIC_SOURCE_IDS.includes(card.id));
export const findSourceCard=id=>{
 const original=ACTIVE_SOURCE_CARDS.find(p=>p.id===id);if(original)return original;
 const card=lookupQuickCard(id);if(!card)return null;
 return {...card,featureUrl:card.official,focus:'Help visitors use the original '+card.name+' website. Do not invent account access, offers or provider actions.',details:card.description};
};
export const validSourceCard=card=>{
 if(!card||!/^[a-z0-9-]+$/.test(card.id||''))return false;
 for(const href of [card.official,card.featureUrl,...(card.secondUrl?[card.secondUrl]:[])]){let url;try{url=new URL(href)}catch{return false}if(url.protocol!=='https:'||url.username||url.password)return false;}
 return true;
};
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
function link(text,href,klass=''){const a=el('a',klass,text);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
export const aiCardMode=id=>id==='gemini'?'gemini_first':id==='claude'?'gemini_claude_review':null;

const GEMINI_CARD_API='https://infinity-rogers.marvaseater.workers.dev/v1/ai/card/gemini';
function mountGeminiTools(root){
 root.classList.add('iqc-gemini');
 // The existing Quick Card article owns every control. No new viewer, feed
 // ordering, modal, or Bubbles chat impersonation is introduced.
 const status=el('p','iqc-ai-receipt','Checking Google account connection…');
 status.setAttribute('role','status');
 const oauth=el('button','iqc-gemini-connect','Sign in with Google');
 oauth.type='button';oauth.disabled=true;
 const select=el('select','iqc-gemini-account');
 select.setAttribute('aria-label','Google account for Gemini');
 select.hidden=true;
 const transcript=el('div','iqc-gemini-transcript');
 transcript.setAttribute('role','log');transcript.setAttribute('aria-label','Gemini responses in this quick card');
 const form=el('form','iqc-ai-form'),input=el('textarea','iqc-ai-input');
 input.rows=3;input.maxLength=1800;
 input.placeholder='Message Gemini here…';
 input.setAttribute('aria-label','Message Gemini');
 const send=el('button','iqc-ai-send','Send to Gemini');send.type='submit';send.disabled=true;
 form.append(input,send);root.append(oauth,select,form,status,transcript);
 let module=null,client=null,history=[],inFlight=false;
 function showLine(sender,value){
  const line=el('p','iqc-gemini-line');
  const who=el('strong','',sender+': ');
  const message=el('span','',String(value).slice(0,6000));
  line.append(who,message);transcript.append(line);
  // Keep an accessible bounded conversation in this one card.
  while(transcript.childNodes.length>16)transcript.firstChild.remove();
 }
 async function loadGoogleAccounts(){
  try{
   module=await import('/bubbles-connections.mjs?v=20261106-google-multi-cloudflare-full8');
   client=new module.AccountConnections({token:()=>module.resolveConnectorWalletToken(window)});
   const result=await client.call('/accounts');
   const connected=(result.accounts||[]).filter(a=>a.provider==='google'&&a.status==='connected'&&
     Number.isFinite(a.expiresAt)&&a.expiresAt>Date.now()+30000);
   select.replaceChildren();
   for(const account of connected){
    const option=el('option','',account.label||'Google account');
    option.value=account.id;select.append(option);
   }
   select.hidden=connected.length===0;
   oauth.textContent=connected.length?'Connect another Google account':'Sign in with Google';
   oauth.disabled=false;send.disabled=connected.length===0;
   status.textContent=connected.length
     ?'Google verified for '+connected.length+' account(s). Messages go to the Gemini API only when you tap Send.'
     :'No Google account connected to this Bubbles wallet. Sign in here to use the Gemini card.';
  }catch(error){
   oauth.disabled=false;send.disabled=true;
   status.textContent=error?.message==='verified_wallet_required'
     ?'A verified Bubbles wallet session is required. Sign in to Bubbles first, then connect Google.'
     :'Google connection could not be verified. No Gemini request was sent.';
  }
 }
 oauth.addEventListener('click',async()=>{
  if(inFlight)return;
  oauth.disabled=true;status.textContent='Opening Google’s official authorization page…';
  try{
   if(!module||!client)await loadGoogleAccounts();
   // Only a navigation target is saved, never account tokens or OAuth codes.
   sessionStorage.setItem('bubbles:gemini-card-return:v1','1');
   await client.connect('google',['identity.read'],async(error)=>{
    if(error){sessionStorage.removeItem('bubbles:gemini-card-return:v1');status.textContent=error.message;await loadGoogleAccounts();}
    else await loadGoogleAccounts();
   });
  }catch(error){
   try{sessionStorage.removeItem('bubbles:gemini-card-return:v1')}catch{}
   status.textContent='Google sign-in could not start: '+String(error.message||'connection unavailable').slice(0,140);
  }finally{oauth.disabled=false;}
 });
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(inFlight||!client||!select.value)return;
  const question=input.value.trim();
  if(question.length<3)return;
  inFlight=true;send.disabled=true;status.textContent='Contacting the real Gemini model…';
  const chosen=select.value;
  const oldHistory=history.slice(-8);
  try{
   const token=await module.resolveConnectorWalletToken(window);
   const res=await fetch(GEMINI_CARD_API,{
    method:'POST',cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify({accountId:chosen,question,history:oldHistory})
   });
   const data=await res.json().catch(()=>({ok:false,error:'invalid_gemini_response'}));
   if(!res.ok||data.ok!==true||data.provider!=='Gemini'||typeof data.answer!=='string')
    throw Error(String(data.error||'Gemini did not return a verified response.'));
   showLine('You',question);showLine('Gemini',data.answer);
   history=[...oldHistory,{role:'user',text:question},{role:'model',text:data.answer.slice(0,1800)}].slice(-8);
   input.value='';
   status.textContent='Gemini response received · '+String(data.model||'model')+
     (Number.isFinite(data.remaining)?' · '+data.remaining+' messages left today':'');
  }catch(error){
   const code=String(error.message||'').slice(0,100);
   status.textContent=code==='gemini_not_configured'
     ?'Gemini API key is not configured on the model Worker. No response was generated.'
     :code==='google_connection_required'?'Google authorization expired. Reconnect this account.'
     :code==='gemini_daily_limit'?'This Google account reached today’s Gemini card limit.'
     :'Gemini request failed: '+code+'. No model success is claimed.';
  }finally{inFlight=false;send.disabled=!select.value;}
 });
 select.addEventListener('change',()=>{history=[];transcript.replaceChildren();status.textContent='Google account selected. Your previous card conversation was cleared from this view.'});
 void loadGoogleAccounts();
}
function askAiTools(root,card){
 if(!['gemini','claude','copilot'].includes(card.id))return;
 const area=el('div','iqc-ask-ai');
 if(card.id==='gemini'){mountGeminiTools(area);root.append(area);return;}
 if(card.id==='copilot'){
  area.append(el('p','iqc-muted','Copilot runs through GitHub’s own agent interface, with repository permission and a reviewable PR. No silent issue assignment.'));
  root.append(area);return;
 }
 if(card.id==='gemini'){
  // Sign into QuantaPhi with Google using the same wallet-bound connector as Bubbles.
  // Never present this as a Gemini website session or an API quota grant.
  const client=new AccountConnections({token:()=>resolveConnectorWalletToken(window),root:window});
  const googleButton=el('button','iqc-google-connect','Sign in with Google');
  googleButton.type='button';
  googleButton.setAttribute('aria-label','Connect Google to QuantaPhi');
  const googleStatus=el('p','iqc-ai-receipt','Google sign-in connects your QuantaPhi account. Gemini API access is separate.');
  googleStatus.setAttribute('role','status');
  const markConnected=account=>{
   if(account?.provider!=='google'||account.status!=='connected'||!(Number(account.expiresAt)>Date.now()+30000))return false;
   googleButton.hidden=true;
   googleStatus.textContent='Google connected to QuantaPhi. This does not sign you into gemini.google.com.';
   return true;
  };
  googleButton.addEventListener('click',()=>{
   googleButton.disabled=true;
   googleStatus.textContent='Starting secure Google authorization…';
   void client.connect('google',[],(error,account)=>{
    googleButton.disabled=false;
    if(!error&&markConnected(account))return;
    googleStatus.textContent=error
     ?'Google sign-in was not verified: '+String(error.message||'authorization failed').slice(0,160)
     :'Google returned, but the connected account could not be verified.';
   }).catch(error=>{
    googleButton.disabled=false;
    googleStatus.textContent=error?.message==='verified_wallet_required'
     ?'Connect your QuantaPhi wallet in Bubbles before linking Google.'
     :'Google authorization could not start. Open Bubbles Account Connections to check setup.';
   });
  });
  // Live status, never a browser-only success flag.
  void client.call('/accounts').then(data=>{
   const account=Array.isArray(data.accounts)?data.accounts.find(markConnected):null;
   if(!account)googleButton.hidden=false;
  }).catch(()=>{});
  area.append(googleButton,googleStatus);
 }
 const form=el('form','iqc-ai-form');
 const input=el('textarea','iqc-ai-input');
 input.maxLength=1800;input.rows=2;
 input.placeholder=card.id==='gemini'?'Ask Gemini to plan a fix…':'Ask Gemini first, then Claude to review…';
 input.setAttribute('aria-label','Question for '+card.name);
 const button=el('button','iqc-ai-send',card.id==='gemini'?'Ask Gemini via Bubbles':'Gemini → Claude review');
 button.type='submit';
 const result=el('p','iqc-ai-receipt','');
 result.setAttribute('role','status');
 form.append(input,button);area.append(form,result);
 form.addEventListener('submit',event=>{
  event.preventDefault();
  const question=input.value.trim().slice(0,1800);if(question.length<3)return;
  button.disabled=true;result.textContent='Asking Bubbles through your verified session…';
  // This is a local, explicit user gesture. No password/session is copied.
  const detail={question,mode:aiCardMode(card.id),respond:value=>{
   button.disabled=false;result.textContent=String(value||'No verified provider response.').slice(0,3000);
  }};
  const handled=window.dispatchEvent(new CustomEvent('bubbles:ai-consult',{detail,cancelable:true}));
  if(handled){
   button.disabled=false;
   result.textContent='Open your Bubbles chat to use the verified AI connection, or continue in the official '+card.name+' site.';
  }
 });
 root.append(area);
}
function starterCard(card){
 // The homepage article IS the interactive card. Do not redirect it to an
 // internal viewer; Android WebView's pop-up handling must not be required.
 const item=el('article','iqc-card');item.dataset.sourceId=card.id;item.dataset.sourceName=card.name;item.dataset.sourceReady='true';item.dataset.official=card.official;item.dataset.sourceCategory=card.kind;item.dataset.sourceQuery=card.feature;
 item.append(createCardArtwork(card,true));
 if(card.id!=='google'&&card.id!=='bing')item.append(el('p','iqc-kind',card.kind));
 const tools=el('div','iqc-inline-tools');mountCardTools(tools,card);item.append(tools);
 if(card.venture)item.append(el('p','iqc-muted',card.businessModel+' · '+card.readiness));
 mountSourceFeature(item,card);
 if(card.id==='chatgpt')mountOfficialViewer(item,card.id);
 if(card.id==='avatar-ai')mountAvatarAiCard(item);
 askAiTools(item,card);
 // Search cards are already complete with their own actual search fields.
 if(!['google','bing'].includes(card.id)){
  const actions=el('div','iqc-actions');
  actions.append(link(card.id==='avatar-ai'?'Open ChatGPT · prompt destination':card.venture?'Explore '+card.name:'Official '+card.name+' website',card.official));
  if(card.id==='microsoft-ai-builder'){
   const open=link('Build with Bubbles','/source-quick-card.html?card=microsoft-ai-builder','iqc-primary');open.target='_self';
   actions.append(open,link('Your Microsoft AI fork',card.secondUrl));
  }if(card.id==='starmaker'){const demo=link('Try & embed the mini card','/starmaker-embed.html','iqc-primary');demo.target='_self';actions.append(demo)}item.append(actions);
 }
 return item;
}
function mountShelf(){
 const host=document.getElementById('siteQuickCards');if(!host)return;
 host.replaceChildren();
 host.append(el('p','iqc-kind','INFINITY 2026® · INTERACTIVE SOURCE TOOLS'),el('h2','','Discover, watch, search, research and create'),el('p','iqc-muted','Use the feature on each card. Provider-owned accounts and copyrighted catalogs remain with their original services.'));
 const cards=el('div','iqc-grid');for(const p of ACTIVE_SOURCE_CARDS.filter(isPublicSourceCard))cards.append(starterCard(p));host.append(cards);
 // The Oracle viewer discovers each original source article as an individual
 // swipeable card, never a single 15-item link shelf.
 window.dispatchEvent(new Event('quantaphi:source-cards-ready'));
}
function installBubble(card){
 // Same existing Bubbles launcher as Cardone, not a second chatbot.
 // The embed reads these source-specific instructions at construction.
 const script=document.createElement('script');
 script.src='/bubbles-embed.js';
 script.dataset.bubbleId='source-'+card.id;
 script.dataset.bubbleRole='specialist';
 script.dataset.bubbleName=card.name+' Bubbles';
 script.dataset.bubbleInstructions=('Act as an independent '+card.name+' quick-card specialist. '+card.focus+
 ' Link back to '+card.official+'. Keep sources and user approvals explicit. Never claim '+card.name+
 ' employment, official endorsement, personal login access, or sending media/messages.').slice(0,800);
 document.body.append(script);
}
function mountDetail(){
 const host=document.getElementById('sourceQuickCardDetail');if(!host)return;
 const card=findSourceCard(new URLSearchParams(location.search).get('card'));if(!card){host.append(el('p','','Unknown quick card. Return to the QuantaPhi source card shelf.'));return}
 document.title=card.name+' · Infinity Quick Card';
 host.append(el('p','iqc-kind','INFINITY 2026® · SOURCE EXPERIENCE'),createCardArtwork(card),el('h1','',card.name),el('h2','',card.feature));
 const tools=el('div','iqc-tools');mountCardTools(tools,card);host.append(tools);
 mountSourceFeature(host,card);
 if(card.id==='chatgpt')mountOfficialViewer(host,card.id);
 if(card.id==='avatar-ai')mountAvatarAiCard(host);
 if(card.venture)host.append(el('p','iqc-muted',card.businessModel+' · '+card.readiness));
 askAiTools(host,card);
 const actions=el('div','iqc-actions');if(card.id==='starmaker'){const studio=link('Search songs + record your voice in QuantaPhi ↗','/studio/','iqc-primary');studio.target='_self';actions.append(studio);const mini=link('Try portable interactive card ↗','/starmaker-embed.html','iqc-primary');mini.target='_self';actions.append(mini)}actions.append(link(card.id==='avatar-ai'?'Open ChatGPT · prompt destination':'Visit original '+card.name+' ↗',card.official));if(card.secondUrl)actions.append(link(card.secondLabel||'Another official service ↗',card.secondUrl));host.append(actions);
 const about=el('section','iqc-feature');
 if(card.id==='avatar-ai'){
  about.append(el('h3','','Start your partial Avatar AI in ChatGPT'),
   el('p','','This QuantaPhi card supplies a reusable prompt, not an AI login or automatic conversation reader. ChatGPT works with whatever personal context, files and connected sources your own ChatGPT account can actually access.'),
   el('p','iqc-muted','Copy the prompt, open ChatGPT, paste and send. Review any proposed changes there. Ongoing scans and agent-to-agent background updates are future integrations, not enabled by this card.'));
 }else if(card.venture){
  about.append(el('h3','','Use the existing Bubbles brain'),
   el('p','','This Infinity AI product uses the shared Bubbles context and existing authenticated tools. It does not start another assistant or borrow your owner permissions.'),
   el('p','iqc-muted','On the homepage, choose this card and tap Ask Bubbles about this card. Review the prepared question before sending.'));
  about.append(link('Open shared Bubbles', 'https://quantaphi.org/bubbles.html', 'iqc-primary'));
 }else{
  about.append(el('h3','','Ask '+card.name+' Bubbles'),el('p','','An independent Bubbles specialist opens at the bottom right. Your existing account connection remains subject to its normal sign-in and consent checks.'),el('p','iqc-muted','No private messages, social feeds, recordings or contacts are read by this card. An approved map preview sends coordinates to OpenStreetMap; a loaded Spotify player connects to Spotify; searches go to the selected provider. Any future submission must show its destination, file and consent before sending.'));
  installBubble(card);
 }
 host.append(about);
}
if(typeof document!=='undefined'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{mountShelf();mountDetail()},{once:true});
 else {mountShelf();mountDetail();}
}
