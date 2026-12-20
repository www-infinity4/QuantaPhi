import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {bitCreditSchema,bitCreditStatement,creditBubbleBit} from '../workers/unified-wallet/bubble-bit-credit.mjs';
import {productionSchema,creditProductionGits,readProductionGits,verifyCommitContribution} from '../workers/unified-wallet/production-credit.mjs';
import {issueParticipationVoucher,verifyParticipationVoucher} from '../workers/unified-wallet/participation-voucher.mjs';
import {redeemParticipationVoucher} from '../workers/unified-wallet/customer-bit-credit.mjs';

const sha='a'.repeat(40),owner='original_owner',customer='customer_one';
const packet={version:1,source:'brain_direct_github_v1',asset:'BUBBLE_BIT',receiptId:'bb_'+'b'.repeat(64),userId:customer,
 sessionId:'session_one',contextId:'context_one',criteriaKey:'c'.repeat(64),tool:'github.commit',requestId:'11111111-1111-4111-8111-111111111111',
 goal:'Build a working source change',summary:'Source committed',repository:'www-infinity4/QuantaPhi',sourceSha:sha,path:null,resultStatus:'committed_unverified',reusePermission:'private'};
function d1(){
 const db=new DatabaseSync(':memory:');
 return {db,prepare(sql){return {bind(...params){return {async run(){const r=db.prepare(sql).run(...params);return {meta:{changes:Number(r.changes)}}},async first(){return db.prepare(sql).get(...params)||null},async all(){return {results:db.prepare(sql).all(...params)}}}},async run(){db.exec(sql)}}},
 async batch(plans){db.exec('BEGIN');try{const results=[];for(const p of plans)results.push(await p.run());db.exec('COMMIT');return results}catch(e){db.exec('ROLLBACK');throw e}}};
}
function fixture(){
 const DB=d1(),IDENTITY_DB=d1();IDENTITY_DB.db.exec('CREATE TABLE accounts(id TEXT PRIMARY KEY); CREATE TABLE account_devices(token_hash TEXT PRIMARY KEY,account_id TEXT NOT NULL)');
 IDENTITY_DB.db.prepare('INSERT INTO accounts VALUES (?)').run(owner);IDENTITY_DB.db.prepare('INSERT INTO accounts VALUES (?)').run(customer);
 for(const sql of [...bitCreditSchema,...productionSchema])DB.db.exec(sql);
 const plan=bitCreditStatement(packet,1);DB.db.prepare(plan.sql).run(...plan.params);
 return {DB,IDENTITY_DB,BUBBLE_BITS_ENABLED:'1',GITS_ENABLED:'1',PRODUCTION_OWNER_ACCOUNT_ID:owner};
}
function github({failed=false,truncated=false,binary=false,wrongSha=false,blob='d'.repeat(40)}={}){
 const commit={sha:wrongSha?'e'.repeat(40):sha,parents:[{sha:'f'.repeat(40)}],stats:{additions:3,deletions:0},files:[{filename:'app.js',sha:blob,status:'added',additions:3,deletions:0,patch:binary?undefined:'@@ -0,0 +1,3 @@\n+const x=1;\n+\n+'+(truncated?'': 'console.log(x);')}]};
 return async (url,options)=>{
  assert.equal(new URL(url).origin,'https://api.github.com');assert.equal(options.redirect,'error');
  if(String(url).includes('/check-runs'))return Response.json({total_count:1,check_runs:[{head_sha:sha,status:'completed',conclusion:failed?'failure':'success',app:{slug:'github-actions'}}]});
  if(String(url).includes('/status'))return Response.json({state:'pending',total_count:0,statuses:[]});
  return Response.json(commit);
 };
}
test('measures nonempty added lines only from complete GitHub patches with successful exact-commit checks',async()=>{
 const r=await verifyCommitContribution(packet,{},github());assert.equal(r.files[0].amount,2);
 for(const options of [{failed:true},{binary:true},{wrongSha:true}])await assert.rejects(verifyCommitContribution(packet,{},github(options)));
 const incomplete=async (url,init)=>{const r=await github()(url,init);if(!String(url).includes('/check-runs')&&!String(url).includes('/status')){const c=await r.json();c.files[0].additions=4;c.stats.additions=4;return Response.json(c)}return r};
 await assert.rejects(verifyCommitContribution(packet,{},incomplete),/patch_incomplete/);
});
test('GITs credit the configured original owner; authenticated customer keeps the Bit; repeated and concurrent delivery adds nothing',async()=>{
 const env=fixture();const results=await Promise.all([creditProductionGits(env,packet,github()),creditProductionGits(env,packet,github())]);
 assert.ok(results.every(x=>x.ok));
 assert.equal((await readProductionGits(env,owner)).balance,2);assert.equal((await readProductionGits(env,customer)).balance,0);
 assert.deepEqual({...env.DB.db.prepare('SELECT user_id,COUNT(*) n FROM bubble_bit_credits GROUP BY user_id').get()},{user_id:customer,n:1});
 assert.equal(env.DB.db.prepare('SELECT COUNT(*) n FROM gits_commit_credits').get().n,1);
});
test('client amounts and destinations cannot redirect GITs and an unregistered receipt cannot settle',async()=>{
 const env=fixture();await assert.rejects(creditProductionGits(env,{...packet,userId:'attacker'},github()),/source_receipt/);
 await assert.rejects(creditProductionGits({...env,PRODUCTION_OWNER_ACCOUNT_ID:'missing'},packet,github()),/owner_unavailable/);
 await assert.rejects(creditProductionGits(env,{...packet,receiptId:'bb_'+'f'.repeat(64)},github()),/source_receipt/);
});
test('a repeated blob in a new commit cannot mint the same source contribution again',async()=>{
 const env=fixture();await creditProductionGits(env,packet,github());
 const next={...packet,receiptId:'bb_'+'e'.repeat(64),sourceSha:'e'.repeat(40)};
 const p=bitCreditStatement(next,2);env.DB.db.prepare(p.sql).run(...p.params);
 const request=async(url,init)=>{const r=await github()(url,init),data=await r.json();if(data.sha)data.sha=next.sourceSha;if(data.check_runs)data.check_runs[0].head_sha=next.sourceSha;return Response.json(data)};
 const r=await creditProductionGits(env,next,request);assert.equal(r.amount,0);assert.equal((await readProductionGits(env,owner)).balance,2);
});
test('database failure rolls back both the GIT receipt and source deduplication records',async()=>{
 const env=fixture();env.DB.db.exec("CREATE TRIGGER fixture_failure BEFORE INSERT ON gits_source_blobs BEGIN SELECT RAISE(ABORT,'fixture_failure'); END");
 await assert.rejects(creditProductionGits(env,packet,github()),/fixture_failure/);
 assert.equal(env.DB.db.prepare('SELECT COUNT(*) n FROM gits_commit_credits').get().n,0);
 assert.equal(env.DB.db.prepare('SELECT COUNT(*) n FROM gits_source_blobs').get().n,0);
});
test('a disabled or unavailable ledger never presents fabricated zero as a verified balance',async()=>{
 assert.deepEqual(await readProductionGits({},customer),{available:false,balance:null});
 const env=fixture();env.DB.db.exec('DROP TABLE gits_commit_credits');
 assert.deepEqual(await readProductionGits(env,customer),{available:false,balance:null});
});
test('forty contributing files fit the real D1 parameter and compound-select limits',async()=>{
 const env=fixture(),prepare=env.DB.prepare.bind(env.DB);
 env.DB.prepare=sql=>{assert.ok((sql.match(/\bUNION\b/gi)||[]).length<5);const p=prepare(sql);return {...p,bind(...args){assert.ok(args.length<=100);return p.bind(...args)}}};
 const request=async(url,init)=>{const response=await github()(url,init),c=await response.json();if(c.files){c.files=Array.from({length:40},(_,i)=>({...c.files[0],filename:'part'+i+'.js'}));c.stats.additions=120}return Response.json(c)};
 const proof=await creditProductionGits(env,packet,request);assert.equal(proof.amount,80);
});
test('ordinary customer tool receipts issue signed entitlements; customer identity and one-credit replay are enforced on redemption',async()=>{
 const env={...fixture(),CUSTOMER_BIT_SECRET:'voucher-fixture-secret-'.repeat(3)},token='sq_'+'Q'.repeat(43);
 const body={requestId:'12345678-1234-4234-8234-123456789abc',request:'Weather in Oskaloosa Iowa',walletToken:token};
 const result={ok:true,receipt:{id:'server-receipt',tool:'weather.current',status:'complete',provider:'open-meteo'}};
 const voucher=await issueParticipationVoucher(env,body,result);assert.ok(voucher);
 assert.ok(!JSON.stringify(voucher).includes(token));assert.ok(!JSON.stringify(voucher).includes(body.request));
 const input=await verifyParticipationVoucher(env,voucher);
 env.IDENTITY_DB.db.prepare('INSERT INTO account_devices VALUES(?,?)').run(input.recipientHash,customer);
 for(let i=0;i<2;i++)assert.equal((await redeemParticipationVoucher(env,voucher,customer,input.recipientHash)).amount,1);
 assert.equal(env.DB.db.prepare('SELECT COUNT(*) n FROM bubble_bit_credits WHERE receipt_id=?').get(input.receiptId).n,1);
 await assert.rejects(redeemParticipationVoucher(env,voucher,owner,'a'.repeat(64)),/recipient_mismatch/);
 await assert.rejects(redeemParticipationVoucher(env,{...voucher,packet:{...voucher.packet,tool:'github.read_file'}},customer,input.recipientHash),/voucher_rejected/);
 assert.equal(await issueParticipationVoucher(env,body,{ok:true,receipt:{tool:'oracle.chat',status:'complete'}}),null);
 assert.equal(await issueParticipationVoucher(env,body,{...result,receipt:{...result.receipt,status:'failed'}}),null);
 const second=await issueParticipationVoucher(env,{...body,walletToken:'sq_'+'R'.repeat(43)},result);
 env.IDENTITY_DB.db.prepare('INSERT INTO account_devices VALUES(?,?)').run(second.packet.recipientHash,customer);
 const replay=await redeemParticipationVoucher(env,second,customer,second.packet.recipientHash);
 assert.equal(replay.creditId,voucher.packet.receiptId);
 assert.equal(env.DB.db.prepare("SELECT COUNT(*) n FROM bubble_bit_credits WHERE tool='weather.current'").get().n,1);
});
test('private commits use the existing authenticated Brain verifier without exporting its GitHub credential',async()=>{
 const env=fixture();env.BOT_WORK_SECRET='internal-fixture';
 env.GITS_VERIFIER={fetch:async(url,init)=>{
  assert.equal(url,'https://brain.internal/internal/gits-evidence');assert.equal(init.headers['X-Bot-Work-Key'],'internal-fixture');
  assert.deepEqual(JSON.parse(init.body),{tool:'github.commit',repository:packet.repository,sourceSha:packet.sourceSha});
  return Response.json({ok:true,repository:packet.repository,sourceSha:packet.sourceSha,evidence:{files:[{path:'private.js',blobSha:'1'.repeat(40),amount:3}]}});
 }};
 const r=await creditProductionGits(env,packet,async()=>{throw Error('Public GitHub fallback must not run')});assert.equal(r.amount,3);
});
