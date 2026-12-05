import {validateConsentStatement} from './signed-assist-statements.mjs';
// Opt-in signed PUBLIC conversation storage. Default remains the original
// D1 binding. Never fail over an existing turn, export private state or retry
// an ambiguous mutation. Activate only after reviewed original-run drain.
const table='bubbles_chatgpt_bridge';
const readStatus=`SELECT status,result,expires_ms FROM ${table} WHERE id=?`;
const insert=`INSERT OR IGNORE INTO ${table}(id,action,payload,status,created_ms,updated_ms,expires_ms) VALUES(?,'server_assist',?,'server_pending',?,?,?)`;
const reads=new Set([readStatus,`SELECT payload,status,expires_ms FROM ${table} WHERE id=?`,`SELECT status FROM ${table} WHERE id=?`,`SELECT payload,status,result,expires_ms FROM ${table} WHERE id=?`,`SELECT payload,status,expires_ms FROM ${table} WHERE id=? AND action='server_assist'`]);
const claim=`UPDATE ${table} SET status='working' WHERE id=? AND action='server_assist' AND status='server_pending'`;
const finishPending=`UPDATE ${table} SET status=?,result=?,updated_ms=? WHERE id=? AND action='server_assist' AND status='server_pending'`;
const finishWorking=`UPDATE ${table} SET status=?,result=?,updated_ms=? WHERE id=? AND action='server_assist' AND status='working'`;
const fail=code=>{throw Error(code)};
export function selectSignedAssistDb(env,claims,fetcher=fetch){
 const run=String(claims?.run_id??'');
 if(!/^\d{1,24}$/.test(run))fail('signed_storage_configuration_invalid');
 const native=env.SIGNED_ASSIST_STORAGE==='consent-sqlite-v1';
 if(env.SIGNED_ASSIST_STORAGE&&!['original','consent-sqlite-v1'].includes(env.SIGNED_ASSIST_STORAGE))fail('signed_storage_configuration_invalid');
 if(native&&env.SIGNED_ASSIST_CANARY_RUN)fail('signed_storage_configuration_invalid');
 const selected=native||env.SIGNED_ASSIST_CANARY_RUN===run;
 const account=env.SIGNED_ASSIST_CANARY_ACCOUNT,db=env.SIGNED_ASSIST_CANARY_DATABASE,token=env.SIGNED_ASSIST_CANARY_TOKEN;
 if(selected&&!native&&(!/^([a-f0-9]{32})$/.test(account||'')||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(db||'')||typeof token!=='string'||!/^[A-Za-z0-9._-]{1,512}$/.test(token)))fail('signed_storage_configuration_invalid');
 const authority=native?'consent-sqlite-v1':selected?`canary:${account}/${db}`:'original';
 async function verifyAssignment(){
  try{
   const store=env.CONSENT.get(env.CONSENT.idFromName('single-verified-bubbles-owner-v1'));
   if(selected){
    const assigned=await store.getSignedAssistStorage(run);
    if(assigned===null){
     for(let turn=0;turn<10;turn++){
      if(await env.BRIDGE_DB.prepare(readStatus).bind(`chatgpt_assist_${run}_${turn}`).first())fail('signed_storage_original_row_exists');
     }
    }else if(assigned!==authority)fail('signed_storage_assignment_conflict');
   }
   if(await store.assignSignedAssistStorage(run,authority)!==authority)fail('signed_storage_unavailable');
 }catch{fail('signed_storage_unavailable');}
 }
 if(native)return {prepare(sql){return {bind(...params){return {
  async first(){
   if(sql===readStatus&&params.length===1&&params[0]===`chatgpt_browser_${run}`){
    await verifyAssignment();return env.BRIDGE_DB.prepare(sql).bind(params[0]).first();
   }
   validateConsentStatement(run,sql,params,'first');await verifyAssignment();
   return env.CONSENT.get(env.CONSENT.idFromName('single-verified-bubbles-owner-v1')).signedAssistQuery(run,sql,params,'first');
  },
  async run(){
   validateConsentStatement(run,sql,params,'run');await verifyAssignment();
   return env.CONSENT.get(env.CONSENT.idFromName('single-verified-bubbles-owner-v1')).signedAssistQuery(run,sql,params,'run');
  }
 }}}}};
 if(!selected)return {prepare(sql){return {bind(...params){return {
  async first(){await verifyAssignment();return env.BRIDGE_DB.prepare(sql).bind(...params).first();},
  async run(){await verifyAssignment();return env.BRIDGE_DB.prepare(sql).bind(...params).run();}
 }}}}};
 const endpoint=`https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${db}/query`;
 const owns=id=>typeof id==='string'&&new RegExp(`^chatgpt_assist_${run}_[0-9]$`).test(id);
 const timestamp=x=>Number.isSafeInteger(x)&&x>=0;
 const bounded=(x,max)=>typeof x==='string'&&x.length<=max;
 async function execute(sql,params,method){
  const read=reads.has(sql);
  if((read&&method!=='first')||(!read&&method!=='run'))fail('signed_storage_operation_denied');
  if(read&&sql===readStatus&&params.length===1&&params[0]===`chatgpt_browser_${run}`){
   // Browser check receipts remain on the original authority, read-only.
   return env.BRIDGE_DB.prepare(sql).bind(params[0]).first();
  }
  if(read||sql===claim){if(params.length!==1||!owns(params[0]))fail('signed_storage_operation_denied');}
  else if(sql===insert){
   const [id,payload,created,updated,expires]=params;
   if(params.length!==5||!owns(id)||!bounded(payload,4096)||![created,updated,expires].every(timestamp)||created!==updated||expires-created!==240000)fail('signed_storage_operation_denied');
   // No old turn may move or be replayed in the new authority. Keep the
   // original readable history, including expired rows; never delete it.
   for(let turn=0;turn<10;turn++){
    if(await env.BRIDGE_DB.prepare(readStatus).bind(`chatgpt_assist_${run}_${turn}`).first())fail('signed_storage_original_row_exists');
   }
  }else if(sql===finishPending||sql===finishWorking){
   const [state,result,updated,id]=params;
   if(params.length!==4||!owns(id)||!timestamp(updated)||!bounded(result,65536)||!(sql===finishPending?state==='blocked':['complete','blocked'].includes(state)))fail('signed_storage_operation_denied');
  }else fail('signed_storage_operation_denied');
  let out;
  try{
   const response=await fetcher(endpoint,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({sql,params:params.map(String)}),redirect:'error',signal:AbortSignal.timeout(12000)});
   if(!response.ok)fail('signed_storage_unavailable');
   const raw=await response.text();if(raw.length>262144)fail('signed_storage_unavailable');
   const data=JSON.parse(raw); if(data?.success!==true||!Array.isArray(data.result)||data.result.length!==1||data.result[0]?.success!==true)fail('signed_storage_unavailable');
   out=data.result[0];
   if(read){if(!Array.isArray(out.results)||out.results.length>1||out.results.some(r=>!r||typeof r!=='object'||Array.isArray(r)))fail('signed_storage_unavailable');return out.results[0]??null;}
   if(!Number.isInteger(out.meta?.changes)||out.meta.changes<0||out.meta.changes>1)fail('signed_storage_unavailable');
   return {meta:{changes:out.meta.changes}};
  }catch{fail('signed_storage_unavailable');}
 }
 return {prepare(sql){
  if(!reads.has(sql)&&![insert,claim,finishPending,finishWorking].includes(sql))fail('signed_storage_operation_denied');
  return {bind(...params){return {
   first:async()=>{await verifyAssignment();return execute(sql,params,'first');},
   run:async()=>{await verifyAssignment();return execute(sql,params,'run');}
  }}};
 }};
}
