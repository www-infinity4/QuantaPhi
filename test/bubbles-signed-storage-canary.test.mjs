import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {selectSignedAssistDb} from '../workers/bubbles-cloud-browser/signed-assist-storage.mjs';
const READ='SELECT status,result,expires_ms FROM bubbles_chatgpt_bridge WHERE id=?';
const INSERT="INSERT OR IGNORE INTO bubbles_chatgpt_bridge(id,action,payload,status,created_ms,updated_ms,expires_ms) VALUES(?,'server_assist',?,'server_pending',?,?,?)";
const CLAIM="UPDATE bubbles_chatgpt_bridge SET status='working' WHERE id=? AND action='server_assist' AND status='server_pending'";
const DONE="UPDATE bubbles_chatgpt_bridge SET status=?,result=?,updated_ms=? WHERE id=? AND action='server_assist' AND status='working'";
const config={SIGNED_ASSIST_CANARY_RUN:'123',SIGNED_ASSIST_CANARY_ACCOUNT:'a'.repeat(32),SIGNED_ASSIST_CANARY_DATABASE:'12345678-1234-1234-1234-123456789abc',SIGNED_ASSIST_CANARY_TOKEN:'fixture-token'};
const id='chatgpt_assist_123_0';
function setup(){
 const sql=new DatabaseSync(':memory:'); sql.exec('CREATE TABLE bubbles_chatgpt_bridge(id TEXT PRIMARY KEY,action TEXT,payload TEXT,status TEXT,created_ms INTEGER,updated_ms INTEGER,expires_ms INTEGER,result TEXT)');
 const calls=[], oldCalls=[];
 const original={prepare(q){return {bind(k){return {async first(){oldCalls.push([q,k]);return k.startsWith('chatgpt_browser_')?{status:'complete',result:'{}',expires_ms:100}:null;},async run(){oldCalls.push([q,k]);return {meta:{changes:1}};}}}}}};
 const assignments=new Map();
 const store={async getSignedAssistStorage(run){return assignments.get(run)??null;},async assignSignedAssistStorage(run,authority){if(assignments.has(run)&&assignments.get(run)!==authority)throw Error('conflict');assignments.set(run,authority);return authority;}};
 const env={...config,BRIDGE_DB:original,CONSENT:{idFromName:()=>0,get:()=>store}};
 const fetcher=async(url,opts)=>{calls.push({url,opts}); const {sql:q,params}=JSON.parse(opts.body); assert.ok(params.every(p=>typeof p==='string')); const stmt=sql.prepare(q);const read=q.startsWith('SELECT');return Response.json({success:true,result:[{success:true,results:read?stmt.all(...params):[],meta:{changes:read?0:Number(stmt.run(...params).changes)}}]});};
 return {sql,calls,oldCalls,original,env,fetcher};
}
test('default and unrelated runs keep original storage without network',async()=>{const f=setup();try{const d=selectSignedAssistDb(f.env,{run_id:'124'},f.fetcher);await d.prepare(READ).bind('chatgpt_assist_124_0').first();assert.equal(f.oldCalls.length,1);assert.equal(f.calls.length,0)}finally{f.sql.close()}});
test('selected run persists and deduplicates actual SQLite rows with original browser receipt read',async()=>{const f=setup();try{const d=selectSignedAssistDb(f.env,{run_id:'123'},f.fetcher);assert.equal((await d.prepare(INSERT).bind(id,'{"text":"fixture"}',1,1,240001).run()).meta.changes,1);assert.equal((await d.prepare(INSERT).bind(id,'{"text":"fixture"}',1,1,240001).run()).meta.changes,0);assert.equal((await d.prepare(CLAIM).bind(id).run()).meta.changes,1);assert.equal((await d.prepare(CLAIM).bind(id).run()).meta.changes,0);assert.equal((await d.prepare(DONE).bind('complete','{"ok":true}',2,id).run()).meta.changes,1);assert.equal((await d.prepare(READ).bind(id).first()).status,'complete');assert.equal((await d.prepare(READ).bind('chatgpt_browser_123').first()).status,'complete');assert.ok(f.calls.every(c=>c.url==='https://api.cloudflare.com/client/v4/accounts/'+config.SIGNED_ASSIST_CANARY_ACCOUNT+'/d1/database/'+config.SIGNED_ASSIST_CANARY_DATABASE+'/query'&&c.opts.redirect==='error'));assert.equal(f.oldCalls.filter(c=>c[1]===id).length,3)}finally{f.sql.close()}});
test('cross-run IDs, arbitrary SQL and wrong method fail before network',async()=>{const f=setup();try{const d=selectSignedAssistDb(f.env,{run_id:'123'},f.fetcher);await assert.rejects(async()=>d.prepare(READ).bind('chatgpt_assist_124_0').first());await assert.rejects(async()=>d.prepare('DELETE FROM bubbles_chatgpt_bridge').bind(id).run());await assert.rejects(async()=>d.prepare(READ).bind(id).run());assert.equal(f.calls.length,0)}finally{f.sql.close()}});
test('original active or expired historical row blocks canary insert, without fallback',async()=>{const f=setup();try{f.env.BRIDGE_DB={prepare(){return {bind(){return {first:async()=>({status:'complete'})}}}}};const d=selectSignedAssistDb(f.env,{run_id:'123'},f.fetcher);await assert.rejects(d.prepare(INSERT).bind(id,'{}',1,1,240001).run(),/signed_storage_unavailable/);assert.equal(f.calls.length,0)}finally{f.sql.close()}});
test('provider failure is sanitized and is never retried or sent to original',async()=>{const f=setup();try{let calls=0;const d=selectSignedAssistDb(f.env,{run_id:'123'},async()=>{calls++;return Response.json({success:false,errors:[{message:'secret fixture'}]},{status:400})});await assert.rejects(d.prepare(READ).bind(id).first(),{message:'signed_storage_unavailable'});assert.equal(calls,1);assert.equal(f.oldCalls.length,10)}finally{f.sql.close()}});
test('misconfigured selected canary fails closed',()=>{const f=setup();try{assert.throws(()=>selectSignedAssistDb({...f.env,SIGNED_ASSIST_CANARY_TOKEN:''},{run_id:'123'},f.fetcher),/signed_storage_configuration_invalid/)}finally{f.sql.close()}});
test('unavailable or unverifiable assignment blocks both authorities',async()=>{const f=setup();try{
 for(const selection of ['123','124'])for(const store of [null,{assignSignedAssistStorage:async()=>null},{assignSignedAssistStorage:async()=>{throw Error('offline')}}]){
  const env={...f.env,SIGNED_ASSIST_CANARY_RUN:selection,CONSENT:store&&{idFromName:()=>0,get:()=>store}};
  await assert.rejects(selectSignedAssistDb(env,{run_id:'123'},f.fetcher).prepare(READ).bind(id).first(),/signed_storage_unavailable/);
 }
 assert.equal(f.calls.length,0);assert.equal(f.oldCalls.length,0);
}finally{f.sql.close()}});
test('any historical original turn blocks selection for the entire run',async()=>{const f=setup();try{
 f.env.BRIDGE_DB={prepare(){return {bind(k){return {first:async()=>k==='chatgpt_assist_123_9'?{status:'complete'}:null}}}}};
 await assert.rejects(selectSignedAssistDb(f.env,{run_id:'123'},f.fetcher).prepare(INSERT).bind(id,'{}',1,1,240001).run(),/signed_storage_unavailable/);
 assert.equal(f.calls.length,0);
}finally{f.sql.close()}});
test('a result read cannot strand an existing original run on the canary',async()=>{const f=setup();try{
 const old={status:'complete',result:'{}',expires_ms:1000};
 f.env.BRIDGE_DB={prepare(){return {bind(k){return {first:async()=>k===id?old:null}}}}};
 await assert.rejects(selectSignedAssistDb(f.env,{run_id:'123'},f.fetcher).prepare(READ).bind(id).first(),/signed_storage_unavailable/);
 const original=selectSignedAssistDb({...f.env,SIGNED_ASSIST_CANARY_RUN:''},{run_id:'123'},f.fetcher);
 assert.equal(await original.prepare(READ).bind(id).first(),old);assert.equal(f.calls.length,0);
}finally{f.sql.close()}});
test('original admission racing the canary history check prevents canary admission',async()=>{const f=setup();try{
 let release,observed;const gate=new Promise(r=>release=r),entered=new Promise(r=>observed=r);
 f.env.BRIDGE_DB={prepare(){return {bind(){return {first:async()=>{observed();await gate;return null;}}}}}};
 const target=selectSignedAssistDb(f.env,{run_id:'123'},f.fetcher).prepare(READ).bind(id).first();
 await entered;
 const original=selectSignedAssistDb({...f.env,SIGNED_ASSIST_CANARY_RUN:''},{run_id:'123'},f.fetcher).prepare(READ).bind(id).first();
 release();await original;
 await assert.rejects(target,/signed_storage_unavailable/);assert.equal(f.calls.length,0);
}finally{f.sql.close()}});
for(const ambiguous of [false,true])test(`${ambiguous?'ambiguous':'accepted'} canary insert stays fenced after selection removal or change`,async()=>{const f=setup();try{
 const target=selectSignedAssistDb(f.env,{run_id:'123'},ambiguous?async(url,opts)=>{await f.fetcher(url,opts);throw Error('response lost')}:f.fetcher);
 const insert=()=>target.prepare(INSERT).bind(id,'{"text":"fixture"}',1,1,240001).run();
 if(ambiguous)await assert.rejects(insert(),/signed_storage_unavailable/);else assert.equal((await insert()).meta.changes,1);
 const before=f.oldCalls.length,network=f.calls.length;
 for(const selection of ['', '124']){
  const original=selectSignedAssistDb({...f.env,SIGNED_ASSIST_CANARY_RUN:selection},{run_id:'123'},f.fetcher);
  await assert.rejects(original.prepare(INSERT).bind(id,'{"text":"fixture"}',1,1,240001).run(),/signed_storage_unavailable/);
  await assert.rejects(original.prepare(READ).bind(id).first(),/signed_storage_unavailable/);
 }
 assert.equal(f.oldCalls.length,before);assert.equal(f.calls.length,network);
 const replay=selectSignedAssistDb(f.env,{run_id:'123'},f.fetcher);
 assert.equal((await replay.prepare(INSERT).bind(id,'{"text":"fixture"}',1,1,240001).run()).meta.changes,0);
 assert.equal(f.sql.prepare('SELECT count(*) AS n FROM bubbles_chatgpt_bridge').get().n,1);
}finally{f.sql.close()}});
test('original assignment cannot be switched to canary',async()=>{const f=setup();try{
 const original=selectSignedAssistDb({...f.env,SIGNED_ASSIST_CANARY_RUN:''},{run_id:'123'},f.fetcher);
 await original.prepare(READ).bind(id).first();
 await assert.rejects(selectSignedAssistDb(f.env,{run_id:'123'},f.fetcher).prepare(READ).bind(id).first(),/signed_storage_unavailable/);
 assert.equal(f.calls.length,0);
}finally{f.sql.close()}});
test('canary destination identity is permanently bound to the run',async()=>{const f=setup();try{
 await selectSignedAssistDb(f.env,{run_id:'123'},f.fetcher).prepare(READ).bind(id).first();
 const before=f.calls.length;
 const changed={...f.env,SIGNED_ASSIST_CANARY_DATABASE:'87654321-1234-1234-1234-123456789abc'};
 await assert.rejects(selectSignedAssistDb(changed,{run_id:'123'},f.fetcher).prepare(READ).bind(id).first(),/signed_storage_unavailable/);
 assert.equal(f.calls.length,before);
}finally{f.sql.close()}});
