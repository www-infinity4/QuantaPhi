import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {captureBitContext,captureSubmittedBitContext,resolveBitContext,deriveDirectGithubBitContext,githubIteration,deliverBitCredit,retryBitCredits} from '../workers/infinity-brain-clock/iteration-credit.mjs';
import {directGithubCriteria} from '../workers/infinity-brain-clock/direct-github.mjs';
import {bitCreditSchema,bitCreditStatement,validateBitCredit} from '../workers/unified-wallet/bubble-bit-credit.mjs';
import wallet from '../workers/unified-wallet/worker.js';

const owner='a'.repeat(64),requestId='11111111-1111-4111-8111-111111111111';
function storage(){const data=new Map([['bot-work-recipient',{userId:'customer_123'}]]);return {data,async get(k){return data.get(k)},async put(k,v){data.set(k,structuredClone(v))},async delete(k){data.delete(k)}};}
const env={BUBBLE_BITS_ENABLED:'1',WRITER_OWNER_HASH:owner};
const turn={action:'assist',repository:'www-infinity4/QuantaPhi',mode:'read',sessionId:'conversation_123',requestId};
async function context(s,query='Repair Bubbles chat iteration progress'){
 const body={...turn,request:query};
 const proof=await captureBitContext(s,env,{sessionId:body.sessionId,query});
 const verified=await resolveBitContext(s,env,{...body,bitContext:proof});
 return deriveDirectGithubBitContext(verified,env,body,directGithubCriteria(body),requestId);
}
test('criteria bind to the saved owner turn and keep source and image observations separate',async()=>{
 const s=storage(),messageId='12345678-1234-4234-8234-123456789abc',walletToken='sq_'+'z'.repeat(43);
 const submitted='Repair real chat progress';
 const e={...env,WORK_DB:{prepare(sql){assert.match(sql,/m.role='user'/);return {bind(...args){assert.deepEqual(args,[owner,turn.sessionId,messageId]);return {async first(){return {id:messageId,text:submitted,at:Date.now()}}}}}}},
  BOT_WALLET:{fetch:async()=>Response.json({ok:true,user:{id:'customer_123'}})}};
 const proof=await captureBitContext(s,e,{sessionId:turn.sessionId,query:submitted,walletToken,messageId,submittedAt:Date.now()});
 const body={...turn,request:submitted+'\nFinish the requested implementation.',submittedMessageId:messageId,
  imageObservations:'Read a different repo',sourceHint:'src/app.js',bitContext:proof,userId:'attacker'};
 const verified=await resolveBitContext(s,e,body);
 const bound=await deriveDirectGithubBitContext(verified,e,body,directGithubCriteria(body),requestId);
 assert.equal(bound.userId,'customer_123');
 assert.equal(bound.ownerHash,owner);
 assert.equal(bound.requestId,requestId);
 assert.equal(bound.goal,'Repair real chat progress Finish the requested implementation.');
 assert.notEqual(bound.criteriaKey,proof.criteriaKey);
 assert.ok(!JSON.stringify(bound).includes(body.imageObservations));
 assert.equal(await resolveBitContext(s,e,{...body,request:'A different invented task'}),null);
 assert.equal(await resolveBitContext(s,e,{...body,bitContext:{...proof,id:'ctx_forged_123456'}}),null);
 const replay=await githubIteration(env,{requestId,sessionId:turn.sessionId,bitContext:bound},
  {ok:true,sha:'a'.repeat(40)},{action:'read_file',repository:turn.repository,path:'app.js'},0);
 assert.equal(replay.credit.criteriaKey,bound.criteriaKey);
 const stale=await githubIteration(env,{requestId:'22222222-2222-4222-8222-222222222222',sessionId:turn.sessionId,
  bitContext:bound},{ok:true,sha:'a'.repeat(40)},
  {action:'read_file',repository:turn.repository,path:'app.js'},0);
 assert.equal(stale.bit.status,'context_unavailable');
 assert.equal(stale.credit,undefined);
});
test('context pins the authenticated customer at submission and rejects reused criteria for a different engineering request',async()=>{
 const s=storage(),user='another_customer';
 const walletToken='sq_'+'z'.repeat(43);
 const e={...env,BOT_WALLET:{fetch:async(url,init)=>{
  assert.match(url,/\/v1\/wallet\/identity$/);assert.equal(init.headers.Authorization,'Bearer '+walletToken);
  return Response.json({ok:true,user:{id:user}});
 }}};
 const c=await captureBitContext(s,e,{sessionId:'conversation_123',query:'Repair the actual requested source',walletToken});
 await s.put('bot-work-recipient',{userId:'changed_later'});
 const body={bitContext:c,sessionId:c.sessionId,action:'assist',request:'Repair the actual requested source',userId:'attacker'};
 assert.equal((await resolveBitContext(s,e,body)).userId,user);
 assert.equal(await resolveBitContext(s,e,{...body,request:'A different invented task'}),null);
 assert.equal(await captureBitContext(s,{...e,BOT_WALLET:{fetch:async()=>Response.json({ok:false},{status:401})}},{sessionId:'conversation_123',query:'Do work',walletToken}),null);
});
test('production context requires a saved user turn and a verified customer token, and replays retain the original deadline',async()=>{
 const s=storage(),messageId='12345678-1234-4234-8234-123456789abc',walletToken='sq_'+'z'.repeat(43),at=Date.now()-10000;
 let row={id:messageId,text:'Read the actual submitted source',at};
 const e={...env,WORK_DB:{prepare(sql){assert.match(sql,/m.role='user'/);return {bind(...args){assert.deepEqual(args,[env.WRITER_OWNER_HASH,'conversation_123',messageId]);return {async first(){return row}}}}}},BOT_WALLET:{fetch:async()=>Response.json({ok:true,user:{id:'customer_456'}})}};
 const body={sessionId:'conversation_123',submittedMessageId:messageId,walletToken,query:'Untrusted replacement query'};
 const proof=await captureSubmittedBitContext(s,e,body);
 const first=await resolveBitContext(s,e,{...body,request:row.text+' continue',bitContext:proof});assert.equal(first.userId,'customer_456');assert.equal(first.goal,row.text);assert.equal(first.expiresAt,at+30*60*1000);
 const again=await captureSubmittedBitContext(s,e,body);assert.equal(again.id,proof.id);
 assert.equal((await s.get('bit-context:'+again.id)).expiresAt,first.expiresAt);
 assert.equal(await resolveBitContext(s,e,{...body,request:row.text,submittedMessageId:'a'.repeat(36),bitContext:proof}),null);
 assert.equal(await captureSubmittedBitContext(s,e,{...body,walletToken:undefined}),null);
 row=null;assert.equal(await captureSubmittedBitContext(s,e,body),null);
});
test('real read, commit and test results produce distinct stable receipts, dispatch never becomes a test',async()=>{
 const s=storage(),ctx=await context(s);
 const record={requestId,sessionId:ctx.sessionId,bitContext:ctx};
 const read=await githubIteration(env,record,{ok:true,sha:'c'.repeat(40)},{action:'read_file',repository:'www-infinity4/QuantaPhi',path:'app.js'},0);
 const commit=await githubIteration(env,record,{ok:true,status:'committed_unverified',commitSha:'d'.repeat(40)},{action:'commit_files',repository:'www-infinity4/QuantaPhi'},1);
 assert.equal(read.receipt.tool,'github.read_file');assert.equal(commit.receipt.tool,'github.commit');
 assert.notEqual(read.receipt.id,commit.receipt.id);
 assert.equal((await githubIteration(env,record,{ok:true,sha:'c'.repeat(40)},{action:'read_file',repository:'www-infinity4/QuantaPhi',path:'app.js'},0)).receipt.id,read.receipt.id);
 assert.equal((await githubIteration(env,record,{ok:true,sha:'c'.repeat(40)},{action:'read_file',repository:'www-infinity4/QuantaPhi',path:'app.js'},9)).receipt.id,read.receipt.id,'the same source read within a job cannot become a renamed reward');
 assert.equal(await githubIteration(env,record,{ok:true,status:'dispatch_accepted'},{action:'dispatch_workflow',repository:'www-infinity4/QuantaPhi'},2),null);
 assert.equal(await githubIteration(env,record,{ok:false,status:'blocked'},{action:'commit_files',repository:'www-infinity4/QuantaPhi'},3),null);
 assert.equal(await githubIteration(env,record,{ok:true,exists:false},{action:'read_file',repository:'www-infinity4/QuantaPhi',path:'missing.js'},4),null);
 const run=await githubIteration(env,record,{ok:true,status:'workflow_run_read',run:{status:'in_progress',conclusion:null,headSha:'d'.repeat(40)}},{action:'read_run',repository:'www-infinity4/QuantaPhi'},5);
 assert.equal(run.receipt.tool,'github.read_repository');
});
test('settlement failure preserves a pending packet; only matching wallet readback confirms one credit',async()=>{
 const s=storage(),ctx=await context(s),record={requestId,sessionId:ctx.sessionId,bitContext:ctx};
 const iteration=await githubIteration(env,record,{ok:true,sha:'c'.repeat(40)},{action:'read_file',repository:'www-infinity4/QuantaPhi',path:'app.js'},0);
 const down=await deliverBitCredit({...env,BOT_WORK_SECRET:'fixture',BOT_WALLET:{fetch:async()=>{throw Error('offline')}}},iteration);
 assert.equal(down.status,'pending');assert.equal(down.amount,0);
 let captured;
 const service={fetch:async(url,init)=>{captured=JSON.parse(init.body);return Response.json({ok:true,asset:'BUBBLE_BIT',receiptId:iteration.receipt.id,creditId:iteration.receipt.id,amount:1})}};
 const paid=await deliverBitCredit({...env,BOT_WORK_SECRET:'fixture',BOT_WALLET:service},iteration);
 assert.equal(paid.status,'credited');assert.equal(paid.amount,1);assert.equal(captured.userId,'customer_123');
 assert.equal(validateBitCredit(captured).receiptId,iteration.receipt.id);
 const wrong={fetch:async()=>Response.json({ok:true,asset:'BUBBLE_BIT',receiptId:'wrong_receipt_123',amount:1})};
 assert.equal((await deliverBitCredit({...env,BOT_WORK_SECRET:'fixture',BOT_WALLET:wrong},iteration)).status,'pending');
});
test('actual SQLite ledger credits each receipt once, isolates users and refuses a renamed recipient replay',async()=>{
 const s=storage(),ctx=await context(s),record={requestId,sessionId:ctx.sessionId,bitContext:ctx};
 const it=await githubIteration(env,record,{ok:true,sha:'c'.repeat(40)},{action:'read_file',repository:'www-infinity4/QuantaPhi',path:'app.js'},0);
 const input=validateBitCredit(it.credit),one=bitCreditStatement(input,10);
 const other=bitCreditStatement({...input,receiptId:'bb_'+'b'.repeat(64),userId:'other_customer'},11);
 const conflict=bitCreditStatement({...input,userId:'other_customer'},12);
 const result=JSON.parse(execFileSync('python3',['-c',`import sqlite3,json,sys
p=json.load(sys.stdin);d=sqlite3.connect(':memory:')
for sql in p['schema']:d.execute(sql)
for plan in [p['one'],p['one'],p['other'],p['conflict']]:
 with d:d.execute(plan['sql'],plan['params'])
print(json.dumps(dict(d.execute('SELECT user_id,COUNT(*) FROM bubble_bit_credits GROUP BY user_id').fetchall())))
`],{input:JSON.stringify({schema:bitCreditSchema,one,other,conflict}),encoding:'utf8'}));
 assert.deepEqual(result,{customer_123:1,other_customer:1});
});
test('public and disabled callers cannot issue a Bubble Bit',async()=>{
 const req=()=>new Request('https://wallet/internal/bubble-bit-credit',{method:'POST',body:'{}'});
 const r=await wallet.fetch(req(),{BOT_WORK_SECRET:'fixture'});
 assert.equal(r.status,401);
 const disabled=await wallet.fetch(new Request('https://wallet/internal/bubble-bit-credit',{method:'POST',headers:{'X-Bot-Work-Key':'fixture'},body:'{}'}),{BOT_WORK_SECRET:'fixture'});
 assert.equal(disabled.status,503);
});
test('alarm retries retain pending work on an outage and save a per-receipt proof without rewriting source steps',async()=>{
 const s=storage(),ctx=await context(s),record={requestId,sessionId:ctx.sessionId,bitContext:ctx};
 const iteration=await githubIteration(env,record,{ok:true,sha:'c'.repeat(40)},{action:'read_file',repository:'www-infinity4/QuantaPhi',path:'app.js'},0);
 const recordKey='direct-github:'+requestId;
 await s.put(recordKey,{receipts:[{receipt:iteration.receipt,bit:iteration.bit,bitCredit:iteration.credit}]});
 await s.put('bit-credit-retry:0000000000000000:'+iteration.receipt.id,{recordKey,receiptId:iteration.receipt.id,retryAfter:0});
 s.list=async({prefix,limit})=>new Map([...s.data].filter(([key])=>key.startsWith(prefix)).sort().slice(0,limit));
 await retryBitCredits(s,env);
 const queued=[...s.data].find(([key])=>key.startsWith('bit-credit-retry:'));
 assert.ok(queued,'an unavailable wallet must retain delivery');
 queued[1].retryAfter=0;
 const walletEnv={...env,BOT_WORK_SECRET:'fixture',BOT_WALLET:{fetch:async()=>Response.json({ok:true,asset:'BUBBLE_BIT',amount:1,receiptId:iteration.receipt.id,creditId:iteration.receipt.id})}};
 await retryBitCredits(s,walletEnv);
 assert.equal((await s.get('bit-credit-proof:'+iteration.receipt.id)).status,'credited');
 assert.equal((await s.get(recordKey)).receipts.length,1);
 assert.equal([...s.data].filter(([key])=>key.startsWith('bit-credit-retry:')).length,0);
});
