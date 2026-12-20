import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {serverAssist} from '../workers/bubbles-cloud-browser/server-assist.mjs';
import {selectSignedAssistDb} from '../workers/bubbles-cloud-browser/signed-assist-storage.mjs';
test('actual signed assist persists two same-run turns, replay and consent denial on selected storage',async()=>{
 const sql=new DatabaseSync(':memory:');
 try{
  sql.exec('CREATE TABLE bubbles_chatgpt_bridge(id TEXT PRIMARY KEY,action TEXT,payload TEXT,status TEXT,created_ms INTEGER,updated_ms INTEGER,expires_ms INTEGER,result TEXT)');
  const old={prepare(){return {bind(){return {first:async()=>null}}}}};
  const assignments=new Map(),assignmentStore={async getSignedAssistStorage(run){return assignments.get(run)??null;},async assignSignedAssistStorage(run,authority){if(assignments.has(run)&&assignments.get(run)!==authority)throw Error('conflict');assignments.set(run,authority);return authority;}};
  const env={BRIDGE_DB:old,CONSENT:{idFromName:()=>0,get:()=>assignmentStore},SIGNED_ASSIST_CANARY_RUN:'123',SIGNED_ASSIST_CANARY_ACCOUNT:'a'.repeat(32),SIGNED_ASSIST_CANARY_DATABASE:'12345678-1234-1234-1234-123456789abc',SIGNED_ASSIST_CANARY_TOKEN:'fixture-token'};
  let remoteCalls=0, modelCalls=0,enabled=true; const inputs=[];
  const db=selectSignedAssistDb(env,{run_id:'123'},async(url,opts)=>{
   remoteCalls++; const {sql:q,params}=JSON.parse(opts.body),stmt=sql.prepare(q),read=q.startsWith('SELECT');
   return Response.json({success:true,result:[{success:true,results:read?stmt.all(...params):[],meta:{changes:read?0:Number(stmt.run(...params).changes)}}]});
  });
  const store={chatgptStatus:async()=>({enabled}),status:async()=>({enabled})};
  const args={claims:{run_id:'123'},db,store,now:1000,fetcher:async(url,opts)=>{
   modelCalls++;inputs.push(JSON.parse(opts.body).input);
   return Response.json({ok:true,output:'fixture answer '+modelCalls,answerStatus:'complete',receipt:{tool:'conversation',status:'complete'}});
  }};
  const send=body=>serverAssist({...args,body});
  assert.equal((await send({operation:'assist',turn:0,text:'first question'})).state,'complete');
  assert.equal((await send({operation:'result',turn:0})).result.output,'fixture answer 1');
  assert.equal((await send({operation:'assist',turn:0,text:'first question'})).state,'complete');
  assert.equal(modelCalls,1);
  assert.equal((await send({operation:'assist',turn:0,text:'different question'})).status,409);
  for(const selection of ['', '124']){
   const rollbackDb=selectSignedAssistDb({...env,SIGNED_ASSIST_CANARY_RUN:selection},{run_id:'123'});
   assert.equal((await serverAssist({...args,db:rollbackDb,body:{operation:'assist',turn:0,text:'first question'}})).status,503);
   await assert.rejects(serverAssist({...args,db:rollbackDb,body:{operation:'result',turn:0}}),{message:'bridge_storage_unavailable',bridgePhase:'assist_result_read'});
  }
  assert.equal((await send({operation:'assist',turn:0,text:'first question'})).state,'complete');
  assert.equal((await send({operation:'assist',turn:0,text:'different question'})).status,409);
  assert.equal(modelCalls,1);
  await assert.rejects(db.prepare('SELECT status,result,expires_ms FROM bubbles_chatgpt_bridge WHERE id=?').bind('chatgpt_assist_124_0').first(),/signed_storage_operation_denied/);
  assert.equal((await send({operation:'assist',turn:1,text:'follow up'})).state,'complete');
  assert.match(inputs[1],/first question/);assert.match(inputs[1],/fixture answer 1/);
  assert.equal((await send({operation:'result',turn:1})).result.output,'fixture answer 2');
  assert.equal(sql.prepare('SELECT count(*) AS n FROM bubbles_chatgpt_bridge').get().n,2);
  const before=remoteCalls;enabled=false;
  assert.equal((await send({operation:'assist',turn:2,text:'blocked'})).status,403);
  assert.equal((await send({operation:'result',turn:1})).status,403);
  assert.equal(remoteCalls,before);assert.equal(modelCalls,2);
 }finally{sql.close()}
});
