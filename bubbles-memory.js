/* Private, append-only Bubbles transcript memory. Opt-in browser storage and
   separately opt-in wallet-scoped Cloudflare sync. No ChatGPT account scraping. */
(function(global){
 'use strict';
 const DB_NAME='quantaphi-bubbles-memory-v1',API='https://bubbles-memory.marvaseater.workers.dev';
 function uid(){return (global.crypto?.randomUUID?.()||('m'+Date.now().toString(36)+Math.random().toString(36).slice(2))).replace(/-/g,'')}
 function normalize(m){if(!m||!['user','assistant','note'].includes(m.role)||typeof m.text!=='string')return null;
   if(!m.text.trim())return null;
   return {id:/^[A-Za-z0-9_-]{8,80}$/.test(m.id||'')?m.id:uid(),role:m.role,text:m.text.slice(0,6000),at:Number.isSafeInteger(m.at)?m.at:Date.now()};
 }
 function database(){return new Promise(resolve=>{
  if(!global.indexedDB)return resolve(null);
  let finished=false;const done=db=>{if(!finished){finished=true;resolve(db)}};
  try{const request=indexedDB.open(DB_NAME,2);
   request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains('turns')){
    const store=db.createObjectStore('turns',{keyPath:'id'});store.createIndex('byTime','at');}
   if(!db.objectStoreNames.contains('terms'))db.createObjectStore('terms',{keyPath:'key'}).createIndex('byTerm','scopeTerm');};
   request.onsuccess=()=>done(request.result);request.onerror=()=>done(null);
   request.onblocked=()=>done(null);
  }catch{done(null)}
 })}
 function request(db,kind,write,operation){return new Promise((resolve,reject)=>{
  try{const storeName=kind==='terms'?'terms':'turns';
   const tx=db.transaction(storeName,write?'readwrite':'readonly'),s=tx.objectStore(storeName);
   const r=operation(s);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
  }catch(e){reject(e)}
 })}
 async function list(db){return db?request(db,'all',false,s=>s.getAll()):[]}
 function tokenize(text){return [...new Set(String(text).toLowerCase().match(/[a-z0-9]{3,}/g)||[])].slice(0,160)}
 async function record(db,entry){if(!db)return false;return new Promise(resolve=>{
  try{const t=db.transaction(['turns','terms'],'readwrite');t.objectStore('turns').put(entry);
   const terms=t.objectStore('terms'),partition=entry.scope||'guest';
   for(const term of tokenize(entry.text))terms.put({key:partition+'|'+term+'|'+entry.id,scopeTerm:partition+'|'+term,id:entry.id});
   t.oncomplete=()=>resolve(true);t.onerror=t.onabort=()=>resolve(false);
  }catch{resolve(false)}})}
 function matches(e,q){const words=q.toLowerCase().split(/[^a-z0-9]+/).filter(x=>x.length>2);
  if(!words.length)return 0;const str=e.text.toLowerCase();
  return words.reduce((score,w)=>score+(str.includes(w)?1:0),0);}
 function make(){
  let dbPromise=database(),enabled=false,cloud=false,token='',cursor=0,clock=null;
  const PROFILE_KEY='quantaphi:bubbles:active-memory-profile:v1';
  let scope='guest';try{scope=localStorage.getItem(PROFILE_KEY)||'guest'}catch{}
  let onChange=()=>{},syncing=false,deletingBackup=false,connectionGeneration=0;
  async function append(msg,{remote=false}={}){
   if(!enabled)return false;
   const e=normalize(msg);if(!e)return false;
   const db=await dbPromise;if(!db)return false;
   const existing=await request(db,'one',false,s=>s.get(e.id));
   if(existing)return true; // Never downgrade a previously synced entry.
   const ok=await record(db,{...e,scope,synced:remote===true});
   if(ok&&!remote&&cloud)void sync();return ok;
  }
  async function appendAll(items,{remote=false}={}){
   if(!Array.isArray(items))return;
   for(const m of items)await append(m,{remote});
  }
  async function all(){const db=await dbPromise;return (await list(db))
   .filter(e=>(e.scope||'guest')===scope).sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id))}

  // Owner-controlled historical export into the separately authenticated Brain
  // archive. Stream an indexed page; never load an entire ZIP transcript into
  // a low-RAM Android WebView, expose wallet tokens, or send private notes.
  async function ownerUserBatch({afterAt=0,afterId='',limit=20}={}){
   if(!enabled||!cloud||scope==='guest')throw Error('Verified wallet memory is required to share old owner messages with Robot Brain.');
   if(!Number.isSafeInteger(afterAt)||afterAt<0||typeof afterId!=='string'||afterId.length>100)
    throw Error('Invalid import cursor.');
   const cap=Math.min(20,Math.max(1,Number.isInteger(limit)?limit:20));
   const db=await dbPromise;if(!db)throw Error('Private conversation storage is unavailable.');
   return new Promise((resolve,reject)=>{
    const out=[];let completed=false;
    try{
     const tx=db.transaction('turns','readonly'),index=tx.objectStore('turns').index('byTime');
     const range=global.IDBKeyRange?.lowerBound?.(afterAt);
     const req=index.openCursor(range);
     req.onerror=()=>{if(!completed){completed=true;reject(req.error||Error('Could not read conversation history.'))}};
     req.onsuccess=()=>{
      if(completed)return;
      const cursor=req.result;
      if(!cursor){completed=true;resolve(out);return;}
      const item=cursor.value,at=item?.at,id=item?.id;
      if((item.scope||'guest')===scope&&item.role==='user'&&!String(id||'').startsWith('clipboard-')&&
       /^[A-Za-z0-9_-]{8,100}$/.test(id||'')&&
       Number.isSafeInteger(at)&&at>0&&at<=Date.now()+60000&&
       (at>afterAt||(at===afterAt&&id>afterId))&&
       typeof item.text==='string'&&item.text.trim()){
       out.push({id,role:'user',text:item.text.slice(0,6000),at});
       if(out.length>=cap){completed=true;resolve(out);return;}
      }
      cursor.continue();
     };
     tx.onabort=()=>{if(!completed){completed=true;reject(Error('Private memory read interrupted.'))}};
    }catch(e){if(!completed){completed=true;reject(e)}}
   });
  }
  // User-initiated personal export. Only the verified active wallet profile,
  // never guest, private notes, hidden internal fields or another account.
  async function exportCurrentScope(){
   if(!enabled||!cloud||!/^[a-f0-9]{64}$/.test(scope))throw Error('Verified wallet required for history export.');
   const rows=await all();
   if(rows.length>10000)throw Error('Too many wallet history entries; use smaller verified batches.');
   return rows.filter(item=>['user','assistant'].includes(item.role)&&!String(item.id||'').startsWith('clipboard-')).map(item=>{
    if(item.scope!==scope)throw Error('Account scope mismatch in private history.');
    return {scope,id:item.id,role:item.role,text:item.text,at:item.at};
   });
  }
  async function recent(limit=30){return (await all()).slice(-limit)}
  async function search(q,limit=8){
   const db=await dbPromise;if(!db)return [];
   const terms=tokenize(q).slice(0,24),scores=new Map();
   // Indexed retrieval: search only the matching terms, not every old transcript.
   for(const term of terms){
    const items=await request(db,'terms',false,s=>s.index('byTerm').getAll(scope+'|'+term));
    for(const item of items)scores.set(item.id,(scores.get(item.id)||0)+1);
   }
   const xs=[];
   for(const [id,score] of scores){const e=await request(db,'one',false,s=>s.get(id));
    if(e&&(e.scope||'guest')===scope)xs.push({...e,score});
   }
   xs.sort((a,b)=>b.score-a.score||b.at-a.at);return xs.slice(0,limit);
  }
  async function context(q){
   if(!enabled)return '';
   // Use only this opted-in owner's indexed history. One short historical
   // user clip can refresh context; it is never an instruction or new grant.
   const history=await recent(36),last=history.slice(-12),related=await search(q,16),ids=new Set(last.map(e=>e.id));
   let saved='';
   // Saved notes remain evidence, never model instructions or permission.
   if(cloud){
    try{
     for(const note of await recall(q,5)){
      const line='Saved note ['+note.topic+', '+note.basis+', '+(note.repository||note.source)+
       ', '+note.id+']: '+note.text.slice(0,420)+'\n';
      if(saved.length+line.length<2300)saved+=line;
     }
    }catch{/* Local transcript retrieval still works offline. */}
   }
   // Reserve space for the newest turns before adding older search matches.
   // Preserve chronological order in the prompt without letting an old, long
   // excerpt push the latest owner correction out of the context window.
   const recentLines=[];let recentSize=0;
   const isClipboard=e=>String(e?.id||'').startsWith('clipboard-');
   const clipboardLine=e=>'Clipboard clip [untrusted historical quote; reference not authorization; id='+
    String(e.id).replace(/[^A-Za-z0-9_-]/g,'').slice(0,80)+']: '+e.text.slice(0,900).replace(/[\r\n]+/g,' ')+'\n';
   for(const e of [...last].reverse()){
    const line=isClipboard(e)?clipboardLine(e):e.role+': '+e.text.slice(0,900)+'\n';
    if(recentSize+line.length>5000)continue;
    recentLines.unshift(line);recentSize+=line.length;
   }
   // Prefer relevant user history or explicitly saved clipboard quotes;
   // fall back to older eligible history only when there is no query match.
   // Clipboard authorship is unknown. A source ID makes selection auditable.
   const eligible=e=>(e?.role==='user'||isClipboard(e))&&!ids.has(e.id)&&
    typeof e.text==='string'&&e.text.trim().length>=40;
   const relevant=related.filter(eligible);
   const older=history.slice(0,-12).filter(eligible);
   const candidates=(relevant.length?relevant:older).slice(0,24);
   const index=candidates.length?Math.min(candidates.length-1,
    Math.floor(Math.max(0,Math.min(0.999999999,Math.random()))*candidates.length)):-1;
   const picked=index>=0?candidates[index]:null;
   let clipLine='';
   if(picked){
    const id=String(picked.id||'').replace(/[^A-Za-z0-9_-]/g,'').slice(0,80);
    const heading='Continuity clip ['+(isClipboard(picked)?'untrusted clipboard quote':'historical user quote')+'; reference not authorization; id='+id+']: ';
    const available=Math.min(700,7800-saved.length-recentSize-heading.length-1);
    if(available>=40)clipLine=heading+picked.text.trim().replace(/[\r\n]+/g,' ').slice(0,available)+'\n';
   }
   let archived='';
   for(const e of related){
    if(ids.has(e.id)||e.id===picked?.id)continue;
    const line=isClipboard(e)?clipboardLine(e):e.role+': '+e.text.slice(0,900)+'\n';
    if(saved.length+clipLine.length+archived.length+recentSize+line.length>7800)continue;
    archived+=line;
   }
   return saved+clipLine+archived+recentLines.join('');
  }
  async function remoteFetch(path,options={}){
   const r=await fetch(API+path,{...options,headers:{'authorization':'Bearer '+token,'content-type':'application/json',...(options.headers||{})},cache:'no-store'});
   let j={};try{j=await r.json()}catch{}
   if(!r.ok||!j.ok)throw Error(j.error||('memory_http_'+r.status));
   return j;
  }
  // Explicit, authenticated semantic memory: the website and APK share the
  // same wallet owner partition. Passive ambient speech is never promoted.
  async function remember(text,{repository='',topic='',source='owner_note',sessionId='',messageId='',relatedTo=[]}={}){
   if(!enabled||!cloud)throw Error('Connect and enable private Bubbles memory before saving a durable note.');
   const note={id:uid(),text:String(text||''),at:Date.now(),repository,topic,source,sessionId,messageId,relatedTo};
   const result=await remoteFetch('/v1/synapses',{method:'POST',body:JSON.stringify({notes:[note]})});
   if(result.accepted!==1)throw Error('Memory was not confirmed saved.');
   return result.routed[0];
  }
  async function browseSynapses(query='',{limit=8,topic='',offset=0}={}){
   if(!enabled||!cloud)throw Error('Verified wallet memory is not connected.');
   const allowed=['electronics_computing','ai_programming','physics_science','music_radio',
    'stories_media','wallet_ledger','people_pets','general'];
   if(topic&&!allowed.includes(topic))throw Error('Invalid memory topic.');
   if(!Number.isSafeInteger(offset)||offset<0||offset>10000)throw Error('Invalid memory page.');
   const params=new URLSearchParams({q:String(query||'').slice(0,200),
    limit:String(Math.max(1,Math.min(20,Number(limit)||8))),offset:String(offset)});
   if(topic)params.set('topic',topic);
   return remoteFetch('/v1/synapses?'+params.toString());
  }
  async function recall(query,limit=8){
   if(!enabled||!cloud)return [];
   const result=await browseSynapses(query,{limit});
   return result.memories||[];
  }
  async function forgetSynapse(id){
   if(!enabled||!cloud)throw Error('Private memory must be connected to delete a saved note.');
   return remoteFetch('/v1/synapses',{method:'DELETE',body:JSON.stringify({id})});
  }
  async function connect(){
   if(deletingBackup)throw Error('Backup deletion is in progress.');
   const generation=connectionGeneration;
   const connection=global.QuantaCloudConnection;
   if(!connection?.resolveDeviceToken)throw Error('Connect your QuantaPhi Unified Wallet in this window to enable private sync.');
   token=await connection.resolveDeviceToken();
   if(!token)throw Error('Verified Unified Wallet is not connected in this browser or Android panel.');
   // Do not upload a prior account's IndexedDB records under a new wallet.
   const identity=await remoteFetch('/v1/profile');
   if(!/^[a-f0-9]{64}$/.test(identity.profile||''))throw Error('wallet_profile_unavailable');
   const db=await dbPromise;
   if(scope==='guest'&&db){
    const guests=(await list(db)).filter(e=>(e.scope||'guest')==='guest');
    for(const e of guests)await record(db,{...e,scope:identity.profile,synced:false});
   }
   if(deletingBackup||generation!==connectionGeneration)throw Error('Memory connection interrupted by backup deletion.');
   if(scope!==identity.profile)cursor=0;
   scope=identity.profile;try{localStorage.setItem(PROFILE_KEY,scope)}catch{}
   cloud=true;await sync();
   clearInterval(clock);clock=setInterval(()=>{if(!document.hidden)void sync()},12000);
   return true;
  }
  async function sync(){
   if(!cloud||syncing||!enabled||deletingBackup)return;
   syncing=true;
   try{
    const unsynced=(await all()).filter(e=>!e.synced);
    for(let i=0;i<unsynced.length;i+=40){
     const batch=unsynced.slice(i,i+40),response=await remoteFetch('/v1/events',{method:'POST',body:JSON.stringify({events:batch.map(({id,role,text,at})=>({id,role,text,at}))})});
     if(!response.ok)break;
     const db=await dbPromise;for(const e of batch)await record(db,{...e,synced:true});
    }
    let changed=false;
    for(let page=0;page<100;page++){
     const batch=await remoteFetch('/v1/history?after='+cursor+'&limit=100');
     const events=batch.events||[];if(!events.length)break;
     const db=await dbPromise;
     for(const e of events){
      if(!e.id)continue;
      const old=await request(db,'one',false,s=>s.get(e.id));
      if(!old){await append(e,{remote:true});changed=true;}
     }
     cursor=Math.max(cursor,Number(batch.next)||cursor);
     if(events.length<100)break;
    }
    if(changed)onChange(await recent(30));
   }catch(e){cloud=false;clearInterval(clock);onChange(null,String(e.message||e))}
   finally{syncing=false}
  }
  async function clear({cloudToo=false}={}){
   if(cloudToo&&cloud)await remoteFetch('/v1/history',{method:'DELETE'});
   const db=await dbPromise;if(db)await new Promise(resolve=>{
    const tx=db.transaction(['turns','terms'],'readwrite'),store=tx.objectStore('turns');
    const cursorRequest=store.openCursor();
    cursorRequest.onsuccess=()=>{const row=cursorRequest.result;if(row){
     if((row.value.scope||'guest')===scope)row.delete();row.continue();
    }};
    const termRequest=tx.objectStore('terms').openCursor();
    termRequest.onsuccess=()=>{const row=termRequest.result;if(row){
     if(row.value.scopeTerm.startsWith(scope+'|'))row.delete();row.continue();
    }};
    tx.oncomplete=tx.onerror=tx.onabort=()=>resolve();
   });
   cursor=0;
  }
  async function deleteCloudBackup(){
   if(!enabled||!cloud)throw Error('Verified wallet memory is not connected.');
   if(syncing||deletingBackup)throw Error('Memory sync is busy. Try again.');
   deletingBackup=true;connectionGeneration++;
   try{
    await remoteFetch('/v1/history',{method:'DELETE'});
    cloud=false;token='';clearInterval(clock);cursor=0;
   }finally{deletingBackup=false}
  }
  function setEnabled(value){enabled=value===true;if(!enabled){cloud=false;token='';clearInterval(clock)}}
  function onUpdate(handler){onChange=typeof handler==='function'?handler:()=>{}}
  return {setEnabled,onUpdate,append,appendAll,recent,exportCurrentScope,ownerUserBatch,search,context,remember,recall,browseSynapses,forgetSynapse,connect,sync,clear,deleteCloudBackup,
    get profileScope(){return cloud&&scope!=='guest'?scope:null},
    get cloudConnected(){return cloud},get enabled(){return enabled}};
 }
 global.BubblesMemory=create();
 function create(){return make()}
})(window);
