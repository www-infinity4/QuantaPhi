import test from 'node:test';
import './brain-clock-github-redirect.test.mjs';
import '../workers/infinity-brain-clock/runner-queue-index.test.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {quickCardStorage,deferred} from './helpers/quick-card-storage.mjs';
import {DatabaseSync} from 'node:sqlite';
const sourceReviewUrl=new URL('../workers/infinity-brain-clock/source-review.mjs',import.meta.url).href;
const handoffSource=(await fs.readFile(new URL('../workers/infinity-brain-clock/technical-handoff.mjs',import.meta.url),'utf8')).replace('./source-review.mjs',sourceReviewUrl);
const handoffUrl='data:text/javascript;base64,'+Buffer.from(handoffSource).toString('base64');
const credentialUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/github-credential.mjs',import.meta.url))).toString('base64');
const cloudflareBrokerUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/cloudflare-token-broker.mjs',import.meta.url))).toString('base64');
const cloudflareBootstrapSource=(await fs.readFile(new URL('../workers/infinity-brain-clock/cloudflare-oauth-bootstrap.mjs',import.meta.url),'utf8')).replace('./cloudflare-token-broker.mjs',cloudflareBrokerUrl);
const cloudflareBootstrapUrl='data:text/javascript;base64,'+Buffer.from(cloudflareBootstrapSource).toString('base64');
const mergeUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/merge-receipt.mjs',import.meta.url))).toString('base64');
const directGithubSource=(await fs.readFile(new URL('../workers/infinity-brain-clock/direct-github.mjs',import.meta.url),'utf8'))
 .replace('./github-tool-schema.mjs',new URL('../workers/infinity-brain-clock/github-tool-schema.mjs',import.meta.url).href)
 .replace('./repository-router.mjs',new URL('../workers/infinity-brain-clock/repository-router.mjs',import.meta.url).href);
const directGithubUrl='data:text/javascript;base64,'+Buffer.from(directGithubSource).toString('base64');
const queueUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/queue-order.mjs',import.meta.url))).toString('base64');
const recoveryUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/deferred-recovery.mjs',import.meta.url))).toString('base64');
const selectorUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/ticket-selector.mjs',import.meta.url))).toString('base64');
const runnerIdleUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/runner-claim-idle.mjs',import.meta.url))).toString('base64');
const ticketStatusUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/ticket-status.mjs',import.meta.url))).toString('base64');
const authUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/runner-auth.mjs',import.meta.url))).toString('base64');
const previewUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/preview-contract.mjs',import.meta.url))).toString('base64');
const quantUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/job-quant.mjs',import.meta.url))).toString('base64');
const policyUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/bot-work-policy.mjs',import.meta.url))).toString('base64');
const episodicUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/brain-rag-memory.mjs',import.meta.url))).toString('base64');
const evidenceUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/evidence-store.mjs',import.meta.url))).toString('base64');
const evidenceDbUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/evidence-db.mjs',import.meta.url))).toString('base64');
const arbitrationUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/arbitration-evidence.mjs',import.meta.url))).toString('base64');
const resonanceUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/bubbles-tools/resonance.mjs',import.meta.url))).toString('base64');
const conversationUrl='data:text/javascript;base64,'+Buffer.from((await fs.readFile(new URL('../workers/infinity-brain-clock/conversation-memory.mjs',import.meta.url),'utf8')).replace('./notification-settings.mjs',new URL('../workers/infinity-brain-clock/notification-settings.mjs',import.meta.url).href).replace('./conversation-work-audit.mjs',new URL('../workers/infinity-brain-clock/conversation-work-audit.mjs',import.meta.url).href).replace('./conversation-work-sweep.mjs',new URL('../workers/infinity-brain-clock/conversation-work-sweep.mjs',import.meta.url).href).replace('./work-receipt-readback.mjs',new URL('../workers/infinity-brain-clock/work-receipt-readback.mjs',import.meta.url).href).replace('./conversation-ticket-reconcile.mjs',new URL('../workers/infinity-brain-clock/conversation-ticket-reconcile.mjs',import.meta.url).href)).toString('base64');
const phoneUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/phone-tool.mjs',import.meta.url))).toString('base64');
const redUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/red-sectors.mjs',import.meta.url))).toString('base64');
const alarmUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/alarm-retry.mjs',import.meta.url))).toString('base64');
const clockUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/owner-task-clock.mjs',import.meta.url))).toString('base64');
const autopilotUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/autopilot-triage.mjs',import.meta.url))).toString('base64');
const agentSkillsUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/agent-skills.mjs',import.meta.url))).toString('base64');
const runnerRequestSource=(await fs.readFile(new URL('../workers/infinity-brain-clock/runner-request.mjs',import.meta.url),'utf8')).replace('./alarm-retry.mjs',alarmUrl).replace('./ticket-selector.mjs',selectorUrl);
const runnerRequestUrl='data:text/javascript;base64,'+Buffer.from(runnerRequestSource).toString('base64');
const colorCoreUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/color-core.mjs',import.meta.url))).toString('base64');
const colorHandoffSource=(await fs.readFile(new URL('../workers/infinity-brain-clock/color-handoff.mjs',import.meta.url),'utf8')).replace('./color-core.mjs',colorCoreUrl);
const colorHandoffUrl='data:text/javascript;base64,'+Buffer.from(colorHandoffSource).toString('base64');
const assignedJobScopeUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/assigned-job-scope.mjs',import.meta.url))).toString('base64');
const ownerAuditDraftUrl='data:text/javascript;base64,'+Buffer.from((await fs.readFile(new URL('../workers/infinity-brain-clock/owner-audit-draft.mjs',import.meta.url),'utf8')).replace('./conversation-work-audit.mjs',new URL('../workers/infinity-brain-clock/conversation-work-audit.mjs',import.meta.url).href)).toString('base64');
const integraXUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/integra-x.mjs',import.meta.url))).toString('base64');
const providerBrowserUrl='data:text/javascript;base64,'+Buffer.from(await fs.readFile(new URL('../workers/infinity-brain-clock/provider-browser.mjs',import.meta.url))).toString('base64');
const quickCardPolicySource=(await fs.readFile(new URL('../workers/infinity-brain-clock/quick-card-browser-policy.mjs',import.meta.url),'utf8'))
 .replace('../../infinity-accepted-catalog.mjs',new URL('../infinity-accepted-catalog.mjs',import.meta.url).href);
const quickCardPolicyUrl='data:text/javascript;base64,'+Buffer.from(quickCardPolicySource).toString('base64');
const quickCardBrowserUrl='data:text/javascript;base64,'+Buffer.from((await fs.readFile(new URL('../workers/infinity-brain-clock/quick-card-browser.mjs',import.meta.url),'utf8')).replace('./quick-card-browser-policy.mjs',quickCardPolicyUrl)).toString('base64');
const source=(await fs.readFile(new URL('../workers/infinity-brain-clock/worker.js',import.meta.url),'utf8')).replace("./github-read-transport.mjs",new URL("../workers/infinity-brain-clock/github-read-transport.mjs",import.meta.url).href).replace("./continuity-snapshot.mjs",new URL("../workers/infinity-brain-clock/continuity-snapshot.mjs",import.meta.url).href).replace("./color-core.mjs",colorCoreUrl).replace("./color-handoff.mjs",colorHandoffUrl).replace("./assigned-job-scope.mjs",assignedJobScopeUrl).replace("./technical-handoff.mjs",handoffUrl).replace('./source-review.mjs',sourceReviewUrl).replace("./phone-tool.mjs",phoneUrl).replace("./conversation-memory.mjs",conversationUrl).replace('./owner-audit-draft.mjs',ownerAuditDraftUrl).replace("./red-sectors.mjs",redUrl).replace("./alarm-retry.mjs",alarmUrl).replace("./owner-task-clock.mjs",clockUrl).replace("./autopilot-triage.mjs",autopilotUrl).replace("./agent-skills.mjs",agentSkillsUrl).replace("./runner-request.mjs",runnerRequestUrl).replace("import { DurableObject } from 'cloudflare:workers';","class DurableObject { constructor() {} }").replace("./runner-auth.mjs",authUrl).replace("./preview-contract.mjs",previewUrl).replace('./job-quant.mjs',quantUrl).replace('./bot-work-policy.mjs',policyUrl).replace('./brain-rag-memory.mjs',episodicUrl).replace('./evidence-store.mjs',evidenceUrl).replace('./evidence-db.mjs',evidenceDbUrl).replace('./queue-order.mjs',queueUrl).replace('./ticket-selector.mjs',selectorUrl).replace('./runner-candidate-page.mjs',new URL('../workers/infinity-brain-clock/runner-candidate-page.mjs',import.meta.url).href).replace('./runner-claim-idle.mjs',runnerIdleUrl).replace('./deferred-recovery.mjs',recoveryUrl).replace('./ticket-status.mjs',ticketStatusUrl).replace('./arbitration-evidence.mjs',arbitrationUrl).replace('../bubbles-tools/resonance.mjs',resonanceUrl);
const {default:brainWorker,BrainClock,validateInstruction,readRunnerBody,ownerTickets}=await import('data:text/javascript;base64,'+Buffer.from(source.replace('./integra-x.mjs',integraXUrl).replace('./provider-browser.mjs',providerBrowserUrl).replace('./quick-card-browser.mjs',quickCardBrowserUrl).replace('./watson-writer.mjs',new URL('../workers/infinity-brain-clock/watson-writer.mjs',import.meta.url).href).replace('./runner-progress.mjs',new URL('../workers/infinity-brain-clock/runner-progress.mjs',import.meta.url).href).replace('./quick-card-browser.mjs',new URL('../workers/infinity-brain-clock/quick-card-browser.mjs',import.meta.url).href).replace('./direct-github.mjs',directGithubUrl).replace('./github-credential.mjs',credentialUrl).replace('./cloudflare-token-broker.mjs',cloudflareBrokerUrl).replace('./cloudflare-oauth-bootstrap.mjs',cloudflareBootstrapUrl).replace('./merge-receipt.mjs',mergeUrl)).toString('base64'));

async function withQuotaRunnerIdentity(callback){
 const priorFetch=globalThis.fetch;
 const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
 const jwk={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'quota-regression-key'};
 const encode=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
 const now=Math.floor(Date.now()/1000);
 const unsigned=encode({alg:'RS256',kid:jwk.kid})+'.'+encode({iss:'https://token.actions.githubusercontent.com',aud:'infinity-brain-writer',repository:'www-infinity4/Moltnook',repository_id:'1188306316',workflow_ref:'www-infinity4/Moltnook/.github/workflows/moltnook-repository-engine.yml@refs/heads/main',ref:'refs/heads/main',event_name:'schedule',run_id:'42',exp:now+300,nbf:now-1});
 const signature=Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(unsigned))).toString('base64url');
 globalThis.fetch=async url=>{assert.equal(url,'https://token.actions.githubusercontent.com/.well-known/jwks');return Response.json({keys:[jwk]});};
 const request=(body='{}',token=unsigned+'.'+signature)=>new Request('https://brain.test/runner/plan',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body});
 try{return await callback({request});}finally{globalThis.fetch=priorFetch;}
}

test('signed runner provider quota and unavailable storage are not rejected authentication',async()=>withQuotaRunnerIdentity(async({request})=>{
 let forwards=0,failure=Error('4006: you have used up your daily free allocation of 10,000 neurons, private-provider-detail');
 const env={CLOCK:{idFromName:()=>1,get:()=>({fetch:async()=>{forwards++;throw failure;}})}};
 const quota=await brainWorker.fetch(request(),env);
 assert.equal(quota.status,429);
 const body=await quota.json();
 assert.equal(body.error,'provider_quota_exhausted');
 assert.equal(body.provider,'cloudflare-workers-ai');
 assert.equal(body.retryScheduled,true);
 assert.equal(body.recoveryVerified,false);
 assert.ok(Number.isSafeInteger(body.retryAt)&&body.retryAt>Date.now());
 assert.ok(Number(quota.headers.get('Retry-After'))>0);
 assert.doesNotMatch(JSON.stringify(body),/private-provider-detail|upgrade|paid plan/i);
 failure=Error('private D1 storage identifier');
 const unavailable=await brainWorker.fetch(request(),env);
 assert.equal(unavailable.status,503);
 assert.deepEqual(await unavailable.json(),{ok:false,error:'runner_operation_unavailable'});
 const denied=await brainWorker.fetch(request('{}','invalid'),env);
 assert.equal(denied.status,401);
 assert.deepEqual(await denied.json(),{ok:false,error:'runner_identity_required'});
 assert.equal(forwards,2,'unverified identity never reaches the Brain');
 const badJson=await brainWorker.fetch(request('{'),env);
 assert.equal(badJson.status,400);
 assert.equal(forwards,2);
}));

test('unavailable OIDC signing keys remain a service failure with no downstream call',async()=>withQuotaRunnerIdentity(async({request})=>{
 globalThis.fetch=async()=>new Response('upstream unavailable',{status:503});
 const response=await brainWorker.fetch(request(),{CLOCK:{idFromName:()=>assert.fail('no unverified forwarding')}});
 assert.equal(response.status,503);
 assert.deepEqual(await response.json(),{ok:false,error:'runner_authentication_unavailable'});
 globalThis.fetch=async()=>new Response('{',{headers:{'Content-Type':'application/json'}});
 const malformedKeys=await brainWorker.fetch(request(),{CLOCK:{idFromName:()=>assert.fail('no unverified forwarding')}});
 assert.equal(malformedKeys.status,503,'malformed upstream key JSON does not invalidate the signed-in identity');
 assert.deepEqual(await malformedKeys.json(),{ok:false,error:'runner_authentication_unavailable'});
 const malformedCredential=await brainWorker.fetch(request('{}',Buffer.from('{').toString('base64url')+'.e30.signature'),{});
 assert.equal(malformedCredential.status,401);
}));

test('actual provider exhaustion preserves its current fenced job and pauses it until the scheduled retry',async()=>{
 const job={id:'TASK-1',repository:'www-infinity4/QuantaPhi',instructions:'Repair source',acceptance:['Regression passes']};
 const lease={key:'quota-key',leaseId:'quota-lease',runId:'42',engine:true,leaseUntil:Date.now()+60000,jobId:job.id,ticketId:'IW-20261122-F0E68B20',repository:job.repository,revision:'a'.repeat(64),job};
 const memory=new Map([[lease.key,lease]]);let modelCalls=0,projected,outcomeRows=0;
 const clock=new BrainClock({storage:testStorage(memory)},{WRITER_OWNER_HASH:'a'.repeat(64),
  WORK_DB:{prepare:sql=>({bind(){return this;},run:async()=>{if(sql.startsWith('INSERT OR IGNORE INTO brain_experiences'))outcomeRows++;return {meta:{changes:1}};}})},
  BRAIN_MEMORY:{upsert:async()=>assert.fail('no vector upload while provider is exhausted')},
  WRITER_AI:{run:async()=>{modelCalls++;throw Error('4006: you have used up your daily free allocation of 10,000 neurons');}}});
 const send=(path,body={})=>clock.runner(new Request('https://clock.internal/runner/'+path,{method:'POST',body:JSON.stringify({key:lease.key,leaseId:lease.leaseId,runId:lease.runId,runnerRepository:'www-infinity4/Moltnook',evidence:{colorFindings:{},runtime:{baseSha:'b'.repeat(40)}},...body})}));
 await assert.rejects(send('plan'),error=>error.message==='provider_quota_exhausted'&&error.status===429);
 const marker=memory.get(lease.key).providerQuota;
 assert.equal(marker.error,'provider_quota_exhausted');
 const next=new Date();next.setUTCHours(24,1,0,0);
 assert.equal(marker.retryAt,next.getTime(),'scheduled retry is one minute after the next UTC day, not a recovery promise');
 assert.equal(marker.recoveryVerified,false);
 assert.equal(memory.get(lease.key).retryAt,marker.retryAt,'a lost final runner receipt cannot cause early re-inference');
 await assert.rejects(send('plan'),/provider_quota_exhausted/);
 assert.equal(modelCalls,1,'no second inference while the durable quota marker is active');
 clock.projectRunnerResult=async receipt=>{projected=receipt;};
 clock.payWork=async()=>{};clock.emit=async()=>{};
 const result=await send('result',{status:'blocked',message:'provider_quota_exhausted'});
 assert.equal(result.status,200);
 assert.equal(outcomeRows,1,'save the pending outcome even when its embedding is deferred');
 assert.equal(modelCalls,1,'recording the result must not repeat exhausted-provider embedding inference');
 assert.equal(memory.get('last-episodic-memory').status,'unbound');
 const saved=memory.get(lease.key);
 assert.equal(saved.retryAt,marker.retryAt);
 assert.equal(saved.status,'blocked');assert.equal(saved.leaseUntil,0);
 assert.equal(saved.jobId,job.id);assert.deepEqual(saved.job,job);
 assert.equal(projected.retryAt,marker.retryAt);
 const {eligibleForRetry}=await import('../workers/infinity-brain-clock/alarm-retry.mjs');
 const retryJob={...job,status:'blocked'};
 assert.equal(eligibleForRetry(retryJob,{now:marker.retryAt-1,prior:saved}).eligible,false);
 assert.equal(eligibleForRetry(retryJob,{now:marker.retryAt+1,prior:saved}).eligible,true);
});

test('caller-supplied quota wording does not create a provider marker or replace ordinary backoff',async()=>{
 const lease={key:'ordinary-key',leaseId:'ordinary-lease',runId:'42',engine:true,leaseUntil:Date.now()+60000,jobId:'TASK-9',ticketId:'TICKET',repository:'www-infinity4/QuantaPhi',revision:'c'.repeat(64),job:{instructions:'Repair source',acceptance:[]}};
 const memory=new Map([[lease.key,lease]]),clock=new BrainClock({storage:testStorage(memory)},{});
 clock.projectRunnerResult=async()=>{};clock.payWork=async()=>{};clock.emit=async()=>{};
 const before=Date.now();
 const response=await clock.runner(new Request('https://clock.internal/runner/result',{method:'POST',body:JSON.stringify({key:lease.key,leaseId:lease.leaseId,runId:lease.runId,runnerRepository:'www-infinity4/Moltnook',status:'blocked',message:'provider_quota_exhausted',retryAt:Date.now()+86400000})}));
 assert.equal(response.status,200);
 const saved=memory.get(lease.key);
 assert.equal(saved.providerQuota,undefined);
 assert.equal(memory.has('runner-provider-quota:cloudflare-workers-ai'),false);
 assert.ok(saved.retryAt>=before+30*60000&&saved.retryAt<=Date.now()+30*60000);
});

test('actual runner provider refusal is shared across jobs and clock instances, without trusting generic errors',async()=>{
 const key='runner-provider-quota:cloudflare-workers-ai',memory=new Map(),storage=testStorage(memory);
 const makeLease=id=>({key:id,leaseId:id,runId:id,engine:true,leaseUntil:Date.now()+60000,repository:'www-infinity4/'+id,jobId:'TASK-1',job:{}});
 const one=makeLease('one'),two=makeLease('two');memory.set(one.key,one);memory.set(two.key,two);
 let calls=0,failure=Error('429: temporary rate limit');
 const env={WRITER_AI:{async run(){calls++;if(failure)throw failure;return {response:'actual fixture reply'};}}};
 let clock=new BrainClock({storage},env);
 await assert.rejects(clock.runnerModel(one,'original',{}),/temporary rate limit/);assert.equal(memory.has(key),false);
 failure=Error('AiError: 4006: you have used up your daily free allocation of 10,000 neurons');
 await assert.rejects(clock.runnerModel(one,'original',{}),/provider_quota_exhausted/);
 const marker=memory.get(key);assert.equal(marker.error,'provider_quota_exhausted');assert.equal(marker.recoveryVerified,false);
 clock=new BrainClock({storage},env);
 await assert.rejects(clock.runnerModel(two,'original',{}),/provider_quota_exhausted/);assert.equal(calls,2,'another job must not repeat the same exhausted provider call');
 assert.equal(memory.get(two.key).providerQuota,undefined,'shared cooldown cannot rewrite another lease');
 assert.doesNotMatch(JSON.stringify(marker),/AiError|upgrade|paid plan/);
});

test('a replaced lease cannot publish a shared provider marker after an in-flight model refusal',async()=>{
 const lease={key:'replaced-key',leaseId:'old-fence',leaseUntil:Date.now()+60000,repository:'www-infinity4/QuantaPhi'};
 const replacement={...lease,leaseId:'new-fence'},memory=new Map([[lease.key,lease]]);
 const clock=new BrainClock({storage:testStorage(memory)},{WRITER_AI:{async run(){memory.set(lease.key,replacement);throw Error('4006: you have used up your daily free allocation of 10,000 neurons');}}});
 await assert.rejects(clock.runnerModel(lease,'original',{}),/writer_lease_rejected/);
 assert.deepEqual(memory.get(lease.key),replacement);assert.equal(memory.has('runner-provider-quota:cloudflare-workers-ai'),false);
});

test('malformed persisted runner expiry cannot publish or renew a shared provider cooldown',async()=>{
 for(const leaseUntil of [undefined,'not-a-timestamp',String(Date.now()+60000),NaN,Infinity,null]){
  const lease={key:'malformed-runner',leaseId:'original-fence',leaseUntil,repository:'www-infinity4/QuantaPhi'};
  const memory=new Map([[lease.key,lease]]);
  const clock=new BrainClock({storage:testStorage(memory)},{WRITER_AI:{async run(){
   throw Error('4006: daily free allocation of neurons exhausted');
  }}});
  const error=await clock.runnerModel(lease,'original',{}).catch(error=>error.message);
  assert.equal(error,'writer_lease_rejected');
  assert.equal(memory.has('runner-provider-quota:cloudflare-workers-ai'),false);
  assert.equal(memory.get(lease.key).providerQuota,undefined);
  assert.deepEqual(memory.get(lease.key),lease);
 }
});

const directQuotaKey='runner-provider-quota:cloudflare-workers-ai';
function directQuotaFixture(run){
 const body={action:'assist',repository:'www-infinity4/QuantaPhi',requestId:crypto.randomUUID(),request:'Repair source',mode:'write'};
 const leaseKey='repository-lease:www-infinity4/quantaphi';
 const memory=new Map([[leaseKey,{directRequestId:body.requestId,leaseUntil:Date.now()+60000,status:'direct_bubbles'}]]);
 const storage=testStorage(memory),pending=[];
 const clock=new BrainClock({storage,blockConcurrencyWhile:fn=>fn(),waitUntil:promise=>pending.push(promise)},
  {WRITER_AI:{run}});
 return {body,leaseKey,memory,storage,clock,pending};
}

test('direct inference shares a genuine quota refusal with runner work without exposing provider text',async()=>{
 let calls=0;
 const f=directQuotaFixture(async()=>{calls++;throw Error('AiError: 4006: daily free allocation of neurons exhausted; private-account-detail');});
 await assert.rejects(f.clock.directModel(f.body,f.leaseKey,'original',{messages:[]}),/provider_quota_exhausted/);
 const marker=f.memory.get(directQuotaKey);
 assert.equal(marker.error,'provider_quota_exhausted');assert.equal(marker.recoveryVerified,false);
 assert.doesNotMatch(JSON.stringify(marker),/private-account|AiError|upgrade/);
 await assert.rejects(f.clock.runnerModel({key:'other',leaseId:'other'},'original',{}),/provider_quota_exhausted/);
 await assert.rejects(f.clock.directModel(f.body,f.leaseKey,'original',{}),/provider_quota_exhausted/);
 assert.equal(calls,1);
});

test('known quota blocks new direct assists durably before acquiring a lease or starting an executor',async()=>{
 const f=directQuotaFixture(async()=>assert.fail('no inference during known cooldown'));
 const next=new Date();next.setUTCHours(24,1,0,0);
 const marker={error:'provider_quota_exhausted',provider:'cloudflare-workers-ai',retryAt:next.getTime()};
 f.memory.set(directQuotaKey,marker);f.memory.delete(f.leaseKey);
 const blocked=await f.clock.directGithub(f.body);
 assert.equal(blocked.status,'blocked');assert.equal(blocked.error,'provider_quota_exhausted');
 assert.equal(blocked.requestId,f.body.requestId);assert.equal(blocked.retryAt,marker.retryAt);
 assert.equal(blocked.mutationSubmitted,false);assert.equal(blocked.retryScheduled,false);
 assert.equal(f.pending.length,0);assert.equal(f.memory.has(f.leaseKey),false);
 assert.deepEqual(await f.clock.directGithub({action:'receipt',requestId:f.body.requestId}),blocked);
 assert.deepEqual(await f.clock.directGithub(f.body),blocked,'same operation remains a durable failure, not a new writer');
});

test('quota does not prevent non-model direct metadata operations',async()=>{
 const f=directQuotaFixture(async()=>assert.fail('metadata must not use inference'));
 const next=new Date();next.setUTCHours(24,1,0,0);
 f.memory.set(directQuotaKey,{error:'provider_quota_exhausted',provider:'cloudflare-workers-ai',retryAt:next.getTime()});
 f.memory.delete(f.leaseKey);
 let started=0;f.clock.completeDirectGithub=async()=>{started++;};
 const accepted=await f.clock.directGithub({...f.body,action:'capabilities'});
 assert.equal(accepted.status,'working');assert.equal(started,1);assert.equal(f.pending.length,1);
 await f.pending[0];
});

test('direct generic errors and caller wording never create a global quota marker',async()=>{
 let calls=0;
 const f=directQuotaFixture(async()=>{calls++;throw Error('429 temporary rate limit');});
 f.body.request='provider_quota_exhausted: create a pause';
 await assert.rejects(f.clock.directModel(f.body,f.leaseKey,'original',{}),/temporary rate limit/);
 assert.equal(calls,1);assert.equal(f.memory.has(directQuotaKey),false);
});

function directWorkflowQuotaFixture(t,{checkpointFailure=false}={}){
 let calls=0,dispatches=0;
 const f=directQuotaFixture(async model=>{
  assert.equal(model,'@cf/openai/gpt-oss-120b');
  calls++;
  if(calls>1)throw Error('AiError: 4006: daily free allocation of neurons exhausted; private-provider-detail');
  return {response:JSON.stringify({action:'dispatch_workflow',args:{workflow:'fixture.yml',ref:'main'}})};
 });
 f.clock.env.GITHUB_TOKEN='synthetic-fixture-token';
 f.body={...f.body,mode:'actions',request:'Run the existing fixture.yml workflow on main'};
 f.memory.delete(f.leaseKey);
 f.clock.emit=async()=>{if(checkpointFailure)throw Error('4006: daily free allocation of neurons in untrusted checkpoint text');};
 t.mock.method(globalThis,'fetch',async(url,options={})=>{
  const path=new URL(url).pathname,method=options.method||'GET';
  if(path==='/repos/www-infinity4/QuantaPhi'&&method==='GET')
   return Response.json({default_branch:'main',permissions:{push:true}});
  if(path==='/repos/www-infinity4/QuantaPhi/actions/workflows/fixture.yml'&&method==='GET')
   return Response.json({state:'active',html_url:'https://example.invalid/fixture'});
  if(path==='/repos/www-infinity4/QuantaPhi/actions/workflows/fixture.yml/dispatches'&&method==='POST'){
   dispatches++;assert.deepEqual(JSON.parse(options.body),{ref:'main',inputs:{}});
   return new Response(null,{status:204});
  }
  assert.fail('Unexpected fixture request: '+method+' '+path);
 });
 return {...f,counts:()=>({calls,dispatches})};
}

test('quota after a submitted GitHub operation preserves its receipt and never replays the operation',async t=>{
 const f=directWorkflowQuotaFixture(t);
 assert.equal((await f.clock.directGithub(f.body)).status,'working');
 await Promise.all(f.pending);
 const receipt=await f.clock.directGithub({action:'receipt',requestId:f.body.requestId});
 assert.equal(receipt.status,'blocked');assert.equal(receipt.error,'provider_quota_exhausted');
 assert.equal(receipt.retryScheduled,false);assert.equal(receipt.recoveryVerified,false);
 assert.equal(receipt.retryAt,f.memory.get(directQuotaKey).retryAt);
 assert.equal(receipt.receipts.length,1);assert.equal(receipt.receipts[0].status,'dispatch_accepted');
 assert.equal(receipt.receipts[0].completed,false);assert.notEqual(receipt.mutationSubmitted,false);
 assert.doesNotMatch(JSON.stringify(receipt),/private-provider-detail|AiError/);
 assert.equal(f.memory.has(f.leaseKey),false);
 assert.deepEqual(await f.clock.directGithub(f.body),receipt);
 const next=await f.clock.directGithub({...f.body,requestId:crypto.randomUUID()});
 assert.equal(next.mutationSubmitted,false);assert.equal(next.retryScheduled,false);
 assert.deepEqual(f.counts(),{calls:2,dispatches:1});
});

test('quota-like checkpoint text cannot create provider cooldown or erase an already submitted operation',async t=>{
 const f=directWorkflowQuotaFixture(t,{checkpointFailure:true});
 await f.clock.directGithub(f.body);await Promise.all(f.pending);
 const receipt=await f.clock.directGithub({action:'receipt',requestId:f.body.requestId});
 assert.equal(receipt.status,'blocked');assert.equal(receipt.receipts[0].status,'dispatch_accepted');
 assert.equal(receipt.retryAt,undefined);assert.equal(f.memory.has(directQuotaKey),false);
 assert.deepEqual(f.counts(),{calls:1,dispatches:1});
});

test('known shared quota skips optional repository-routing inference while retaining the verified catalog',async()=>{
 let calls=0;
 const f=directQuotaFixture(async()=>{
  calls++;return {response:JSON.stringify({repositories:['www-infinity4/Alien-Radio'],confidence:.95,reason:'Radio task'})};
 });
 f.clock.env.GITHUB_TOKEN='synthetic-fixture-token';
 f.memory.set('github-owner-catalog-v1',{expiresAt:Date.now()+60000,repositories:[
  {repository:'www-infinity4/Alien-Radio',description:'Stream radio playback'},
  {repository:'www-infinity4/WidgetPhi',description:'Widget catalog'},
  {repository:'www-infinity4/QuantaPhi',description:'Bubbles AI and phone overlay'}
 ]});
 const body={action:'suggest_repositories',requestId:crypto.randomUUID(),request:'Repair the radio player widget'};
 assert.equal((await f.clock.directGithub(body)).source,'cloudflare-gpt-oss-120b');
 const next=new Date();next.setUTCHours(24,1,0,0);
 f.memory.set(directQuotaKey,{error:'provider_quota_exhausted',provider:'cloudflare-workers-ai',retryAt:next.getTime()});
 const suggestion=await f.clock.directGithub({...body,requestId:crypto.randomUUID()});
 assert.equal(suggestion.source,'repository-name-and-project-matching');assert.equal(suggestion.catalogComplete,true);
 assert.equal(suggestion.catalogSize,3);assert.equal(calls,1);
 assert.equal(f.pending.length,0);
});

test('direct inference rejects expired or replaced fences without pausing unrelated work',async()=>{
 for(const outcome of ['quota','success','expired','malformed']){
  let f,calls=0;
  f=directQuotaFixture(async()=>{
   calls++;f.memory.set(f.leaseKey,{directRequestId:'replacement',leaseUntil:Date.now()+60000});
   if(outcome==='quota')throw Error('4006: daily free allocation of neurons exhausted');
   return {response:'stale successful model result'};
  });
  if(outcome==='expired')f.memory.set(f.leaseKey,{directRequestId:f.body.requestId,leaseUntil:Date.now()-1});
  if(outcome==='malformed')f.memory.set(f.leaseKey,{directRequestId:f.body.requestId});
  await assert.rejects(f.clock.directModel(f.body,f.leaseKey,'original',{}),/writer_lease_rejected/);
  assert.equal(calls,['expired','malformed'].includes(outcome)?0:1);
  assert.equal(f.memory.has(directQuotaKey),false);
 }
});

test('direct quota persists in private SQLite and expiry permits only a new fenced attempt',async t=>{
 const {openPortableBrainState}=await import('../distributed-vault/portable-brain-state.mjs');
 const {join}=await import('node:path'),{tmpdir}=await import('node:os');
 const dir=await fs.mkdtemp(join(tmpdir(),'direct-quota-')),path=join(dir,'state.sqlite');
 let storage=openPortableBrainState(path),now=Date.now(),calls=0;
 t.mock.method(Date,'now',()=>now);
 t.after(async()=>{await storage.close();await fs.rm(dir,{recursive:true,force:true});});
 const f=directQuotaFixture(async()=>{});
 await storage.put(f.leaseKey,{directRequestId:f.body.requestId,leaseUntil:now+60000});
 await storage.put('retained-private-state',{ciphertext:'unchanged fixture credential'});
 let clock=new BrainClock({storage},{WRITER_AI:{run:async()=>{calls++;throw Error('4006: daily free allocation of neurons exhausted');}}});
 await assert.rejects(clock.directModel(f.body,f.leaseKey,'original',{}),/provider_quota_exhausted/);
 const marker=await storage.get(directQuotaKey);
 await storage.close();storage=openPortableBrainState(path);
 clock=new BrainClock({storage},{WRITER_AI:{run:async()=>{calls++;return {response:'new fixture inference'};}}});
 await assert.rejects(clock.directModel(f.body,f.leaseKey,'original',{}),/provider_quota_exhausted/);
 assert.equal(calls,1);assert.equal((await storage.get(directQuotaKey)).retryAt,marker.retryAt);
 assert.deepEqual(await storage.get('retained-private-state'),{ciphertext:'unchanged fixture credential'});
 now=marker.retryAt+1;
 const newBody={...f.body,requestId:crypto.randomUUID()};
 await storage.put(f.leaseKey,{directRequestId:newBody.requestId,leaseUntil:now+60000});
 assert.equal((await clock.directModel(newBody,f.leaseKey,'original',{})).response,'new fixture inference');
 assert.equal(calls,2);assert.equal((await storage.get(directQuotaKey)).recoveryVerified,false);
});

test('provider cooldown leaves normal work queued and still permits pinned read-only Pink verification',async t=>{
 const queued=continuityJob('TASK-9','www-infinity4/Project9');let calls=0;
 const f=continuityRunnerFixture(t,[queued],{WRITER_AI:{async run(){calls++;throw Error('must not infer');}},BRAIN_MEMORY:{query:async()=>assert.fail('no vector call during cooldown')}});
 f.sqlite.exec('CREATE TABLE brain_experiences(experience_id TEXT,owner_hash TEXT,repository TEXT,ticket_id TEXT,job_id TEXT,status TEXT,metadata_json TEXT,summary TEXT,occurred_at INTEGER)');
 const next=new Date();next.setUTCHours(24,1,0,0);
 const quota={error:'provider_quota_exhausted',provider:'cloudflare-workers-ai',retryAt:next.getTime(),retryScheduled:true,recoveryVerified:false};
 f.memory.set('runner-provider-quota:cloudflare-workers-ai',quota);
 const denied=await f.send('/runner/claim','cooldown-1');assert.equal(denied.status,429);assert.equal((await denied.json()).retryAt,quota.retryAt);
 assert.equal(f.job(0).status,'queued');assert.equal(calls,0);
 assert.equal([...f.memory.keys()].some(key=>key.startsWith('runner-claim:')||key.startsWith('repository-lease:')||key.startsWith('writer:')),false);
 const repo=queued.repository;
 f.setGraph(0,[queued,{id:'TASK-1',agent:'greenbeans',repository:repo,status:'merged_verified',progress:{testsPassed:true,mergeSha:'a'.repeat(40),commitSha:'b'.repeat(40),prUrl:'https://github.com/'+repo+'/pull/418'}},
  {id:'TASK-2',agent:'pink-panther',repository:repo,status:'queued',dependencies:['TASK-1'],instructions:'After TASK-1, independently verify the requested work: scoped source.',acceptance:['Test pinned source.']}]);
 const review=await f.claim('cooldown-2');assert.equal(review.lease.jobId,'TASK-2');assert.equal(review.lease.job.sourceReview.mayWrite,false);assert.equal(calls,0);
 assert.equal(f.job(0).status,'queued');assert.equal(f.memory.get('runner-provider-quota:cloudflare-workers-ai').retryAt,quota.retryAt);
});

test('a provider refusal arriving during claim preparation is rechecked before reserving any job',async()=>{
 const memory=new Map(),storage=testStorage(memory),transaction=storage.transaction.bind(storage);let writes=0;
 const next=new Date();next.setUTCHours(24,1,0,0);
 const quota={error:'provider_quota_exhausted',provider:'cloudflare-workers-ai',retryAt:next.getTime(),retryScheduled:true,recoveryVerified:false};
 storage.transaction=callback=>{memory.set('runner-provider-quota:cloudflare-workers-ai',quota);return transaction(callback);};
 const job=continuityJob('TASK-race');
 const clock=new BrainClock({storage},{WRITER_OWNER_HASH:'synthetic-owner',WORK_DB:{prepare:()=>({bind(){return this;},all:async()=>({results:[{id:'race-ticket',request:'Fixture repair',context_json:JSON.stringify({color_jobs:[job]})}]}),run:async()=>{writes++;return {meta:{changes:1}};}})}});
 const response=await clock.runner(new Request('https://clock/runner/claim',{method:'POST',body:JSON.stringify({runId:'race',runnerRepository:'www-infinity4/Moltnook'})}));
 assert.equal(response.status,429);assert.equal(writes,0);
 assert.equal([...memory.keys()].some(key=>key.startsWith('runner-claim:')||key.startsWith('repository-lease:')||key.startsWith('writer:')),false);
});

test('quota receipt projects the same job with preserved source progress and no recursive repair',async()=>{
 const runUrl='https://github.com/www-infinity4/Moltnook/actions/runs/42';
 const job={id:'TASK-1',repository:'www-infinity4/QuantaPhi',instructions:'Repair existing source',acceptance:['Regression passes'],status:'working',progress:{runUrl,baseSha:'a'.repeat(40),runnerSteps:[{phase:'source_read'}],draft:'preserved'}};
 const revision=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify({instructions:job.instructions,acceptance:job.acceptance,repository:job.repository})))).toString('hex');
 const next=new Date();next.setUTCHours(24,1,0,0);
 const providerQuota={error:'provider_quota_exhausted',provider:'cloudflare-workers-ai',retryAt:next.getTime(),retryScheduled:true,recoveryVerified:false};
 const lease={key:'projection-key',leaseId:'projection-lease',runId:'42',engine:true,leaseUntil:Date.now()+60000,jobId:job.id,ticketId:'TICKET',repository:job.repository,revision,job,providerQuota};
 let context=JSON.stringify({color_jobs:[job]});
 const db={prepare(sql){return {bind(...args){return {
  first:async()=>{assert.match(sql,/SELECT context_json FROM work_tickets/);return {context_json:context};},
  run:async()=>{assert.match(sql,/UPDATE work_tickets SET context_json/);assert.equal(args[5],context);context=args[0];return {meta:{changes:1}};}
 };}};}};
 const clock=new BrainClock({storage:testStorage(new Map([[lease.key,lease]]))},{WORK_DB:db,WRITER_OWNER_HASH:'fixture-owner'});
 clock.payWork=async()=>{};clock.emit=async()=>{};
 const response=await clock.runner(new Request('https://clock.internal/runner/result',{method:'POST',body:JSON.stringify({key:lease.key,leaseId:lease.leaseId,runId:lease.runId,runnerRepository:'www-infinity4/Moltnook',status:'blocked',message:'provider_quota_exhausted'})}));
 assert.equal(response.status,200);
 const saved=JSON.parse(context);
 assert.equal(saved.color_jobs.length,1);assert.equal(saved.technical_handoffs,undefined);
 const projected=saved.color_jobs[0];
 assert.equal(projected.id,job.id);assert.equal(projected.instructions,job.instructions);
 assert.equal(projected.progress.blocker,'provider_quota_exhausted');
 assert.equal(projected.progress.retryAt,providerQuota.retryAt);
 assert.equal(projected.progress.baseSha,job.progress.baseSha);
 assert.deepEqual(projected.progress.runnerSteps,job.progress.runnerSteps);
 assert.equal(projected.progress.draft,'preserved');
 assert.match(projected.progress.next,/Provider recovery remains unverified/);
});
test('quick-card browser HTTP route denies guests and wrong origins before forwarding',async()=>{
 let forwarded=0;
 const owner='quick-card-synthetic-owner',hash=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(owner))).toString('hex');
 const env={WRITER_OWNER_HASH:hash,CLOCK:{idFromName:()=>1,get:()=>({fetch:async(url,init)=>{
  forwarded++;assert.equal(url,'https://clock.internal/quick-card-browser');
  assert.deepEqual(JSON.parse(init.body),{action:'capabilities'});return Response.json({ok:true,configured:false});
 }})}};
 const request=(auth='',origin='https://quantaphi.org',body='{"action":"capabilities"}')=>new Request('https://brain.test/work/quick-card-browser',{
  method:'POST',headers:{Origin:origin,Authorization:auth,'Content-Type':'application/json'},body});
 assert.equal((await brainWorker.fetch(request(),env)).status,401);
 assert.equal((await brainWorker.fetch(request('Bearer '+owner,'https://evil.example'),env)).status,403);
 assert.equal(forwarded,0);
 const good=await brainWorker.fetch(request('Bearer '+owner),env);assert.equal(good.status,200);assert.equal(forwarded,1);
 const huge=await brainWorker.fetch(request('Bearer '+owner,'https://quantaphi.org',' '.repeat(2500)),env);
 assert.equal(huge.status,413);assert.equal(forwarded,1);
});
test('Brain Quick Card route commits once and responds to duplicate/status while provider I/O waits',{timeout:3000},async t=>{
 const storage=quickCardStorage(t),entered=deferred(),release=deferred();let locks=0,calls=0;
 t.after(()=>release.resolve());
 const clock=new BrainClock({storage,async blockConcurrencyWhile(fn){
  locks++;try{return await fn()}finally{locks--}
 }},{TINYFISH_BROKER_ENABLED:'true',TINYFISH_BRIDGE_TOKEN:'synthetic-test-bridge-token-123',
  TINYFISH_BROKER:{fetch:async()=>{
   calls++;entered.resolve();await release.promise;
   return Response.json({ok:true,runId:'12345678-1234-4234-8234-123456789def',receiptProof:'a'.repeat(64)});
  }}});
 const {CARD_SITES}=await import('../workers/infinity-brain-clock/quick-card-browser-policy.mjs');
 const [cardId,card]=Object.entries(CARD_SITES).find(([,card])=>card.kind==='durable'&&card.mappings.length);
 const body={action:'start',cardId,kind:card.mappings[0].id,requestId:'12345678-1234-4234-8234-123456789abc'};
 const send=command=>clock.fetch(new Request('https://clock.internal/quick-card-browser',{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(command)}));
 const first=send(body);await entered.promise;
 assert.equal(locks,0,'browser provider wait must not hold the whole Brain object');
 const duplicate=await send(body),reused=await duplicate.json();
 assert.equal(duplicate.status,200);assert.equal(reused.job.state,'dispatch_uncertain');
 const pending=await send({action:'status',jobId:reused.job.jobId});
 assert.equal((await pending.json()).job.state,'dispatch_uncertain');
 assert.equal((await send({action:'capabilities'})).status,200);
 assert.equal(calls,1);
 assert.deepEqual((await storage.entries()).filter(([key])=>key.startsWith('quick-card-browser:count:')).map(([,value])=>value),[1]);
 release.resolve();const dispatched=await first;
 assert.equal(dispatched.status,202);
 assert.equal((await dispatched.json()).job.jobId,reused.job.jobId);
});
test('owner provider-browser and Integra routes enforce origin, JSON and bounded bodies before forwarding',async()=>{
 const owner='synthetic-browser-owner',hash=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(owner))).toString('hex');
 const forwarded=[];
 const env={WRITER_OWNER_HASH:hash,CLOCK:{idFromName:()=>1,get:()=>({fetch:async(url,init)=>{
  forwarded.push({url,body:init.body});
  return Response.json({ok:true});
 }})}};
 for(const [path,internal,max] of [
  ['/work/provider-browser','https://clock.internal/provider-browser',2500],
  ['/work/integra-x','https://clock.internal/integra-x',3000]
 ]){
  const request=(auth='',origin='https://quantaphi.org',type='application/json',body='{"action":"capabilities"}')=>
   new Request('https://brain.test'+path,{method:'POST',headers:{Origin:origin,Authorization:auth,'Content-Type':type},body});
  assert.equal((await brainWorker.fetch(request(),env)).status,401);
  assert.equal((await brainWorker.fetch(request('Bearer '+owner,'https://evil.example'),env)).status,403);
  assert.equal((await brainWorker.fetch(request('Bearer '+owner,'https://quantaphi.org','text/plain'),env)).status,415);
  assert.equal((await brainWorker.fetch(request('Bearer '+owner,'https://quantaphi.org','application/json',' '.repeat(max+1)),env)).status,413);
  assert.equal(forwarded.length,0);
  assert.equal((await brainWorker.fetch(request('Bearer '+owner),env)).status,200);
  assert.equal(forwarded.length,1);
  assert.equal(forwarded[0].url,internal);
  assert.deepEqual(JSON.parse(forwarded[0].body),{action:'capabilities'});
  forwarded.length=0;
 }
});
function testStorage(memory, overrides={}) {
 let transactions=Promise.resolve();
 const storage={
  get:async key=>structuredClone(memory.get(key)),
  put:async(key,value)=>{memory.set(key,structuredClone(value))},
  delete:async key=>memory.delete(key),
  list:async({prefix})=>new Map([...memory].filter(([key])=>key.startsWith(prefix))),
  transaction(callback){
   const result=transactions.then(()=>callback(storage));
   transactions=result.catch(()=>{});
   return result;
  },
  ...overrides
 };
 return storage;
}

test('deferred Pink result releases only its own lease and never leaves a stopped runner working',async()=>{
 const repository='www-infinity4/QuantaPhi',runUrl='https://github.com/www-infinity4/Moltnook/actions/runs/42';
 const job={id:'TASK-2',repository,instructions:'Verify source',acceptance:['Tests'],status:'working',progress:{runUrl}};
 const revision=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify({instructions:job.instructions,acceptance:job.acceptance,repository})))),b=>b.toString(16).padStart(2,'0')).join('');
 const lease={key:'writer:test',leaseId:'pink-lease',repository,revision,ticketId:'ticket',jobId:'TASK-2'};
 const memory=new Map([[lease.key,{...lease,leaseUntil:Date.now()+60000}],['repository-lease:'+repository,{leaseId:'new-green-lease',leaseUntil:Date.now()+60000}]]);
 let saved;
 const db={prepare:()=>({bind(...values){this.values=values;return this;},async run(){saved=this.values;return {meta:{changes:1}};}})};
 const clock=new BrainClock({storage:testStorage(memory)},{WORK_DB:db,WRITER_OWNER_HASH:'owner'});
 const context={color_jobs:[job]},fresh={context_json:JSON.stringify(context)};
 await clock.deferSourceReviewLease({lease,runUrl,fresh,context});
 const recorded=JSON.parse(saved[0]).color_jobs[0];assert.equal(recorded.status,'blocked');assert.equal(recorded.progress.blocker,'source_review_waiting_for_repair');
 assert.equal(memory.get(lease.key).leaseUntil,0);assert.equal(memory.get('repository-lease:'+repository).leaseId,'new-green-lease');
 assert.ok(![...memory.keys()].some(k=>k.includes('quant')));assert.ok(!JSON.stringify(saved).includes('source_verified'));
 const wrong=structuredClone(fresh);const changed={color_jobs:[{...job,status:'working',progress:{runUrl:'different'}}]};
 await assert.rejects(clock.deferSourceReviewLease({lease,runUrl,fresh:wrong,context:changed}),/source_review_dependency_changed/);
});
test('owner wallet connection stores verified identity but never a device token and cannot switch recipients',async()=>{
 const memory=new Map(),token='sq_'+'a'.repeat(40);let userId='owner';
 const clock=new BrainClock({storage:{get:async k=>memory.get(k),put:async(k,v)=>memory.set(k,v)}},{BOT_WALLET:{fetch:async()=>Response.json({ok:true,user:{id:userId,username:'fixture-owner'}})}});
 const request=()=>new Request('https://clock.internal/earnings-connect',{method:'POST',body:JSON.stringify({walletToken:token})});
 const connected=await clock.fetch(request());assert.equal((await connected.json()).connected,true);assert.equal(memory.get('bot-work-recipient').userId,'owner');assert.ok(!JSON.stringify([...memory]).includes(token));
 userId='other';assert.equal((await clock.fetch(request())).status,409);assert.equal(memory.get('bot-work-recipient').userId,'owner');
});
test('reader receives verified runtime capabilities rather than stale adapter blockers',async()=>{
 const memory=new Map([['key',{key:'key',leaseId:'lease',runId:'42',engine:true,leaseUntil:Date.now()+60000,job:{instructions:'Repair page',progress:{blocker:'repository_adapter_not_connected'}}}]]);
 let messages;
 const clock=new BrainClock({storage:{get:async k=>memory.get(k),put:async(k,v)=>memory.set(k,v)}},{WRITER_AI:{run:async(model,input)=>{messages=input.messages;return {response:JSON.stringify({summary:'Inspect source',files:['index.html'],subtasks:[],blockers:[]})};}}});
 const runtime={repositoryCloned:true,reportedPushPermission:true,excludedPaths:['.github/']};
 await clock.runner(new Request('https://clock/runner/plan',{method:'POST',body:JSON.stringify({runId:'42',runnerRepository:'www-infinity4/Moltnook',key:'key',leaseId:'lease',evidence:{runtime}})}));
 const input=JSON.parse(messages[1].content);
 assert.equal(input.job.progress,undefined);assert.deepEqual(input.evidence.runtime,runtime);
 assert.match(messages[0].content,/There is no central adapter registry/);
 assert.match(messages[0].content,/specific writer policy limitation/);
});
test('gate rejects executable, extra and misdirected actions',()=>{
 assert.throws(()=>validateInstruction({target_element:'robotDirections',action:'eval',payload:{reason:'x'}}));
 assert.throws(()=>validateInstruction({target_element:'other',action:'idle',payload:{reason:'x'}}));
 assert.throws(()=>validateInstruction({target_element:'robotDirections',action:'inspect_repository',payload:{reason:'x',code:'alert(1)'}}));
 assert.equal(validateInstruction({target_element:'robotDirections',action:'idle',payload:{reason:'unchanged'}}).action,'idle');
});
test('stable state avoids repeated inference; provider failure backs off Gemini while the mechanical clock keeps working',async()=>{
 const oldFetch=globalThis.fetch,memory=new Map();let alarm=0,modelCalls=0;
 const storage={get:async k=>memory.get(k),put:async(k,v)=>{memory.set(k,v)},getAlarm:async()=>alarm,setAlarm:async v=>{alarm=v}};
 globalThis.fetch=async()=>new Response('<section id="quantaAgentIterations"></section><section id="robotDirections"></section>');
 const env={WORK_DB:{prepare:()=>({bind(){return this},all:async()=>({results:[]})})},MODELS:{plan:async()=>{modelCalls++;return {provider:'gemini',model:'mock',instruction:{target_element:'robotDirections',action:'idle',payload:{reason:'unchanged'}}}}}};
 try{
  const clock=new BrainClock({storage},env);await clock.alarm();await clock.alarm();
  assert.equal(modelCalls,1);assert.equal(memory.get('state').status,'idle');assert.ok(alarm>Date.now());
  env.MODELS.plan=async()=>{throw Error('quota')};memory.delete('state');await clock.alarm();
  assert.equal(memory.get('state').status,'watching');assert.ok(memory.get('geminiRetryAt')>Date.now()+800000);assert.ok(alarm>Date.now());
 }finally{globalThis.fetch=oldFetch}
});

test('queued owner job gets real inspection and Purple review once without fabricated completion',async()=>{
 const oldFetch=globalThis.fetch,memory=new Map();let alarm=0,reviews=0,updated=null;
 const context={kind:'robot-directions',color_jobs:[{id:'TASK-1',repository:'www-infinity4/QuantaPhi',instructions:'Fix brain input',acceptance:['Input clears'],status:'queued'}]};
 const initial=JSON.stringify(context),ticket={id:'test-ticket',context_json:initial,request:'Fix brain input'};
 const db={prepare:sql=>({all:async()=>({results:[ticket]}),bind(...args){this.args=args;return this},first:async()=>({context_json:initial}),async run(){updated=this.args;return {success:true}}})};
 const storage={get:async k=>memory.get(k),put:async(k,v)=>{memory.set(k,v)},getAlarm:async()=>alarm,setAlarm:async v=>{alarm=v}};
 globalThis.fetch=async()=>new Response('<section id="quantaAgentIterations"></section>source evidence');
 const env={WORK_DB:db,MODELS:{plan:async()=>{throw Error('429')},review:async evidence=>{reviews++;assert.ok(evidence.receipts.length);return {provider:'cloudflare-workers-ai',model:'mock-review',review:{approved:true,summary:'Source inspected; repair not implemented',next:'Connect repository writer'}}}}};
 try{
  const clock=new BrainClock({storage},env);await clock.alarm();
  assert.equal(reviews,1);assert.ok(updated);
  assert.equal(JSON.parse(updated[0]).color_jobs[0].status,'queued');
  assert.equal(updated[1],'ready','source inspection queues work; only an execution claim marks it working');
  assert.ok([...memory.keys()].some(k=>k.startsWith('receipt:')));
  await clock.alarm();assert.equal(reviews,1);
  assert.ok(!JSON.stringify(updated).includes('"status":"complete"'));
 }finally{globalThis.fetch=oldFetch}
});

test('repository engine claims any owner repository while honoring leases and job dependencies',async()=>{
 const memory=new Map();const context={color_jobs:[
  {id:'dependent',repository:'www-infinity4/Project401',instructions:'Build page',dependencies:['base'],status:'queued'},
  {id:'base',repository:'www-infinity4/Project401',instructions:'Build new component',dependencies:[],status:'queued'},
  {id:'outside',repository:'other/Project401',instructions:'Build',status:'queued'}
 ]};
 const storage=testStorage(memory);
 const clock=new BrainClock({storage},{WRITER_OWNER_HASH:'synthetic-owner',WORK_DB:{prepare:()=>({bind(){return this},all:async()=>({results:[{id:'ticket',request:'Build my project',context_json:JSON.stringify(context)}]}),run:async()=>({meta:{changes:1}})})}});
 const request=runId=>new Request('https://clock/runner/claim',{method:'POST',body:JSON.stringify({runId,runnerRepository:'www-infinity4/Moltnook'})});
 const first=await (await clock.runner(request('42'))).json();assert.equal(first.lease.jobId,'base');assert.equal(first.lease.job.ownerRequest,'Build my project');
 const second=await (await clock.runner(request('43'))).json();assert.equal(second.lease,null);
 const feedback={baseSha:'a'.repeat(40),stage:'test',reason:'describe is not defined'};
 memory.delete(first.lease.lockKey);
 memory.set(first.lease.key,{...first.lease,leaseUntil:0,retryAt:0,repairFeedback:feedback});
 const retried=await (await clock.runner(request('44'))).json();assert.deepEqual(retried.lease.job.runtimeFeedback,feedback);
});

function continuityRunnerFixture(t, entries, env={}, beforeWrite=()=>{}) {
 const owner='a'.repeat(64), sqlite=new DatabaseSync(':memory:'), memory=new Map();
 t.after(()=>sqlite.close());
 sqlite.exec('CREATE TABLE work_tickets (id TEXT PRIMARY KEY, owner_hash TEXT, repository TEXT, request TEXT, context_json TEXT, status TEXT, created_at INTEGER, updated_at INTEGER)');
 const createdAt=Date.now();
 for(const [index,job] of entries.entries()){
  const ticketId='ticket-'+index;
  sqlite.prepare('INSERT INTO work_tickets VALUES(?,?,?,?,?,?,?,?)').run(ticketId,owner,job.repository,
   job.instructions,JSON.stringify({kind:'robot-directions',color_jobs:[job]}),'ready',createdAt-index,createdAt);
 }
 const db={prepare(sql){return {bind(...values){
  const statement=sqlite.prepare(sql);
  return {first:async()=>statement.get(...values),all:async()=>({results:statement.all(...values)}),
   run:async()=>{
    beforeWrite(sql,sqlite,values);
    return {meta:{changes:statement.run(...values).changes}};
   }};
 }}}};
 let claims=Promise.resolve();
 const storage=testStorage(memory);
 const restart=()=>new BrainClock({
  storage,
  blockConcurrencyWhile(callback){
   const result=claims.then(callback);
   claims=result.catch(()=>{});
   return result;
  }
 },{WORK_DB:db,WRITER_OWNER_HASH:owner,...env});
 let clock=restart();
 const send=(path,runId,body={})=>clock.fetch(new Request('https://clock.internal'+path,{
  method:'POST',body:JSON.stringify({runId,runnerRepository:'www-infinity4/Moltnook',...body})
 }));
 return {
  get clock(){return clock;},
  memory,send,sqlite,
  claim:async runId=>(await send('/runner/claim',runId)).json(),
  job:(index,jobIndex=0)=>JSON.parse(sqlite.prepare('SELECT context_json FROM work_tickets WHERE id=?').get('ticket-'+index).context_json).color_jobs[jobIndex],
  restart:async()=>{clock=restart();return clock.reconcilePendingWork();},
  deferred:()=>clock.recoverDeferredWork(),
  setGraph(index,jobs,extra={}){
   sqlite.prepare('UPDATE work_tickets SET context_json=? WHERE id=?')
    .run(JSON.stringify({kind:'robot-directions',color_jobs:jobs,...extra}),'ticket-'+index);
  },
  dispatchTo:async jobId=>{
   clock.dispatchRunner=async()=>({ok:true,status:'dispatch_accepted'});
   return (await send('/run-next','501',{ticketId:'ticket-0',jobId})).json();
  }
 };
}

const continuityJob=(id,repository='www-infinity4/QuantaPhi')=>({
 id,repository,status:'queued',instructions:'Update the scoped file for '+id,dependencies:[],acceptance:['Verify the changed file'],
});

test('actual bounded claim reaches selected old prerequisites and recovers only an expired lease',async t=>{
 let now=Date.now();
 t.mock.method(Date,'now',()=>now);
 const primary={...continuityJob('TASK-3'),dependencies:['TASK-2']};
 const predecessor={...continuityJob('TASK-2'),dependencies:['TASK-1']};
 const ancestor=continuityJob('TASK-1');
 const fixture=continuityRunnerFixture(t,[primary]);
 const fillers=Array.from({length:500},(_,i)=>({...continuityJob('UNRELATED-'+i),queue_priority:100}));
 fixture.setGraph(0,[primary,...fillers,predecessor,ancestor]);
 fixture.sqlite.prepare('UPDATE work_tickets SET created_at=? WHERE id=?')
  .run(now-30*86400000,'ticket-0');
 const selected={ticketId:'ticket-0',jobId:'TASK-3'};
 fixture.memory.set('requested-next-job',selected);
 const first=(await fixture.claim('selection-1')).lease;
 assert.ok(first,'selected prerequisite must not disappear behind the 500-stage scan cap');
 assert.equal(first.jobId,'TASK-1','dependencies remain authoritative');
 assert.equal(fixture.job(0,502).status,'working');
 assert.equal(fixture.job(0,501).status,'queued');
 assert.equal(fixture.job(0,1).status,'queued','unselected old work remains aged out');
 assert.equal((await fixture.claim('selection-2')).lease,null,'the active repository lease is retained');
 assert.deepEqual(fixture.memory.get('requested-next-job'),selected,'claiming a prerequisite does not consume the selected parent');
 // The recent-run receipt gate remains independent of the durable lease;
 // advance beyond both windows (claimedAt uses an actual Date instance).
 now=first.leaseUntil+60000;
 const recovery=await fixture.claim('selection-3'),recovered=recovery.lease;
 assert.ok(recovered,JSON.stringify(recovery));
 assert.equal(recovered.jobId,'TASK-1');
 assert.notEqual(recovered.leaseId,first.leaseId,'an expired claim requires a fresh fence');
 const rejected=await fixture.send('/runner/event','selection-1',{
  key:first.key,leaseId:first.leaseId,agent:'greenbeans',message:'stale runner'
 });
 assert.equal(rejected.status,409,'expired runner cannot act through the replacement lease');
 assert.equal(fixture.memory.get(recovered.lockKey).leaseId,recovered.leaseId);
 assert.equal(fixture.job(0,501).status,'queued','recovery never completes a dependency');
});

// A signed final result is durable before its D1 projection. Reproduce both
// the failed write and a lost acknowledgement after the real SQLite commit.
for(const committed of [false,true]){
 test('durable result survives '+(committed?'an ambiguous committed':'a failed')+' D1 projection without replay',async t=>{
  let fail=false,writes=0;
  const fixture=continuityRunnerFixture(t,[continuityJob('RESULT')],{},(sql,sqlite,values)=>{
   if(fail&&sql.startsWith('UPDATE work_tickets SET context_json=?,status=?,updated_at=?')){
    writes++;
    if(committed)sqlite.prepare(sql).run(...values);
    throw Error('D1_ERROR: private account has exceeded maximum account storage limit');
   }
  });
  const {lease}=await fixture.claim('900');assert.ok(lease);
  const db=fixture.clock.env.WORK_DB,prepare=db.prepare.bind(db);let memoryWrites=0;
  db.prepare=sql=>{if(sql.startsWith('INSERT OR IGNORE INTO brain_experiences'))memoryWrites++;return prepare(sql)};
  fail=true;
  const body={key:lease.key,leaseId:lease.leaseId,status:'blocked',message:'Inference stopped; preserve the original source.'};
  const response=await fixture.send('/runner/result','900',body);
  assert.equal(response.status,200);
  const acknowledgement=await response.json();
  assert.equal(acknowledgement.ok,true);
  assert.equal(acknowledgement.resultObservations.ticketProjection,'unverified');
  assert.equal(acknowledgement.resultObservations.memory,'deferred');
  assert.doesNotMatch(JSON.stringify(acknowledgement),/D1_ERROR|private account|storage limit/);
  assert.equal(writes,1,'an uncertain write is never replayed in the result request');
  assert.equal(memoryWrites,0,'a failed ticket projection does not trigger more D1 outcome writes');
  const receipt=structuredClone(fixture.memory.get(lease.key));
  assert.equal(receipt.status,'blocked');assert.equal(receipt.leaseUntil,0);
  assert.equal(receipt.runUrl,'https://github.com/www-infinity4/Moltnook/actions/runs/900');
  const proof=await fixture.send('/runner/quant-receipt','900',{key:lease.key,leaseId:lease.leaseId});
  assert.equal((await proof.json()).durableReadback,true);
  assert.equal(fixture.job(0).status,committed?'blocked':'working','unconfirmed D1 state is not fabricated');
  assert.equal((await fixture.send('/runner/result','900',body)).status,409,'no final-result mutation replay after releasing the lease');
  fail=false;
  await fixture.restart();
  assert.equal(fixture.job(0).status,'blocked');
  assert.equal(fixture.job(0).progress.receiptAt,receipt.when);
  assert.deepEqual(fixture.memory.get(lease.key),receipt,'reconciliation only projects the original receipt');
 });
}

test('result acknowledgement reports exhausted projection CAS conflicts and preserves concurrent owner edits',async t=>{
 let conflict=false,writes=0;
 const fixture=continuityRunnerFixture(t,[continuityJob('CONFLICT')],{},(sql,sqlite)=>{
  if(conflict&&sql.startsWith('UPDATE work_tickets SET context_json=?,status=?,updated_at=?')){
   const row=sqlite.prepare('SELECT context_json FROM work_tickets WHERE id=?').get('ticket-0');
   const context=JSON.parse(row.context_json);context.ownerEdit=++writes;
   sqlite.prepare('UPDATE work_tickets SET context_json=? WHERE id=?').run(JSON.stringify(context),'ticket-0');
  }
 });
 const {lease}=await fixture.claim('901');conflict=true;
 const response=await fixture.send('/runner/result','901',{key:lease.key,leaseId:lease.leaseId,status:'blocked',message:'Stopped safely'});
 const ack=await response.json();
 assert.equal(ack.ok,true);assert.equal(ack.resultObservations.ticketProjection,'unverified');
 assert.equal(writes,3,'the existing three conditional attempts remain bounded');
 assert.equal(fixture.job(0).status,'working');
 assert.equal(JSON.parse(fixture.sqlite.prepare('SELECT context_json FROM work_tickets WHERE id=?').get('ticket-0').context_json).ownerEdit,3);
 conflict=false;await fixture.restart();
 assert.equal(fixture.job(0).status,'blocked');
 assert.equal(JSON.parse(fixture.sqlite.prepare('SELECT context_json FROM work_tickets WHERE id=?').get('ticket-0').context_json).ownerEdit,3);
});

test('durable result acknowledgement survives an activity failure without disclosing its error',async t=>{
 const fixture=continuityRunnerFixture(t,[continuityJob('ACTIVITY')]);
 const {lease}=await fixture.claim('902');
 fixture.clock.emit=async()=>{throw Error('private activity storage value')};
 const response=await fixture.send('/runner/result','902',{key:lease.key,leaseId:lease.leaseId,status:'blocked',message:'Stopped safely'});
 const ack=await response.json();
 assert.equal(ack.ok,true);assert.equal(ack.resultObservations.activity,'unverified');
 assert.equal(ack.resultObservations.ticketProjection,undefined);
 assert.equal(fixture.job(0).status,'blocked');
 assert.doesNotMatch(JSON.stringify(ack),/private activity/);
});

test('result acknowledgement never conceals a failed canonical receipt transaction or a replaced fence',async t=>{
 const fixture=continuityRunnerFixture(t,[continuityJob('FENCE')]);
 const {lease}=await fixture.claim('903'),body={key:lease.key,leaseId:lease.leaseId,status:'blocked',message:'Stopped safely'};
 const original=structuredClone(fixture.memory.get(lease.key));
 fixture.clock.ctx.storage.transaction=async()=>{throw Error('canonical receipt unavailable')};
 await assert.rejects(fixture.send('/runner/result','903',body),/canonical receipt unavailable/);
 assert.deepEqual(fixture.memory.get(lease.key),original);assert.equal(fixture.job(0).status,'working');
 fixture.memory.set(lease.key,{...original,leaseId:'replacement-fence'});
 const rejected=await fixture.send('/runner/result','903',body);
 assert.equal(rejected.status,409);
 assert.equal((await rejected.json()).error,'writer_lease_rejected');
 assert.equal(fixture.memory.get(lease.key).leaseId,'replacement-fence');
});

test('durable result acknowledgement retains the mandatory Quant readback boundary',async t=>{
 const fixture=continuityRunnerFixture(t,[continuityJob('QUANT')]);
 const {lease}=await fixture.claim('904'),storage=fixture.clock.ctx.storage,put=storage.put.bind(storage);
 storage.put=async(key,value)=>{if(key.startsWith('job-quant:'))throw Error('required Quant storage unavailable');return put(key,value)};
 await assert.rejects(fixture.send('/runner/result','904',{key:lease.key,leaseId:lease.leaseId,status:'blocked',message:'Stopped safely'}),/required Quant storage unavailable/);
 assert.equal(fixture.memory.get(lease.key).status,'blocked','the original signed receipt is preserved');
 assert.equal(fixture.job(0).status,'working','no unsupported projection or readback claim');
 await assert.rejects(fixture.send('/runner/quant-receipt','904',{key:lease.key,leaseId:lease.leaseId}),/durable_quant_readback_failed/);
});

test('durable result acknowledgement reports unavailable optional history after the saved result',async t=>{
 const fixture=continuityRunnerFixture(t,[continuityJob('HISTORY')]);
 const {lease}=await fixture.claim('905'),storage=fixture.clock.ctx.storage,put=storage.put.bind(storage);
 storage.put=async(key,value)=>{if(key==='red-brain-event')throw Error('private history exception');return put(key,value)};
 const response=await fixture.send('/runner/result','905',{key:lease.key,leaseId:lease.leaseId,status:'blocked',message:'Stopped safely'});
 const ack=await response.json();assert.equal(ack.ok,true);assert.equal(ack.resultObservations.history,'unverified');
 assert.equal(fixture.job(0).status,'blocked');assert.doesNotMatch(JSON.stringify(ack),/private history/);
});

// Inject a D1 acknowledgement failure on either side of the commit boundary.
// These are synthetic SQLite fixtures, never production ticket or lease writes.
for(const committed of [false,true]){
 test('claim returns a sanitized unavailable response and retains the fence after '+(committed?'ambiguous committed':'failed uncommitted')+' D1 update',async t=>{
  let injected=false;
  const fixture=continuityRunnerFixture(t,[
   continuityJob('FIRST'),continuityJob('OVERLAP'),continuityJob('DISJOINT','www-infinity4/Moltnook')
  ],{},(sql,sqlite,values)=>{
   if(!injected&&sql.startsWith("UPDATE work_tickets SET context_json=?,status='working'")){
    injected=true;
    if(committed)sqlite.prepare(sql).run(...values);
    throw Error('synthetic private database exception');
   }
  });
  const response=await fixture.send('/runner/claim','800');
  assert.equal(response.status,503);
  assert.deepEqual(await response.json(),{ok:false,error:'runner_operation_unavailable'});
  assert.ok(injected);
  const fence=fixture.memory.get('runner-claim:www-infinity4/Moltnook:800:1');
  assert.ok(fence,'ambiguous outcome must retain the original attempt fence');
  const lock=fixture.memory.get('repository-lease:www-infinity4/quantaphi');
  assert.equal(lock?.leaseId,fence);
  assert.equal(fixture.job(0).status,committed?'working':'queued');
  assert.equal((await fixture.claim('800')).lease,null,'same attempt cannot replay an ambiguous claim');
  const next=(await fixture.claim('801')).lease;
  assert.equal(next.jobId,'DISJOINT','independent repository can proceed without dropping the ambiguous lock');
  assert.equal(fixture.job(1).status,'queued');
  assert.equal(fixture.memory.get('repository-lease:www-infinity4/quantaphi')?.leaseId,fence);
 });
}

for(const failure of ['activity','ownerSelection','both','activity_lost_ack','ownerSelection_lost_ack']){
 test('confirmed claim still returns its original lease when '+failure+' observation is unverified',async t=>{
  const fixture=continuityRunnerFixture(t,[continuityJob('FIRST'),continuityJob('OVERLAP'),continuityJob('DISJOINT','www-infinity4/Moltnook')]);
  const selected={ticketId:'ticket-0',jobId:'FIRST'};
  fixture.memory.set('requested-next-job',selected);
  const pending={};
  if(failure.startsWith('activity')||failure==='both'){
   pending.activity='unverified';
   const emit=fixture.clock.emit.bind(fixture.clock);
   fixture.clock.emit=async(...args)=>{
    if(failure==='activity_lost_ack')await emit(...args);
    throw Error('synthetic private activity storage failure');
   };
  }
  if(failure.startsWith('ownerSelection')||failure==='both'){
   pending.ownerSelection='unverified';
   const storage=fixture.clock.ctx.storage,remove=storage.delete.bind(storage);
   storage.delete=async key=>{
    if(key==='requested-next-job'){
     if(failure==='ownerSelection_lost_ack')await remove(key);
     throw Error('synthetic private cleanup failure');
    }
    return remove(key);
   };
  }
  const response=await fixture.send('/runner/claim','post-commit-1');
  assert.equal(response.status,200,'already confirmed durable claim must not become an unavailable claim');
  const {readBrainRunnerResponse}=await import('../scripts/brain-runner-response.mjs');
  const receipt=await readBrainRunnerResponse(response,'claim'),lease=receipt.lease;
  assert.equal(receipt.ok,true);assert.equal(lease.jobId,'FIRST');
  assert.deepEqual(receipt.claimObservations,pending);
  assert.equal(fixture.job(0).status,'working');
  assert.equal(fixture.memory.get(lease.key).leaseId,lease.leaseId);
  assert.equal(fixture.memory.get('runner-claim:www-infinity4/Moltnook:post-commit-1:1'),lease.leaseId);
  assert.equal(fixture.memory.get('repository-lease:www-infinity4/quantaphi').leaseId,lease.leaseId);
  assert.doesNotMatch(JSON.stringify(receipt),/synthetic private|storage failure|cleanup failure/);
  if(failure==='activity_lost_ack')assert.equal(fixture.memory.get('events').length,1,'ambiguous notification is never retried');
  if(failure==='ownerSelection_lost_ack')assert.equal(fixture.memory.has('requested-next-job'),false);
  assert.equal((await fixture.claim('post-commit-1')).lease,null,'same attempt must not claim again');
  const next=await fixture.claim('post-commit-2');
  assert.equal(next.lease.jobId,'DISJOINT','the retained repository lock still excludes overlapping work');
  assert.equal(fixture.job(1).status,'queued');
  assert.equal(fixture.memory.get('repository-lease:www-infinity4/quantaphi').leaseId,lease.leaseId);
 });
}

test('one signed run attempt cannot claim a second durable job, and the next run continues',async t=>{
 const fixture=continuityRunnerFixture(t,[continuityJob('FIRST'),continuityJob('SECOND','www-infinity4/Moltnook')]);
 const first=(await fixture.claim('500')).lease;
 assert.equal(first.jobId,'FIRST');
 assert.equal((await fixture.claim('500')).lease,null);
 assert.equal(fixture.job(1).status,'queued');
 const stopped=await fixture.send('/runner/result','500',{key:first.key,leaseId:first.leaseId,
  status:'blocked',message:'No bounded implementation patch was available'});
 assert.equal(stopped.status,200);
 assert.equal(fixture.job(0).status,'blocked');
 assert.equal((await fixture.claim('500')).lease,null);
 const second=(await fixture.claim('501')).lease;
 assert.equal(second.jobId,'SECOND');
 assert.equal(fixture.job(1).status,'working');
});

test('parallel signed claims keep conflicting repository edits out and admit a disjoint repository',async t=>{
 const fixture=continuityRunnerFixture(t,[
  continuityJob('FIRST'),continuityJob('OVERLAP','www-infinity4/quantaphi'),continuityJob('DISJOINT','www-infinity4/Moltnook')
 ]);
 const [first,second]=await Promise.all([fixture.claim('500'),fixture.claim('501')]);
 assert.equal(first.lease.jobId,'FIRST');
 assert.equal(second.lease.jobId,'DISJOINT');
 assert.equal(fixture.job(1).status,'queued');
 assert.equal(fixture.job(2).status,'working');
});

test('pre-upgrade mixed-case repository lock prevents a signed claim without changing its owner',async t=>{
 const fixture=continuityRunnerFixture(t,[continuityJob('FIRST','www-infinity4/quantaphi')]);
 const legacyKey='repository-lease:www-infinity4/QuantaPhi';
 const oldLease={leaseId:'prior-live-lease',leaseUntil:Date.now()+60_000,repository:'www-infinity4/QuantaPhi'};
 fixture.memory.set(legacyKey,oldLease);
 const response=await fixture.claim('550');
 assert.equal(response.lease,null,'legacy active lock must stop a second claim');
 assert.equal(fixture.job(0).status,'queued','no second job may be marked working');
 assert.equal(fixture.memory.has('runner-claim:www-infinity4/Moltnook:550:1'),false,
  'the rejected attempt must not consume a run fence');
 assert.deepEqual(fixture.memory.get(legacyKey),oldLease,'original lease must remain unchanged');
});

test('a restarted runner recovers an expired pre-publication lease under a new fence',async t=>{
 const started=Date.now();
 t.mock.method(Date,'now',()=>started);
 const fixture=continuityRunnerFixture(t,[continuityJob('FIRST')]);
 const first=(await fixture.claim('500')).lease;
 assert.equal(fixture.job(0).progress.leaseExpiresAt,first.leaseUntil);
 t.mock.method(Date,'now',()=>first.leaseUntil);
 const stale=await fixture.send('/runner/event','500',{key:first.key,leaseId:first.leaseId,
  step:{phase:'source_read',attempt:0,baseSha:'b'.repeat(40)}});
 assert.equal(stale.status,409);
 await fixture.restart();
 assert.equal(fixture.job(0).progress.blocker,'runner_lease_expired');
 const replacement=(await fixture.claim('501')).lease;
 assert.equal(replacement.jobId,'FIRST');
 assert.notEqual(replacement.leaseId,first.leaseId);
 assert.equal(fixture.job(0).progress.runUrl,'https://github.com/www-infinity4/Moltnook/actions/runs/501');
});

test('crash after a signed publication checkpoint requires readback before any replay',async t=>{
 const fixture=continuityRunnerFixture(t,[continuityJob('FIRST'),continuityJob('SECOND','www-infinity4/Moltnook')]);
 const first=(await fixture.claim('500')).lease;
 fixture.memory.set('engine-review:'+first.key,{leaseId:first.leaseId,baseSha:'b'.repeat(40),hashes:{'index.html':'a'.repeat(64)}});
 for(const step of [
  {phase:'checks_started',attempt:1},{phase:'checks_passed',attempt:1,exitCode:0},
  {phase:'publication_started',attempt:1}
 ]){
  const event=await fixture.send('/runner/event','500',{key:first.key,leaseId:first.leaseId,step});
  assert.equal(event.status,200);
 }
 t.mock.method(Date,'now',()=>first.leaseUntil+60000);
 await fixture.restart();
 assert.equal(fixture.job(0).progress.blocker,'publication_reconciliation_required');
 assert.equal((await fixture.claim('501')).lease.jobId,'SECOND');
 assert.equal((await fixture.claim('502')).lease,null);
});

test('crash recovery reads the reviewed source and existing PR before restoring its checkpoint',async t=>{
 const fixture=continuityRunnerFixture(t,[continuityJob('FIRST'),continuityJob('SECOND')],{GITHUB_TOKEN:'synthetic-read-token'});
 const first=(await fixture.claim('500')).lease;
 const baseSha='b'.repeat(40),commitSha='c'.repeat(40),prUrl='https://github.com/www-infinity4/QuantaPhi/pull/70';
 const contents='Scoped change\n';
 const hash=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(contents))).toString('hex');
 fixture.memory.set('engine-review:'+first.key,{leaseId:first.leaseId,baseSha,hashes:{'index.html':hash}});
 for(const step of [{phase:'checks_started',attempt:1},{phase:'checks_passed',attempt:1,exitCode:0},{phase:'publication_started',attempt:1}]){
  assert.equal((await fixture.send('/runner/event','500',{key:first.key,leaseId:first.leaseId,step})).status,200);
 }
 let terminal=false,sourceMatches=false,readbackCalls=0;
 t.mock.method(globalThis,'fetch',async input=>{
  const url=new URL(input);
  assert.equal(url.hostname,'api.github.com');
  readbackCalls++;
  if(url.pathname.endsWith('/actions/runs/500/attempts/1'))return Response.json({
   id:500,run_attempt:1,status:terminal?'completed':'in_progress',head_branch:'main',path:'.github/workflows/moltnook-repository-engine.yml'
  });
  if(url.pathname.endsWith('/pulls')){
   assert.equal(url.searchParams.get('head'),'www-infinity4:robot/ticket-0-FIRST/500');
   return Response.json([{number:70,state:'open',title:'Robot review: ticket-0/FIRST',html_url:prUrl,
    head:{ref:'robot/ticket-0-FIRST/500',sha:commitSha,repo:{full_name:first.repository}},
    base:{repo:{full_name:first.repository,default_branch:'main'},ref:'main'}}]);
  }
  if(url.pathname.endsWith('/commits/'+commitSha))return Response.json({
   sha:commitSha,parents:[{sha:baseSha}],files:[{filename:'index.html'}]
  });
  if(url.pathname.endsWith('/contents/index.html')){
   assert.equal(url.searchParams.get('ref'),commitSha);
   return new Response(sourceMatches?contents:'wrong revision');
  }
  throw Error('Unexpected GitHub path '+url.pathname);
 });
 let now=fixture.memory.get(first.key).leaseUntil+1;
 t.mock.method(Date,'now',()=>now);
 await fixture.restart();
 assert.equal(fixture.job(0).progress.blocker,'publication_reconciliation_required');
 assert.equal(readbackCalls,1);
 terminal=true;
 now+=31*60000;
 await fixture.restart();
 assert.equal(fixture.job(0).status,'blocked','mismatched source cannot confirm a publication');
 sourceMatches=true;
 now+=31*60000;
 await fixture.restart();
 const restored=fixture.job(0);
 assert.equal(restored.status,'committed_unverified');
 assert.equal(restored.progress.commitSha,commitSha);
 assert.equal(restored.progress.prUrl,prUrl);
 assert.equal(restored.progress.browserPassed===true,false);
 assert.equal(fixture.memory.has('job-quant-index'),false);
 assert.equal((await fixture.claim('501')).lease.jobId,'SECOND');
});

test('an interrupted run retries only after GitHub confirms both its pull request and branch are absent',async t=>{
 let now=Date.now(),branchExists=true,readFails=false;
 t.mock.method(Date,'now',()=>now);
 const fixture=continuityRunnerFixture(t,[continuityJob('FIRST')],{GITHUB_TOKEN:'synthetic-read-token'});
 const first=(await fixture.claim('500')).lease,branch='robot/ticket-0-FIRST/500';
 fixture.memory.set('engine-review:'+first.key,{leaseId:first.leaseId,baseSha:'b'.repeat(40),hashes:{'index.html':'a'.repeat(64)}});
 await fixture.send('/runner/event','500',{key:first.key,leaseId:first.leaseId,step:{phase:'publication_started',attempt:1}});
 t.mock.method(globalThis,'fetch',async input=>{
  const url=new URL(input);
  if(url.pathname.endsWith('/attempts/1'))return Response.json({
   id:500,run_attempt:1,status:'completed',head_branch:'main',path:'.github/workflows/moltnook-repository-engine.yml'
  });
  if(url.pathname.endsWith('/pulls'))return Response.json([]);
  if(url.pathname.endsWith('/git/matching-refs/heads/'+branch)){
   if(readFails)return new Response(null,{status:404});
   return Response.json(branchExists?[{ref:'refs/heads/'+branch}]:[]);
  }
  throw Error('Unexpected GitHub path '+url.pathname);
 });
 now=first.leaseUntil+1;
 await fixture.restart();
 assert.equal(fixture.job(0).progress.blocker,'publication_reconciliation_required');
 assert.equal((await fixture.claim('501')).lease,null);
 branchExists=false;readFails=true;now+=31*60000;
 await fixture.restart();
 assert.equal((await fixture.claim('502')).lease,null);
 readFails=false;now+=31*60000;
 await fixture.restart();
 assert.equal(fixture.job(0).progress.blocker,'');
 assert.equal((await fixture.claim('503')).lease.jobId,'FIRST');
});

test('a lost ticket projection restores a signed owner hold without replaying the job',async t=>{
 let conflict=false,now=Date.now();
 t.mock.method(Date,'now',()=>now);
 const firstJob=continuityJob('FIRST'),sibling=continuityJob('SECOND','www-infinity4/Moltnook');
 const fixture=continuityRunnerFixture(t,[firstJob],{},(sql,sqlite)=>{
  if(!conflict||!sql.startsWith('UPDATE work_tickets SET context_json=?,status=?'))return;
  conflict=false;
  const row=sqlite.prepare("SELECT context_json FROM work_tickets WHERE id='ticket-0'").get();
  const context=JSON.parse(row.context_json);
  context.color_jobs[1].title='Concurrent sibling update';
  sqlite.prepare("UPDATE work_tickets SET context_json=? WHERE id='ticket-0'").run(JSON.stringify(context));
 });
 fixture.setGraph(0,[firstJob,sibling]);
 const first=(await fixture.claim('500')).lease;
 conflict=true;
 assert.equal((await fixture.send('/runner/result','500',{key:first.key,leaseId:first.leaseId,
  status:'blocked',message:'owner_authorization_required'})).status,200);
 now+=41*60000;
 const next=(await fixture.claim('501')).lease;
 assert.equal(next.jobId,'SECOND');
 assert.equal(next.job.title,'Concurrent sibling update');
 await fixture.restart();
 assert.equal(fixture.job(0).progress.summary,'owner_authorization_required');
 assert.equal((await fixture.claim('502')).lease,null);
});

test('deferred technical recovery cannot change a revision with an unresolved publication',async t=>{
 const job={...continuityJob('FIRST'),instructions:'Repair the repository paths app.js and index.html.'};
 const fixture=continuityRunnerFixture(t,[job]);
 const first=(await fixture.claim('500')).lease;
 fixture.memory.set('engine-review:'+first.key,{leaseId:first.leaseId,baseSha:'b'.repeat(40),hashes:{'index.html':'a'.repeat(64)}});
 await fixture.send('/runner/event','500',{key:first.key,leaseId:first.leaseId,step:{phase:'publication_started',attempt:1}});
 await fixture.send('/runner/result','500',{key:first.key,leaseId:first.leaseId,status:'blocked',message:'Repository source path changed'});
 let calls=0;
 t.mock.method(globalThis,'fetch',async()=>{calls++;return new Response(null,{status:500});});
 await fixture.deferred();
 assert.equal(calls,0);
 assert.equal(fixture.job(0).instructions,job.instructions);
});

test('dispatch and signed claim both wait for a verified dependency, then continue the next job',async t=>{
 const fixture=continuityRunnerFixture(t,[continuityJob('FIRST')]);
 const parent={...continuityJob('FIRST'),status:'committed_unverified'};
 const child={...continuityJob('SECOND'),dependencies:['FIRST']};
 fixture.setGraph(0,[parent,child]);
 assert.deepEqual(await fixture.dispatchTo('SECOND'),{
  ok:true,status:'job_not_dispatchable',reason:'dependency_pending',ticketId:'ticket-0',jobId:'SECOND'
 });
 assert.equal((await fixture.claim('500')).lease,null);
 fixture.setGraph(0,[{...parent,status:'merged_verified'},child]);
 assert.equal((await fixture.dispatchTo('SECOND')).status,'queued_for_runner');
 assert.equal((await fixture.claim('501')).lease.jobId,'SECOND');
});

test('GPT Purple cannot approve absent tests and immutable patch evidence',async()=>{
 const memory=new Map([['key',{key:'key',leaseId:'lease',runId:'42',engine:true,leaseUntil:Date.now()+60000,job:{instructions:'Build'}}]]);
 let messages;
 const clock=new BrainClock({storage:{get:async k=>memory.get(k),put:async(k,v)=>memory.set(k,v)}},{WRITER_AI:{run:async(model,input)=>{messages=input.messages;return {response:JSON.stringify({decision:'approve',reason:'looks good'})};}}});
 const pins=[{sourcePath:'index.html',selector:'#buy',existingLabel:'Buy Item',existingHref:'/item',sourceEvidence:true,ownerSpecified:false}];
 const request=new Request('https://clock/runner/arbitrate',{method:'POST',body:JSON.stringify({runId:'42',runnerRepository:'www-infinity4/Moltnook',key:'key',leaseId:'lease',evidence:{tests:{passed:false},review:{approved:true},baseSha:'a'.repeat(40),patched:{'index.html':'hello'},source:{'index.html':'<a id="buy" href="/item">Buy Item</a>'},pinnedControls:pins}})});
 await assert.rejects(clock.runner(request),/arbitration_evidence_required/);assert.equal(memory.has('engine-review:key'),false);
 assert.match(messages[0].content,/preserves an existing, verified button label/);
 assert.match(messages[0].content,/Reject invented or changed text/);
 assert.deepEqual(JSON.parse(messages[1].content).evidence.pinnedControls,pins);
});


test('capability and private preview publish without a repair lease and preserve verification boundaries',async()=>{
 const memory=new Map(),oldFetch=globalThis.fetch,objects=new Map();
 const bucket={head:async k=>objects.has(k)?{}:null,put:async(k,v)=>objects.set(k,v),get:async k=>({arrayBuffer:async()=>objects.get(k).buffer})};
 const clock=new BrainClock({storage:{get:async k=>memory.get(k),put:async(k,v)=>memory.set(k,v),delete:async k=>memory.delete(k)}},{EVIDENCE:bucket});
 const request=(step,body)=>new Request('https://clock/runner/'+step,{method:'POST',body:JSON.stringify({runId:'42',runnerRepository:'www-infinity4/QuantaPhi',...body})});
 const preview={repository:'www-infinity4/QuantaPhi',baseSha:'a'.repeat(40),commitSha:'b'.repeat(40),paths:['robot-directions.js'],summary:'Clear draft',status:'deployed_verified',before:'data:image/jpeg;base64,/9j/AA==',after:'data:image/jpeg;base64,/9j/AA=='};
 try{
  const capability=(await (await clock.runner(request('capability',{runnerRepository:'www-infinity4/Moltnook',status:'credential_missing'}))).json());
  assert.equal(capability.ok,true);
  assert.equal(capability.sourceWindowsV2,true);
  assert.equal(capability.arbitrationDigestValidation,true);
  assert.equal(memory.get('engine-capability').status,'credential_missing');
  globalThis.fetch=async(url,options)=>{assert.ok(url.endsWith(preview.commitSha));assert.equal(options.headers.Authorization,'Bearer fixture-token');return Response.json({parents:[{sha:preview.baseSha}],commit:{author:{name:'infinity-brain[bot]'},message:'Repair ticket/TASK-1 after GPT review and tests'},files:[{filename:'robot-directions.js'}]});};
  const result=await (await clock.runner(request('preview',{preview,verificationToken:'fixture-token'}))).json();
  assert.equal(result.status,'source_preview');assert.equal(memory.get('previews').length,1);assert.ok(!JSON.stringify([...memory.values()]).includes('fixture-token'));
  await assert.rejects(clock.runner(request('preview',{preview:{...preview,repository:'www-infinity4/Other'}})),/preview_repository_identity_mismatch/);
 }finally{globalThis.fetch=oldFetch}
});

test('authenticated source handoff accepts files above the old 160 KB ceiling',async()=>{
 const body=JSON.stringify({evidence:{source:{'worker.js':'a'.repeat(180000),'tests.mjs':'b'.repeat(180000)}}});
 for(const stage of ['build','engine-review','arbitrate'])assert.equal(await readRunnerBody(new Request('https://clock.internal/runner/'+stage,{method:'POST',body}),'/runner/'+stage),body);
});
test('routine messages and source handoffs retain separate byte ceilings',async()=>{
 await assert.rejects(readRunnerBody(new Request('https://clock.internal/runner/event',{method:'POST',body:'é'.repeat(80001)}),'/runner/event'),e=>e.status===413);
 await assert.rejects(readRunnerBody(new Request('https://clock.internal/runner/build',{method:'POST',body:'a'.repeat(3*1024*1024+1)}),'/runner/build'),e=>e.status===413);
 await assert.rejects(readRunnerBody(new Request('https://clock.internal/runner/build',{method:'POST',headers:{'Content-Length':String(3*1024*1024+1)},body:'small'}),'/runner/build'),e=>e.status===413);
});
test('oversized streamed handoff is cancelled without reading the remainder',async()=>{
 let cancelled=false;
 const stream=new ReadableStream({start(c){c.enqueue(new Uint8Array(3*1024*1024+1));},cancel(){cancelled=true;}});
 await assert.rejects(readRunnerBody({headers:new Headers(),body:stream},'/runner/build'),e=>e.status===413);
 assert.equal(cancelled,true);
});

test('wallet-owner sessions require an existing verified payout owner, expire, and never persist bearer secrets',async()=>{
 const memory=new Map();
 const storage={get:async key=>memory.get(key),put:async(key,value)=>memory.set(key,value),delete:async key=>memory.delete(key)};
 const clock=new BrainClock({storage},{});
 const create=userId=>clock.fetch(new Request('https://clock.internal/owner/session-create',{method:'POST',body:JSON.stringify({userId})}));
 assert.equal((await create('owner')).status,404,'first random wallet cannot claim ownership');
 memory.set('bot-work-recipient',{userId:'owner',username:'fixture-owner'});
 assert.equal((await create('visitor')).status,404,'different wallet must remain locked out');
 const response=await create('owner');
 assert.equal(response.status,200);
 const {token,expiresAt}=await response.json();
 assert.match(token,/^rb_[a-f0-9]{64}$/);
 assert.ok(expiresAt>Date.now());
 assert.ok(!JSON.stringify([...memory]).includes(token),'raw wallet or Brain credentials may not enter durable storage');
 const check=t=>clock.fetch(new Request('https://clock.internal/owner/session-check',{method:'POST',body:JSON.stringify({token:t})}));
 assert.equal((await check(token)).status,200);
 assert.equal((await check('rb_'+'0'.repeat(64))).status,404);
 const key=memory.get('brain-owner-session-index')[0].key;
 memory.set(key,{...memory.get(key),expiresAt:Date.now()-1});
 assert.equal((await check(token)).status,404,'expired sessions must be rejected');
 // Revoking the wallet binding also revokes still-unexpired sessions.
 memory.set(key,{userId:'owner',expiresAt:Date.now()+60000});
 memory.set('bot-work-recipient',{userId:'different'});
 assert.equal((await check(token)).status,404);
});

test('the public Brain route never authorizes by displayed wallet balances or account names',()=>{
 assert.match(source,/BOT_WALLET\.fetch\('https:\/\/wallet\.internal\/v1\/wallet\/identity'/);
 assert.match(source,/recipient\.userId!==body\.userId/);
 assert.match(source,/await ownerAuthorized\(env,token\)/);
 assert.match(source,/if\(origin&&!origins\.has\(origin\)\)/);
});

test('Brain owner sign-in uses verified identity while balances are unavailable and keeps the existing owner binding',async()=>{
 const memory=new Map([['bot-work-recipient',{userId:'original-owner'}]]);
 const clock=new BrainClock({storage:testStorage(memory)},{});
 const token='sq_'+'a'.repeat(40),paths=[];let userId='original-owner',status=200;
 const env={CLOCK:{idFromName:()=>1,get:()=>({fetch:(url,options)=>clock.fetch(new Request(url,options))})},BOT_WALLET:{fetch:async(url,options)=>{
  paths.push(url);assert.equal(options.headers.Authorization,'Bearer '+token);
  if(!url.endsWith('/identity'))return Response.json({error:'D1 daily read limit'},{status:500});
  return Response.json(status===200?{ok:true,user:{id:userId}}:{error:'unavailable'},{status});
 }}};
 const request=(origin='https://quantaphi.org')=>new Request('https://brain.test/owner/session',{
  method:'POST',headers:{Origin:origin,Authorization:'Bearer '+token}});
 const response=await brainWorker.fetch(request(),env);
 assert.equal(response.status,200);assert.match((await response.json()).token,/^rb_[a-f0-9]{64}$/);
 assert.deepEqual(paths,['https://wallet.internal/v1/wallet/identity']);
 userId='another-wallet';assert.equal((await brainWorker.fetch(request(),env)).status,404);
 assert.equal(memory.get('bot-work-recipient').userId,'original-owner');
 status=401;assert.equal((await brainWorker.fetch(request(),env)).status,404);
 status=503;const down=await brainWorker.fetch(request(),env);assert.equal(down.status,503);
 assert.equal((await down.json()).error,'wallet_service_unreachable');
 assert.equal((await brainWorker.fetch(request('https://evil.test'),env)).status,404);
 assert.equal(memory.get('bot-work-recipient').userId,'original-owner');
 assert.ok(!JSON.stringify([...memory]).includes(token));
});

test('verified Brain tickets share the writer owner partition instead of an anonymous browser key',async()=>{
 const ownerHash='a'.repeat(64),otherHash='b'.repeat(64),rows=[];
 const db={prepare(sql){return{bind(...params){return{
  async first(){
   if(sql.includes("$.request_fingerprint"))return rows.find(r=>r.owner_hash===params[0]&&r.repository===params[1]&&JSON.parse(r.context_json).request_fingerprint===params[2])||null;
   if(sql.includes("json_extract(context_json"))return rows.find(r=>r.owner_hash===params[0]&&JSON.parse(r.context_json).submission_id===params[1])||null;
   return rows.find(r=>r.id===params[0]&&r.owner_hash===params[1])||null;
  },
  async all(){return {results:rows.filter(r=>r.owner_hash===params[0])}},
  async run(){
   if(sql.startsWith('INSERT')){
    const [id,owner_hash,handoff_hash,source_app,source_url,repository,title,request,storyboard,context_json,status,created_at,updated_at,handoff_expires_at]=params;
    rows.push({id,owner_hash,handoff_hash,source_app,source_url,repository,title,request,storyboard,context_json,
     status,claimed_by:'',created_at,updated_at,handoff_expires_at,result_summary:'',result_url:''});
   }else if(sql.startsWith('UPDATE')){
    const [context_json,storyboard,status,updated_at,repository,id,owner_hash,oldContext]=params;
    const row=rows.find(r=>r.id===id&&r.owner_hash===owner_hash&&r.context_json===oldContext);
    if(!row)return {meta:{changes:0}};
    Object.assign(row,{context_json,storyboard,status,updated_at,repository});
   }
   return {meta:{changes:1}};
  }
 }}}}};
 const env={WORK_DB:db,WRITER_OWNER_HASH:ownerHash},request='Repair my existing image button';
 const context={kind:'robot-directions',submission_id:'fixed-request-1'};
 const created=await ownerTickets(env,'/work/tickets/create',{title:'Fix image',request,context});
 assert.equal(created.status,200);
 assert.equal(rows[0].owner_hash,ownerHash,'writer SELECT owner_hash partition must match');
 assert.equal(rows[0].status,'draft','new tickets cannot run before jobs are ready');
 assert.equal(JSON.stringify(rows).includes('sq_'),false);
 const id=created.result.ticket.id;
 const jobs=[{id:'TASK-1',repository:'www-infinity4/QuantaPhi',instructions:request,status:'queued'}];
 const updated=await ownerTickets(env,'/work/tickets/update',{id,status:'ready',storyboard:'checked',context:{...context,color_jobs:jobs}});
 assert.equal(updated.status,200);
 assert.equal(rows[0].status,'ready');
 assert.equal(updated.result.ticket.context.color_jobs[0].repository,'www-infinity4/QuantaPhi');
 const deduped=await ownerTickets(env,'/work/tickets/create',{title:'duplicate',request,context});
 assert.equal(deduped.result.deduplicated,true);
 const repeat=await ownerTickets(env,'/work/tickets/create',{request:'Repair   my existing image button',context:{kind:'robot-directions',submission_id:'new-transport-id'}});
 assert.equal(repeat.result.ticket.id,id);assert.equal(repeat.result.deduplicated,true);
 assert.equal(rows.length,1);
 const visible=await ownerTickets(env,'/work/tickets/list',{});
 assert.equal(visible.result.notificationScope,env.WRITER_OWNER_HASH);
 assert.equal(visible.result.tickets.length,1);
 assert.equal((await ownerTickets({...env,WRITER_OWNER_HASH:otherHash},'/work/tickets/list',{})).result.tickets.length,0);
 const forbidden=await ownerTickets(env,'/work/tickets/update',{id,status:'ready',context:{...context,color_jobs:[{id:'TASK-1',repository:'other/private',instructions:'wrong'}]}});
 assert.equal(forbidden.status,400);
});

test('the owner ticket router is authentication gated and the browser never generates a separate owner key',async()=>{
 const worker=await fs.readFile(new URL('../workers/infinity-brain-clock/worker.js',import.meta.url),'utf8');
 const client=await fs.readFile(new URL('../robot-directions.js',import.meta.url),'utf8');
 assert.match(worker,/if\(!await ownerAuthorized\(env,token\)\)return output\(request,\{ok:false,error:'owner_authorization_required'\},404\)/);
 assert.match(worker,/await ownerTickets\(env,path,body\)/);
 assert.match(client,/API='https:\/\/infinity-brain-clock\.marvaseater\.workers\.dev'/);
 assert.match(client,/delete payload\.owner_token/);
 assert.doesNotMatch(client,/ownerToken=crypto\.randomUUID\(\)/,'Brain must not create new anonymous identities');
 assert.match(client,/const d=await post\('\/v1\/tickets\/list',\{\}\)/);
});

test('untouched queued work advances ahead of an earlier blocked job, and owner selection is honored',async()=>{
 const memory=new Map(),jobs=[{id:'TASK-1',repository:'www-infinity4/QuantaPhi',instructions:'Old repair',status:'blocked',dependencies:[]},{id:'TASK-2',repository:'www-infinity4/QuantaPhi',instructions:'New repair',status:'queued',dependencies:[]}];
 const storage=testStorage(memory);
 const env={WRITER_OWNER_HASH:'synthetic-owner',WORK_DB:{prepare:()=>({bind(){return this},all:async()=>({results:[{id:'ticket',request:'Fix my cards',context_json:JSON.stringify({color_jobs:jobs})}]}),run:async()=>({meta:{changes:1}})})}};
 const clock=new BrainClock({storage},env),request=()=>new Request('https://clock/runner/claim',{method:'POST',body:JSON.stringify({runId:'42',runnerRepository:'www-infinity4/Moltnook'})});
 const first=await(await clock.runner(request())).json();assert.equal(first.lease.jobId,'TASK-2');
 memory.clear();memory.set('requested-next-job',{ticketId:'ticket',jobId:'TASK-1'});const next=await(await clock.runner(request())).json();assert.equal(next.lease.jobId,'TASK-1');assert.equal(memory.has('requested-next-job'),false);
});


test('source inspection cannot overwrite a runner result arriving during the review',async()=>{
 const originalFetch=globalThis.fetch,memory=new Map();let writes=0;
 const job={id:'TASK-1',repository:'www-infinity4/QuantaPhi',instructions:'Repair the player',acceptance:['Player works'],status:'queued'};
 const initial=JSON.stringify({kind:'robot-directions',color_jobs:[job]});
 const result={...job,status:'blocked',progress:{attemptedAt:new Date().toISOString(),runUrl:'https://github.com/www-infinity4/Moltnook/actions/runs/1234',summary:'Deployment credential missing',blocker:'blocked'}};
 const fresh=JSON.stringify({kind:'robot-directions',color_jobs:[result]});
 const db={prepare:()=>({bind(){return this},all:async()=>({results:[{id:'IW-race',context_json:initial,request:'Repair the player'}]}),first:async()=>({context_json:fresh}),run:async()=>{writes++;return {success:true}}})};
 const storage={get:async k=>memory.get(k),put:async(k,v)=>memory.set(k,v),getAlarm:async()=>null,setAlarm:async()=>{}};
 globalThis.fetch=async()=>new Response('source evidence');
 try{
  const clock=new BrainClock({storage},{WORK_DB:db,MODELS:{plan:async()=>{throw Error('quota')},review:async()=>({model:'fixture',review:{approved:false,summary:'Static source cannot prove execution',next:'Wait for runner'}})}});
  await clock.alarm();
  assert.equal(writes,0,'Source observer must preserve actual runner blocker and run link');
  assert.ok([...memory.keys()].some(k=>k.startsWith('receipt:')),'Read-only inspection receipt is still retained');
 }finally{globalThis.fetch=originalFetch}
});


test('shared conversation endpoint rejects unverified callers before reading or writing memory',async()=>{
 let touched=false;
 const env={WORK_DB:{prepare(){touched=true;throw Error('must not access memory')}},WRITER_OWNER_HASH:'a'.repeat(64)};
 const response=await brainWorker.fetch(new Request('https://clock.example/owner/conversation',{method:'POST',headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},body:'{}'}),env);
 assert.equal(response.status,404);assert.equal(touched,false);
});


test('pairing is single-use, time-limited and remains bound to the verified owner',async()=>{
 const memory=new Map([['bot-work-recipient',{userId:'owner-one'}]]);let txQueue=Promise.resolve();
 const storage={get:async k=>memory.get(k),put:async(k,v)=>memory.set(k,v),delete:async k=>memory.delete(k)};
 storage.transaction=fn=>{const task=txQueue.then(()=>fn(storage));txQueue=task.catch(()=>{});return task;};
 const clock=new BrainClock({storage},{});
 const send=(route,body={})=>clock.fetch(new Request('https://clock.internal/owner/'+route,{method:'POST',body:JSON.stringify(body)}));
 const created=await (await send('pair-create')).json();assert.match(created.code,/^[a-f0-9]{64}$/);
 const attempts=await Promise.all([send('pair-redeem',{code:created.code}),send('pair-redeem',{code:created.code})]);
 assert.deepEqual(attempts.map(r=>r.status).sort(),[200,404]);
 const device=await attempts.find(r=>r.ok).json();assert.match(device.token,/^rd_/);
 assert.equal((await send('session-check',{token:device.token})).status,200);
 memory.set('bot-work-recipient',{userId:'other-owner'});
 assert.equal((await send('session-check',{token:device.token})).status,404);
 const expired=await (await send('pair-create')).json();
 const key=memory.get('brain-pair-latest');memory.set(key,{...memory.get(key),expiresAt:Date.now()-1});
 assert.equal((await send('pair-redeem',{code:expired.code})).status,404);
});

test('shared phone HTTP bridge separates owner commands from device delivery and receipts',async()=>{
 const token='owner-phone-test-credential';
 const ownerHash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('');
 const map=new Map(),storage={get:async k=>structuredClone(map.get(k)),put:async(k,v)=>map.set(k,structuredClone(v)),delete:async k=>map.delete(k)};
 const clock=new BrainClock({storage,blockConcurrencyWhile:fn=>fn()},{});
 const env={WRITER_OWNER_HASH:ownerHash,CLOCK:{idFromName:()=>0,get:()=>({fetch:(url,init)=>clock.fetch(new Request(url,init))})}};
 const send=(op,body={},credential='')=>brainWorker.fetch(new Request('https://brain/tools/phone/'+op,{method:'POST',headers:{Origin:'https://quantaphi.org',...(credential?{Authorization:'Bearer '+credential}:{})},body:JSON.stringify(body)}),env);
 const generation=crypto.randomUUID();
 assert.equal((await send('open',{generation})).status,401);
 const opened=await (await send('open',{generation},token)).json();
 assert.equal(opened.ok,true);
 const id=crypto.randomUUID();
 assert.equal((await send('command',{sessionId:opened.sessionId,id,action:'read'},token)).status,200);
 assert.equal((await send('next',{generation},token)).status,401);
 const delivered=await (await send('next',{generation},opened.deviceToken)).json();
 assert.equal(delivered.command.id,id);
 assert.equal((await send('command',{sessionId:opened.sessionId,id:crypto.randomUUID(),action:'read'},opened.deviceToken)).status,401);
 assert.equal((await send('result',{generation,receipt:{id,ok:true,result:{nodes:[],untrusted:true}}},opened.deviceToken)).status,200);
 const reported=await (await send('status',{},token)).json();
 assert.equal(reported.receipt.id,id);assert.equal(reported.deviceToken,undefined);
 assert.equal((await send('close',{sessionId:opened.sessionId},token)).status,200);
 assert.equal((await send('next',{generation},opened.deviceToken)).status,409);
});

test('reconciliation restores final receipts, releases stale Working, preserves active leases and CAS conflicts',async()=>{
 const repo='www-infinity4/QuantaPhi',now=Date.now(),memory=new Map();
 const jobs=['committed','deployed','stale','active','partial'].map(id=>({id,repository:repo,instructions:id,status:'working',progress:{attemptedAt:new Date(now-3600000).toISOString()}}));
 const original=JSON.stringify({color_jobs:jobs});let saved;
 for(const job of jobs){
  const revision=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify({instructions:job.instructions,acceptance:job.acceptance,repository:repo})))).toString('hex');
  memory.set('writer:ticket:'+job.id+':'+revision,job.id==='active'?{leaseUntil:now+60000}:job.id==='partial'?{leaseUntil:0,commitSha:'c'.repeat(40)}:job.id==='stale'?{leaseUntil:0}:{status:job.id==='committed'?'committed_unverified':'deployed_verified',testsPassed:true,commitSha:'a'.repeat(40)});
 }
 let conflict=false;
 const db={prepare(sql){return{bind(...params){return{all:async()=>({results:[{id:'ticket',context_json:original}]}),run:async()=>{assert.equal(params[4],'owner');assert.equal(params[5],original);if(conflict)return {meta:{changes:0}};saved=JSON.parse(params[0]);return {meta:{changes:1}}}}}}}};
 const clock=new BrainClock({storage:{get:async k=>memory.get(k),put:async(k,v)=>memory.set(k,v)}},{WORK_DB:db,WRITER_OWNER_HASH:'owner'});
 assert.deepEqual(await clock.reconcilePendingWork(),{recovered:2,stale:2,conflicts:0});
 assert.deepEqual(saved.color_jobs.map(j=>j.status),['committed_unverified','complete','blocked','working','blocked']);
 assert.equal(saved.color_jobs[2].progress.blocker,'runner_lease_expired');
 assert.equal(saved.color_jobs[4].progress.blocker,'commit_verification_required');
 conflict=true;assert.deepEqual(await clock.reconcilePendingWork(),{recovered:0,stale:0,conflicts:1});
});

test('claim skips a committed receipt even when D1 still says queued',async()=>{
 const memory=new Map(),repo='www-infinity4/QuantaPhi',job={id:'TASK-1',repository:repo,instructions:'Done source',status:'queued'};
 const revision=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify({instructions:job.instructions,acceptance:job.acceptance,repository:repo})))).toString('hex');
 memory.set('writer:ticket:TASK-1:'+revision,{status:'committed_unverified',commitSha:'a'.repeat(40),leaseUntil:0,retryAt:0});
 const clock=new BrainClock({storage:{get:async k=>memory.get(k),put:async(k,v)=>memory.set(k,v)}},{WRITER_OWNER_HASH:'synthetic-owner',WORK_DB:{prepare:()=>({bind(){return this},all:async()=>({results:[{id:'ticket',context_json:JSON.stringify({color_jobs:[job]})}]})})}});
 const result=await (await clock.runner(new Request('https://clock/runner/claim',{method:'POST',body:JSON.stringify({runId:'42',runnerRepository:'www-infinity4/Moltnook'})}))).json();
 assert.equal(result.lease,null);
});

test('SQLite insertion atomically deduplicates the same fingerprint within owner and repository',async()=>{
 const {execFileSync}=await import('node:child_process');
 const worker=await fs.readFile(new URL('../workers/infinity-brain-clock/worker.js',import.meta.url),'utf8');
 const sql=worker.match(/const sql="(INSERT INTO work_tickets[^\n]+)";/)[1];
 const program=`import sqlite3,json,sys
sql=sys.argv[1]
c=sqlite3.connect(':memory:')
columns=sql.split('(',1)[1].split(')',1)[0]
c.execute('CREATE TABLE work_tickets ('+columns+')')
def insert(id,owner,repo):
 context=json.dumps({'request_fingerprint':'fingerprint'})
 p=[id,owner,'handoff','brain','https://example.com',repo,'title','request','',context,'draft',1,1,2,owner,repo,'fingerprint']
 c.execute(sql,p)
insert('first','owner','repo')
insert('second','owner','repo')
insert('other-owner','other','repo')
insert('other-repo','owner','repo2')
assert c.execute('SELECT COUNT(*) FROM work_tickets').fetchone()[0]==3
assert c.execute('SELECT id FROM work_tickets WHERE owner_hash=? AND repository=?',('owner','repo')).fetchone()[0]=='first'
`;
 execFileSync('python3',['-c',program,sql],{stdio:'pipe'});
});

test('reconciliation corrects aggregate-only Working drift without changing child evidence',async()=>{
 const jobs=[{id:'TASK-1',repository:'www-infinity4/QuantaPhi',instructions:'repair',status:'blocked'},{id:'TASK-2',repository:'www-infinity4/QuantaPhi',instructions:'verify',status:'queued',dependencies:['TASK-1']}];
 const original=JSON.stringify({color_jobs:jobs});let written;
 const clock=new BrainClock({storage:{get:async()=>undefined,put:async()=>{}}},{WRITER_OWNER_HASH:'owner',WORK_DB:{prepare:()=>({bind(...params){return {all:async()=>({results:[{id:'ticket',status:'working',context_json:original}]}),run:async()=>{written=params;return {meta:{changes:1}}}}}})}});
 await clock.reconcilePendingWork();
 assert.equal(written[1],'blocked');assert.deepEqual(JSON.parse(written[0]).color_jobs,jobs);
});


test('real BrainClock runner skips the stale blocked Quant AI job and claims the next approved work',async()=>{
 const now=Date.now(),old={id:'IW-20261013-C86DFEA8',created_at:now-4*86400000,request:'Quant AI production crew'};
 const modern={id:'IW-ACTIONABLE',created_at:now-86400000,request:'Fix copy button'};
 old.context_json=JSON.stringify({kind:'robot-directions',color_jobs:[{id:'TASK-4',repository:'www-infinity4/QuantaPhi',status:'blocked',queue_priority:95,instructions:'Quant AI presentation export',progress:{summary:'Reader blocker: owner_input_required: Owner must specify exact files, exported signatures and full JSON schema.'}}]});
 modern.context_json=JSON.stringify({kind:'robot-directions',color_jobs:[{id:'TASK-1',repository:'www-infinity4/QuantaPhi',status:'queued',queue_priority:10,instructions:'Fix the verified chat copy button',dependencies:[]}]});
 const memory=new Map();const deleted=[];
 const clock=new BrainClock({storage:testStorage(memory,{delete:async k=>{deleted.push(k);memory.delete(k)}})},{WRITER_OWNER_HASH:'owner',WORK_DB:{
  prepare(sql){return{bind(...args){this.args=args;return this},all:async()=>({results:[old,modern]}),
   first:async()=>null,run:async()=>({meta:{changes:1}})}}
 }});
 const response=await clock.runner(new Request('https://brain.internal/runner/claim',{
  method:'POST',body:JSON.stringify({runId:'101',runnerRepository:'www-infinity4/Moltnook'})}));
 assert.equal(response.status,200);
 const result=await response.json();assert.equal(result.lease.ticketId,'IW-ACTIONABLE');
 assert.equal(result.lease.jobId,'TASK-1');
 const selector=memory.get('writer-queue-selector');
 assert.equal(selector.deferred[0].ticketId,'IW-20261013-C86DFEA8');
 assert.equal(selector.deferred[0].reason,'owner_decision_required');
 assert.equal(deleted.length,0);
 assert.match(old.context_json,/owner_input_required/,'never delete the legacy blocker');
});
test('real BrainClock honors explicit owner selection for aged but eligible work outside top-100 scan',async()=>{
 const now=Date.now(),stale={id:'OLD-OWNER-APPROVED',created_at:now-28*86400000,request:'Old explicit user task'};
 stale.context_json=JSON.stringify({kind:'robot-directions',color_jobs:[{id:'TASK-9',repository:'www-infinity4/Moltnook',status:'queued',queue_priority:0,instructions:'Implement safe local UI source change',dependencies:[]}]});
 const memory=new Map([['requested-next-job',{ticketId:stale.id,jobId:'TASK-9'}]]);
 const deleted=[];
 const clock=new BrainClock({storage:testStorage(memory,{delete:async k=>{deleted.push(k);memory.delete(k)}})},{WRITER_OWNER_HASH:'owner',WORK_DB:{
  prepare(sql){return{bind(...args){this.args=args;return this},all:async()=>({results:[]}),
   first:async()=>stale,run:async()=>({meta:{changes:1}})}}
 }});
 const response=await clock.runner(new Request('https://brain.internal/runner/claim',{
  method:'POST',body:JSON.stringify({runId:'102',runnerRepository:'www-infinity4/Moltnook'})}));
 const result=await response.json();assert.equal(result.lease.ticketId,stale.id);
 assert.equal(result.lease.jobId,'TASK-9');assert.ok(deleted.includes('requested-next-job'));
 assert.equal(memory.get('writer-queue-selector').deferred.length,0);
});


test('BrainClock automatically rescues a blocked Quant AI ticket using pinned technical source evidence',async()=>{
 const oldFetch=globalThis.fetch,now=Date.now(),sha='a'.repeat(40),walletHash='f'.repeat(64);
 const task={id:'TASK-4',status:'blocked',queue_priority:95,repository:'www-infinity4/QuantaPhi',
  instructions:'Inspect cinema-reel-core.js and production/quant-ai-commercial.json for the 44-scene export workflow.',
  dependencies:[],acceptance:['Keep 44 ordered cues and use the real API'],
  progress:{summary:'Reader blocker: owner_input_required: Owner must specify exact exported functions, concrete UI files and full JSON schema from production/quant-ai-commercial.json.'}};
 const context={kind:'robot-directions',color_jobs:[task],owner_approval_receipts:[]};
 let row={id:'IW-20261013-C86DFEA8',status:'blocked',created_at:now-4*86400000,
  request:'Quant AI production crew',context_json:JSON.stringify(context)};
 const manifest={schema:'quant-ai-commercial/v2',cue_schema_path:'production/quant-ai-commercial.schema.json'};
 const assets={
  'cinema-reel-core.js':'root.PhiCinemaTimeline=Object.freeze({seconds,captions,matches,clip,finalizeWebM});',
  'production/quant-ai-commercial.json':JSON.stringify(manifest),
  'production/quant-ai-commercial.schema.json':JSON.stringify({properties:{scenes:{minItems:44,maxItems:44}}})
 };
 const storage=new Map();const readFiles=[];
 globalThis.fetch=async(url,options={})=>{
  const u=String(url);
  assert.equal(options.redirect,'manual');
  if(u.endsWith('/commits/main'))return Response.json({sha});
  const prefix='https://raw.githubusercontent.com/www-infinity4/QuantaPhi/'+sha+'/';
  assert.ok(u.startsWith(prefix),u);
  const path=u.slice(prefix.length);readFiles.push(path);
  return Object.hasOwn(assets,path)?new Response(assets[path]):Response.json({error:'missing'},{status:404});
 };
 const db={prepare(sql){return{bind(...args){this.args=args;return this},
  all:async()=>({results:[{...row}]}),
  first:async()=>({...row}),
  async run(){
   assert.match(sql,/owner_hash=\? AND context_json=\?/);
   assert.equal(this.args[4],walletHash);
   assert.equal(this.args[5],row.context_json);
   row={...row,context_json:this.args[0],status:this.args[1],updated_at:this.args[2]};
   return {meta:{changes:1}};
  }
 }}};
 const clock=new BrainClock({storage:{get:async k=>storage.get(k),put:async(k,v)=>storage.set(k,v),
  delete:async k=>storage.delete(k)}},{WORK_DB:db,WRITER_OWNER_HASH:walletHash});
 try{
  const receipt=await clock.recoverDeferredWork();
  assert.equal(receipt.state,'requeued_for_verified_source_build');
  assert.equal(receipt.ticketId,row.id);
  assert.deepEqual([...readFiles].sort(),Object.keys(assets).sort());
  const next=JSON.parse(row.context_json);
  assert.equal(next.color_jobs[0].status,'queued');
  assert.equal(next.color_jobs[0].queue_priority,0);
  assert.equal(next.color_jobs[0].acceptance[0],task.acceptance[0]);
  assert.equal(next.owner_approval_receipts.length,0);
  assert.equal(next.color_jobs[0].progress.deferredRecovery.requeueCount,1);
  assert.match(next.color_jobs[0].instructions,/Read-only GitHub commit/);
  assert.match(next.color_jobs[0].progress.deferredRecovery.originalBlocker,/owner_input_required/);
  assert.ok(storage.get('deferred-recovery-status').verifiedPaths.length===3);
  const second=await clock.recoverDeferredWork();
  assert.equal(second.state,'recovery_cooldown');
  assert.equal(next.color_jobs[0].status,'queued');
 }finally{globalThis.fetch=oldFetch;}
});
test('BrainClock deferred recovery never overrides real owner/security refusal',async()=>{
 const now=Date.now(),summary='security_hold: owner_authorization_required for password or wallet permission';
 const ticket={id:'OWNER',status:'blocked',created_at:now-4*86400000,
  context_json:JSON.stringify({kind:'robot-directions',color_jobs:[
   {id:'TASK-1',status:'blocked',repository:'www-infinity4/QuantaPhi',
    instructions:'Review cinema-reel-core.js and production/quant-ai-commercial.json',progress:{summary}}]})};
 let writes=0,reads=0;const storage=new Map();
 const db={prepare:()=>({bind(){return this},all:async()=>({results:[ticket]}),
   run:async()=>{writes++;throw Error('forbidden write')},
   first:async()=>{reads++;throw Error('forbidden owner read')}})};
 const clock=new BrainClock({storage:{get:async k=>storage.get(k),put:async(k,v)=>storage.set(k,v)}},
  {WORK_DB:db,WRITER_OWNER_HASH:'f'.repeat(64)});
 const result=await clock.recoverDeferredWork();
 assert.equal(result.state,'no_due_deferred_technical_work');
 assert.equal(writes,0);assert.equal(reads,0);
});


test('BrainClock accepts explicit token plan, but cannot mint Cloudflare credentials without separate server secret',async()=>{
 const memory=new Map(),storage={get:async k=>memory.get(k),put:async(k,v)=>memory.set(k,v),
  transaction:async fn=>fn({get:async k=>memory.get(k),put:async(k,v)=>memory.set(k,v)})};
 const clock=new BrainClock({storage},{BOT_WORK_SECRET:'x'.repeat(40),WRITER_OWNER_HASH:'f'.repeat(64)});
 const p=await clock.fetch(new Request('https://clock.internal/owner/cloudflare-token-plan',{
  method:'POST',body:JSON.stringify({capability:'workers-script-edit',
   durationHours:24,purpose:'Prepare approved Bubbles site version uploads'})}));
 const plan=await p.json();assert.equal(plan.ok,true);
 assert.equal(plan.managerConfigured,false);
 assert.equal(plan.requiresExplicitOwnerAction,true);
 assert.equal(plan.tokenValueWillBeSentToApp,false);
 const response=await clock.fetch(new Request('https://clock.internal/owner/cloudflare-token-confirm',{
  method:'POST',body:JSON.stringify({requestId:plan.requestId})}));
 const result=await response.json();
 assert.equal(result.ok,false);
 assert.equal(result.error,'cloudflare_token_manager_not_configured');
 assert.equal(memory.get('cloudflare-token-plan:'+plan.requestId).status,'owner_approval_required');
 assert.equal([...memory.keys()].some(k=>k.startsWith('cloudflare-token-vault:')),false);
});
test('public Cloudflare token endpoints reject absent owner sessions before any token lookup',async()=>{
 const tokenEndpoints=['/work/cloudflare/token-plan','/work/cloudflare/token-confirm'];
 let readSecret=0;
 const env={WRITER_OWNER_HASH:'f'.repeat(64),CLOCK:{
  idFromName:()=>{readSecret++;throw Error('No unauthenticated Cloudflare broker calls allowed');}
 }};
 for(const path of tokenEndpoints){
  const response=await brainWorker.fetch(new Request('https://brain.local'+path,{
   method:'POST',body:JSON.stringify({purpose:'Unapproved worker deployment'})}),env);
  assert.equal(response.status,401);
  assert.equal((await response.json()).error,'owner_authorization_required');
 }
 assert.equal(readSecret,0);
});

for(const scenario of ['expired','changed_test','existing_test','unrelated_test','unrelated_pr_head']){
test('signed Pink source verification handles '+scenario.replaceAll('_',' '),async t=>{
 const previousFetch=globalThis.fetch;
 const repo='www-infinity4/QuantaPhi',mergeSha='a'.repeat(40),headSha='c'.repeat(40),sourceSha='b'.repeat(40);
 const url='https://github.com/www-infinity4/Moltnook/actions/runs/200';
 const original={kind:'robot-directions',color_jobs:[
  {id:'TASK-1',agent:'greenbeans',repository:repo,status:'merged_verified',
   progress:{mergeSha,commitSha:sourceSha,testsPassed:true,prUrl:'https://github.com/www-infinity4/QuantaPhi/pull/418'}},
  {id:'TASK-2',agent:'pink-panther',repository:repo,status:'working',dependencies:['TASK-1','TASK-3'],progress:{runUrl:url},
   instructions:'After TASK-1, independently verify the requested work: Fix Bubbles routing.'},
  {id:'TASK-3',agent:'greenbeans',repository:repo,status:'blocked',title:'Repair source-routing',
   instructions:'Diagnose and repair the authenticated source-routing failure preventing the existing owner job TASK-2.'}
 ],technical_handoffs:[{sourceJobId:'TASK-2',repairJobId:'TASK-3',category:'source-routing'}]};
 const review={kind:'source_review_only',primaryId:'TASK-1',repository:repo,
  mergeSha,sourceCommitSha:sourceSha,prNumber:418,
  prUrl:'https://github.com/www-infinity4/QuantaPhi/pull/418',
  repairIds:['TASK-3'],testsPreviouslyPassed:true,
  sourceDeployedVerified:false,mayWrite:false};
 let updated,updatedStatus;
 const db={prepare(sql){
  return {bind(...args){this.args=args;return this;},
   async first(){return {context_json:JSON.stringify(original)};},
   async run(){updated=JSON.parse(this.args[0]);updatedStatus=this.args[1];return {meta:{changes:1}};}};
 }};
 const memory=new Map(),storage=testStorage(memory);
 const job=original.color_jobs[1];
 const revision=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify({
  instructions:job.instructions,acceptance:job.acceptance,repository:repo})))).toString('hex');
 let now=Date.now();
 t.mock.method(Date,'now',()=>now);
 const lease={key:'writer:pink',leaseId:'pink-review-id',runId:'200',engine:true,
  revision,leaseUntil:now+120000,ticketId:'IW-20261016-706B1494',jobId:'TASK-2',
  repository:repo,job:{...original.color_jobs[1],sourceReview:review}};
 memory.set(lease.key,lease);
 const calls=[];
 globalThis.fetch=async input=>{
  const target=String(input);calls.push(target);
  if(target.includes('/pulls/418/files?'))return Response.json([
   {filename:'bubbles-brain-actions.js'},...(scenario==='changed_test'||scenario==='expired'?
    [{filename:'test/bubbles-brain-actions.test.cjs'}]:[])]);
  if(target.endsWith('/contents/test/bubbles-brain-actions.test.cjs?ref='+headSha))
   return new Response(scenario==='unrelated_test'?"fs.readFileSync('wallet.js', 'utf8');":"fs.readFileSync('bubbles-brain-actions.js', 'utf8');");
  if(target.endsWith('/pulls/418'))return Response.json({
   merged:true,merge_commit_sha:mergeSha,
   title:'Robot review: IW-20261016-706B1494/TASK-1',
   head:{sha:scenario==='unrelated_pr_head'?headSha:sourceSha},
   base:{ref:'main',repo:{full_name:repo}}});
  if(target.includes('/branches/main')){
   if(scenario==='expired')now=lease.leaseUntil;
   return Response.json({commit:{sha:headSha}});
  }
  if(target.includes('/compare/'))return Response.json({status:'ahead'});
  throw Error('unexpected Github URL '+target);
 };
 try{
  const clock=new BrainClock({storage},{WORK_DB:db,WRITER_OWNER_HASH:'test-private-owner-hash'});
  const request=step=>new Request('https://clock.internal/runner/'+step,{method:'POST',
   body:JSON.stringify({runId:'200',runnerRepository:'www-infinity4/Moltnook',
    key:lease.key,leaseId:lease.leaseId,status:'source_verified',testsPassed:true,
    reviewedMergeSha:mergeSha,commitSha:headSha,
    testPaths:['test/bubbles-brain-actions.test.cjs'],productionVerified:false})});
  if(['expired','unrelated_test','unrelated_pr_head'].includes(scenario)){
   await assert.rejects(clock.runner(request('result')),
    scenario==='expired'?/writer_lease_rejected/:/source_review_pinned_merge_not_current_or_unrelated_tests/);
   assert.equal(updated,undefined);
   assert.equal(memory.has('source-review-receipt:'+lease.key),false);
   return;
  }
  const completion=await (await clock.runner(request('result'))).json();
  assert.equal(completion.status,'source_verified');
  assert.equal(completion.coinsMinted,false);
  assert.equal(completion.productionVerified,false);
  assert.equal(updated.color_jobs[1].status,'complete');
  assert.equal(updated.color_jobs[1].progress.resultKind,'source_verified');
  assert.equal(updated.color_jobs[2].status,'superseded');
  assert.equal(updated.color_jobs[0].status,'merged_verified');
  assert.equal(updatedStatus,'blocked','whole ticket must not claim deployment');
  assert.equal(memory.get('job-quant-index'),undefined,'review never mints');
  assert.equal(calls.length,['existing_test','changed_test'].includes(scenario)?5:4);
  const readback=await (await clock.runner(request('source-review-receipt'))).json();
  assert.equal(readback.durableReadback,true);
  assert.equal(readback.coinsMinted,false);
  assert.equal(readback.testsPassed,true);
 }finally{globalThis.fetch=previousFetch;}
});
}


test('every Robot Brain color invokes the same real authenticated GPT model with its complete composite and no direct tools',async()=>{
 const lease={key:'key',leaseId:'lease',runId:'42',engine:true,leaseUntil:Date.now()+60000,
  jobId:'TASK-COLOR',repository:'www-infinity4/QuantaPhi',job:{instructions:'Check my work'}};
 const memory=new Map([['key',lease]]);
 const observed=[];
 const clock=new BrainClock({storage:{get:async key=>memory.get(key),put:async(key,value)=>memory.set(key,value)}},{
  WRITER_AI:{run:async(model,input)=>{
   observed.push({model,input});
   return {response:JSON.stringify({finding:'Source review pending',nextAction:'Inspect pinned evidence',
    blockers:[],toolRequests:[]})};
  }}
 });
 const request=(color,extra={})=>new Request('https://clock/runner/color-think',{
  method:'POST',body:JSON.stringify({runId:'42',runnerRepository:'www-infinity4/Moltnook',
   key:'key',leaseId:'lease',color,task:'Inspect source carefully',evidence:{sourceSha:'a'.repeat(40)},...extra})
 });
 const expected={red:['red'],yellow:['yellow'],blue:['blue'],orange:['red','yellow'],
  purple:['purple','blue','red'],green:['green','yellow','blue','pink','red','white'],
  pink:['pink'],white:['white'],black:['black','pink','white']};
 for(const [color,layers]of Object.entries(expected)){
  const r=await clock.runner(request(color));
  assert.equal(r.status,200);
  const body=await r.json();
  assert.equal(body.ok,true);
  assert.equal(body.status,'model_inference_completed');
  assert.equal(body.color,color);
  assert.deepEqual(body.layers,layers);
  assert.equal(body.model,'@cf/openai/gpt-oss-120b');
  assert.equal(body.toolRequestsAreNotExecution,true);
  assert.equal(body.authorizedOperationsPerformed,false);
 }
 assert.equal(observed.length,9,'every color made its own genuine model request');
 for(const call of observed){
  assert.equal(call.model,'@cf/openai/gpt-oss-120b');
  assert.match(call.input.messages[0].content,/shared GPT reasoning core/);
  assert.match(call.input.messages[0].content,/Do not execute tools/);
  assert.match(call.input.messages[0].content,/Do not expose secrets/);
 }
 assert.equal(memory.has('engine-review:key'),false,'color advice cannot become an approval receipt');
 await assert.rejects(clock.runner(request('ultraviolet')),/unknown_color_core/);
 await assert.rejects(clock.runner(request('green',{task:'x'.repeat(3000)})),/color_task_invalid/);
 assert.equal((await clock.runner(request('blue',{leaseId:'wrong'}))).status,409);
 assert.equal(observed.length,9,'invalid or unauthenticated requests never reach GPT');
});


test('signed runner claim defers stale Pink verification when a linked Green repair is complete',async()=>{
 const repo='www-infinity4/QuantaPhi';
 const jobs=[
  {id:'TASK-1',agent:'greenbeans',repository:repo,status:'merged_verified',
   progress:{testsPassed:true,mergeSha:'a'.repeat(40),commitSha:'b'.repeat(40),
    prUrl:'https://github.com/www-infinity4/QuantaPhi/pull/418'}},
  {id:'TASK-2',agent:'pink-panther',repository:repo,status:'blocked',
   dependencies:['TASK-1','TASK-3'],
   instructions:'After TASK-1, independently verify the requested work: Fix Bubbles routing.'},
  {id:'TASK-3',agent:'greenbeans',repository:repo,status:'complete',
   title:'Repair source-routing',
   instructions:'Diagnose and repair the authenticated source-routing failure preventing the existing owner job TASK-2.'}
 ];
 const context={color_jobs:jobs,technical_handoffs:[
  {sourceJobId:'TASK-2',repairJobId:'TASK-3',category:'source-routing'}]};
 let updates=0;
 const ticket={id:'synthetic-owner-job',context_json:JSON.stringify(context),request:'Fix Bubbles routing'};
 const db={prepare:()=>({bind(){return this},all:async()=>({results:[ticket]}),
  run:async()=>{updates++;return{meta:{changes:1}}}})};
 const data=new Map();
 const clock=new BrainClock({storage:{get:async k=>data.get(k),put:async(k,v)=>data.set(k,v)}},{WRITER_OWNER_HASH:'synthetic-owner',WORK_DB:db});
 const result=await (await clock.runner(new Request('https://clock/runner/claim',{
  method:'POST',body:JSON.stringify({runId:'567',runnerRepository:'www-infinity4/Moltnook'})
 }))).json();
 assert.equal(result.ok,true);
 assert.equal(result.lease,null,'do not preclaim Pink while sibling Green repair already finished');
 assert.equal(updates,0,'no D1 ticket change, no Pink completion, no lost completed Green repair');
 assert.equal([...data.keys()].some(k=>k.startsWith('writer:')),false,'no empty lease issued');
});

test('a durable Pink result holds its generated repair while other tickets continue',async t=>{
 const repository='www-infinity4/QuantaPhi',mergeSha='a'.repeat(40),commitSha='b'.repeat(40);
 const primary={...continuityJob('TASK-1'),agent:'greenbeans',status:'merged_verified',
  progress:{testsPassed:true,mergeSha,commitSha,prUrl:'https://github.com/'+repository+'/pull/418'}};
 const pink={...continuityJob('TASK-2'),agent:'pink-panther',dependencies:['TASK-1','TASK-3'],
  instructions:'After TASK-1, independently verify the scoped repair'};
 const repair={...continuityJob('TASK-3'),agent:'greenbeans',title:'Repair source-routing',
  instructions:'Diagnose and repair the authenticated source-routing failure in the owner job'};
 const child={...continuityJob('TASK-4'),dependencies:['TASK-2']};
 const fixture=continuityRunnerFixture(t,[primary,continuityJob('UNRELATED','www-infinity4/Moltnook')]);
 fixture.setGraph(0,[primary,pink,repair,child],{technical_handoffs:[
  {sourceJobId:'TASK-2',repairJobId:'TASK-3',category:'source-routing'}]});
 const source=new TextEncoder().encode(JSON.stringify({instructions:pink.instructions,acceptance:pink.acceptance,repository}));
 const revision=Buffer.from(await crypto.subtle.digest('SHA-256',source)).toString('hex');
 const runUrl='https://github.com/www-infinity4/Moltnook/actions/runs/499';
 fixture.memory.set('writer:ticket-0:TASK-2:'+revision,{status:'source_verified',jobId:pink.id,ticketId:'ticket-0',
  revision,repository,runUrl,when:new Date().toISOString(),leaseUntil:0,
  pinkVerification:{repository,sourceSha:mergeSha,mergeSha,prNumber:418,repairIds:['TASK-3'],testPaths:['test/repair.test.mjs']}});
 assert.equal((await fixture.claim('500')).lease.jobId,'UNRELATED');
 assert.equal(fixture.job(0,2).status,'queued');
 await fixture.restart();
 assert.equal(fixture.job(0,1).status,'complete');
 assert.equal(fixture.job(0,2).status,'superseded');
 assert.equal((await fixture.claim('501')).lease.jobId,'TASK-4');
});


test('GPT review stages evaluate one webhook job independently of another card job',async()=>{
 const job={id:'TASK-2',title:'Webhooks',instructions:'Validate signed webhooks and deduplicate incoming events',acceptance:['webhook verification','deduplication setup'],ownerRequest:'Design physics trading cards for each buyer'};
 const lease={key:'key',leaseId:'lease',runId:'42',engine:true,leaseUntil:Date.now()+60000,jobId:'TASK-2',ticketId:'TICKET',repository:'www-infinity4/QuantaPhi',job};
 const memory=new Map([['key',lease]]),calls=[];
 const clock=new BrainClock({storage:{get:async x=>memory.get(x),put:async(x,v)=>memory.set(x,v)}},{WRITER_AI:{run:async(model,request)=>{calls.push(request.messages);return {response:JSON.stringify({summary:'Scoped webhooks',files:['x.js'],subtasks:[],blockers:[],approved:false,decision:'reject',reason:'reviewed'})};}}});
 for(const name of ['plan','build','engine-review','arbitrate']){
  const result=await clock.runner(new Request('https://clock/runner/'+name,{method:'POST',body:JSON.stringify({runId:'42',runnerRepository:'www-infinity4/Moltnook',key:'key',leaseId:'lease',evidence:{}})}));
  assert.equal(result.status,200);
 }
 assert.equal(calls.length,4);
 for(const pair of calls){
  const payload=JSON.parse(pair[1].content);
  assert.deepEqual(payload.job.acceptance,job.acceptance);
  assert.equal(payload.job.ownerContextRelated,false);
  assert.equal('ownerRequest' in payload.job,false);
  assert.match(pair[0].content,/assigned job is the unit of work/);
 }
 assert.equal(memory.has('engine-review:key'),false);
});

test('automatic submission atomically saves ready jobs and dispatches once across retries',async()=>{
 const {execFileSync}=await import('node:child_process'),os=await import('node:os'),path=await import('node:path');
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'brain-auto-')),file=path.join(dir,'tickets.sqlite');
 const insert=source.match(/const sql="(INSERT INTO work_tickets[^\n]+)";/)[1];
 const columns=insert.split('(',2)[1].split(')',1)[0];
 const python="import sqlite3,json,sys\nc=sqlite3.connect(sys.argv[1]);c.row_factory=sqlite3.Row\nsql=sys.argv[2];p=json.loads(sys.argv[3]);r=c.execute(sql,p)\nif sql.lstrip().upper().startswith('SELECT'): print(json.dumps([dict(x) for x in r.fetchall()]))\nelse: c.commit();print(json.dumps({'meta':{'changes':r.rowcount}}))";
 const query=(sql,params=[])=>JSON.parse(execFileSync('python3',['-c',python,file,sql,JSON.stringify(params)],{encoding:'utf8'}));
 query('CREATE TABLE work_tickets ('+columns+')');
 const db={prepare:sql=>({bind:(...params)=>({first:async()=>query(sql,params)[0]||null,all:async()=>({results:query(sql,params)}),run:async()=>query(sql,params)})})};
 const token='owner-fixture-token',ownerHash=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))).toString('hex');
 let dispatches=0,lastTarget;
 const env={WORK_DB:db,WRITER_OWNER_HASH:ownerHash,CLOCK:{idFromName:()=>1,get:()=>({fetch:async(url,options)=>{dispatches++;lastTarget=JSON.parse(options.body);return Response.json({ok:true,status:'queued_for_runner',dispatch:{status:'dispatch_accepted'}})}})}};
 const repository='www-infinity4/QuantaPhi';
 const jobs=[{id:'TASK-1',repository,instructions:'Read source, plan and build',acceptance:['Focused checks pass'],dependencies:[],status:'complete',progress:{testsPassed:true}},{id:'TASK-2',repository,instructions:'Review the build',acceptance:['Review source'],dependencies:['TASK-1']}];
 const payload={start_immediately:true,request:'Build the owner website tool',repository,context:{kind:'robot-directions',submission_id:'transport-1',color_jobs:jobs}};
 const request=(body=payload,auth=token)=>new Request('https://brain.test/work/tickets/create',{method:'POST',headers:{Authorization:'Bearer '+auth,Origin:'https://quantaphi.org','Content-Type':'application/json'},body:JSON.stringify(body)});
 try{
  const first=await (await brainWorker.fetch(request(),env)).json();
  assert.equal(first.ok,true);assert.equal(first.ticket.status,'ready');assert.equal(first.execution.status,'queued_for_runner');assert.equal(dispatches,1);assert.equal(lastTarget.ticketId,first.ticket.id);
  assert.equal(first.ticket.context.color_jobs[0].status,'queued');assert.equal(first.ticket.context.color_jobs[0].progress,undefined,'client cannot fabricate completed work');
  const second=await (await brainWorker.fetch(request(),env)).json();assert.equal(second.deduplicated,true);assert.equal(second.ticket.id,first.ticket.id);assert.equal(dispatches,1,'no second dispatch on a transport retry');
  query("UPDATE work_tickets SET status='working' WHERE id=?",[first.ticket.id]);
  const working=await (await brainWorker.fetch(request(),env)).json();assert.equal(working.ticket.status,'working');assert.equal(dispatches,1);
  const graph={...payload,request:'A separate invalid request',context:{...payload.context,submission_id:'bad-graph',color_jobs:[{...jobs[0],dependencies:['TASK-2']},jobs[1]]}};
  const rejected=await brainWorker.fetch(request(graph),env);assert.equal(rejected.status,400);assert.equal((await rejected.json()).error,'cyclic_job_dependencies');assert.equal(query('SELECT * FROM work_tickets').length,1);
  assert.equal((await brainWorker.fetch(request(payload,'wrong-owner'),env)).status,404);assert.equal(dispatches,1);
  const draftPayload={...payload,start_immediately:false,request:'Recover an interrupted draft',context:{kind:'robot-directions',submission_id:'draft-recovery'}};
  const draft=await (await brainWorker.fetch(request(draftPayload),env)).json();assert.equal(draft.ticket.status,'draft');assert.equal(dispatches,1);
  const recovered=await (await brainWorker.fetch(request({...draftPayload,start_immediately:true,context:{...draftPayload.context,color_jobs:jobs}}),env)).json();
  assert.equal(recovered.ticket.id,draft.ticket.id);assert.equal(recovered.ticket.status,'ready');assert.equal(recovered.deduplicated,true);assert.equal(dispatches,2);
  await brainWorker.fetch(request({...draftPayload,start_immediately:true,context:{...draftPayload.context,color_jobs:jobs}}),env);assert.equal(dispatches,2);

 }finally{await fs.rm(dir,{recursive:true,force:true})}
});

test('Continuity route preserves owner auth, origin guards and revoked-session denial before D1 reads',async()=>{
 const token='rb_'+'a'.repeat(64),rows=[{id:'IW-20261025-ABC12345',title:'Saved owner task',request:'Keep my context',repository:'www-infinity4/QuantaPhi',status:'ready',context_json:'{}',updated_at:42}];
 let allowed=true,reads=0,writes=0,clockPaths=[];
 const env={WRITER_OWNER_HASH:'f'.repeat(64),WORK_DB:{prepare(sql){reads++;assert.match(sql,/owner_hash=\?/);return {bind(owner,limit){assert.equal(owner,env.WRITER_OWNER_HASH);assert.equal(limit,101);return {async all(){return {success:true,results:rows};}}}}}},CLOCK:{idFromName:()=>0,get:()=>({async fetch(url){clockPaths.push(String(url));if(String(url).endsWith('/owner/session-check'))return Response.json({ok:allowed},{status:allowed?200:404});writes++;throw Error('Must not dispatch from snapshot');}})}};
 const request=(bearer,origin='https://quantaphi.org',body={})=>new Request('https://brain.local/work/continuity',{method:'POST',headers:{Origin:origin,...(bearer?{Authorization:'Bearer '+bearer}:{})},body:JSON.stringify(body)});
 assert.equal((await brainWorker.fetch(request(null),env)).status,404);assert.equal(reads,0);
 assert.equal((await brainWorker.fetch(request(token,'https://other.example'),env)).status,403);assert.equal(reads,0);
 const result=await brainWorker.fetch(request(token),env);assert.equal(result.status,200);assert.equal(result.headers.get('cache-control'),'no-store');
 const data=await result.json();assert.equal(data.executionStarted,false);assert.equal(data.tickets[0].request,'Keep my context');assert.equal(reads,1);
 allowed=false;assert.equal((await brainWorker.fetch(request(token),env)).status,404);assert.equal(reads,1);
 allowed=true;assert.equal((await brainWorker.fetch(request(token,'https://quantaphi.org',{limit:0}),env)).status,400);assert.equal(reads,1);
 for(const [body,status] of [['{',400],['x'.repeat(2201),413],['x'.repeat(160001),413]]){
  const invalid=new Request('https://brain.local/work/continuity',{method:'POST',headers:{Origin:'https://quantaphi.org',Authorization:'Bearer '+token},body});
  assert.equal((await brainWorker.fetch(invalid,env)).status,status);assert.equal(reads,1);
 }
 assert.equal(writes,0);assert.ok(clockPaths.every(p=>p.endsWith('/owner/session-check')));
});


test('signed Bubbles continuation lists older ready work ahead of blocked backlog without widening owner scope',async()=>{
 const queries=[],ownerHash='a'.repeat(64);
 const rows=Array.from({length:101},(_,i)=>({
  id:'IW-20261010-'+String(i+1).padStart(8,'0'),title:'Synthetic owner work',
  repository:'www-infinity4/QuantaPhi',status:i<3?'ready':'blocked',
  context_json:JSON.stringify({kind:'robot-directions',color_jobs:[{id:'TASK-1',repository:'www-infinity4/QuantaPhi',status:'queued',instructions:'Restore saved owner work'}]}),
  created_at:1791700000000,updated_at:1791700000000-i
 }));
 const db={prepare:sql=>({bind(...params){queries.push({sql,params});return this;},all:async()=>({results:rows})})};
 const env={WORK_DB:db,WRITER_OWNER_HASH:ownerHash};
 const r=await ownerTickets(env,'/work/tickets/list',{continuation:true});
 assert.equal(r.status,200);
 assert.equal(r.result.continuationScope,'owner_robot_directions');
 assert.equal(r.result.truncated,true);
 assert.equal(r.result.tickets.length,100);
 assert.deepEqual(queries[0].params,[ownerHash]);
 assert.match(queries[0].sql,/WHERE owner_hash=\?/);
 assert.match(queries[0].sql,/json_extract\(context_json,'\$\.kind'\)='robot-directions'/);
 assert.match(queries[0].sql,/CASE status WHEN 'ready' THEN 0 WHEN 'working' THEN 1 ELSE 2 END/);
 assert.match(queries[0].sql,/LIMIT 101/);
 const ordinary=await ownerTickets(env,'/work/tickets/list',{});
 assert.equal(ordinary.result.continuationScope,undefined);
 assert.doesNotMatch(queries[1].sql,/CASE status/);
 assert.deepEqual(queries[1].params,[ownerHash]);
 assert.equal(JSON.stringify(r).includes('Bearer'),false);
});

test('the owner progress endpoint serves only the selected ticket and originating conversation',async()=>{
 const id='IW-20261104-ABCD1234',threadId='chat_'+'a'.repeat(32),token='fixture-owner-token';
 const hash=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))).toString('hex');
 const row={id,repository:'www-infinity4/QuantaPhi',status:'working',context_json:JSON.stringify({
  iteration_thread:threadId,card_workspace:{private:'excluded'},color_jobs:[{
   id:'TASK-1',repository:'www-infinity4/QuantaPhi',status:'working',instructions:'excluded job instructions'}]})};
 let readCount=0;
 const env={WRITER_OWNER_HASH:hash,WORK_DB:{prepare(sql){
  assert.match(sql,/WHERE id=\? AND owner_hash=\?/);
  return {bind(ticketId,owner){return {async first(){readCount++;return ticketId===id&&owner===hash?row:null;}}}};
 }}};
 const read=(thread,auth=token)=>brainWorker.fetch(new Request('https://brain.test/work/tickets/list',{
  method:'POST',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json',Origin:'https://quantaphi.org'},
  body:JSON.stringify({iteration:{ticketId:id,threadId:thread}})
 }),env);
 assert.equal((await read(threadId,'wrong')).status,404);
 assert.equal(readCount,0);
 assert.equal((await read('chat_'+'b'.repeat(32))).status,404);
 const response=await read(threadId);
 assert.equal(response.status,200);
 assert.equal(response.headers.get('Cache-Control'),'no-store');
 const text=await response.text();
 assert.deepEqual(JSON.parse(text).tickets.map(ticket=>ticket.id),[id]);
 assert.doesNotMatch(text,/excluded/);
});

test('the authenticated runner path persists in-flight steps only for its current lease and revision',async()=>{
 const ticketId='IW-20261104-ABCD1234',repository='www-infinity4/QuantaPhi';
 const job={id:'TASK-1',repository,instructions:'Repair the session page',acceptance:['Run the focused check'],status:'working',
  progress:{runUrl:'https://github.com/www-infinity4/Moltnook/actions/runs/42',runAttempt:2}};
 const revision=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify({
  instructions:job.instructions,acceptance:job.acceptance,repository})))).toString('hex');
 let context=JSON.stringify({color_jobs:[job]}),writes=0;
 const owner='synthetic-owner';
 const env={WRITER_OWNER_HASH:owner,WORK_DB:{prepare(sql){return {bind(...args){
  if(sql.startsWith('SELECT'))return {first:async()=>{
   assert.deepEqual(args,[ticketId,owner]);return {context_json:context};
  }};
  return {run:async()=>{
   assert.deepEqual(args.slice(2),[ticketId,owner,context]);
   writes++;context=args[0];return {meta:{changes:1}};
  }};
 }}}}};
 const lease={key:'key',leaseId:'current',runId:'42',runAttempt:2,engine:true,leaseUntil:Date.now()+60000,
  ticketId,jobId:job.id,repository,revision,job};
 const records=new Map([['key',lease]]);
 const clock=new BrainClock({storage:testStorage(records)},env);
 const send=(phase,attempt,overrides={})=>clock.runner(new Request('https://clock/runner/event',{
  method:'POST',body:JSON.stringify({key:lease.key,leaseId:lease.leaseId,runId:lease.runId,runAttempt:'2',
   runnerRepository:'www-infinity4/Moltnook',agent:'blueberry',step:{phase,attempt},...overrides})
 }));
 assert.equal((await send('discovery_started',0,{runAttempt:'1'})).status,409);
 assert.equal((await send('discovery_started',0,{leaseId:'stale'})).status,409);
 assert.equal(writes,0);
 assert.equal((await send('discovery_started',0)).status,200);
 await send('discovery_started',0);
 await send('planning_started',0);
 assert.equal(writes,2);
 const saved=JSON.parse(context).color_jobs[0];
 assert.equal(saved.status,'working');
 assert.deepEqual(saved.progress.runnerSteps.map(step=>step.phase),['discovery_started','planning_started']);
 saved.instructions='A different revision';context=JSON.stringify({color_jobs:[saved]});
 await send('source_read',0);
 assert.equal(writes,2);
});

test('authenticated repository plan recovers from one malformed model JSON response',async()=>{
 const memory=new Map([['key',{key:'key',leaseId:'lease',runId:'42',engine:true,leaseUntil:Date.now()+60000,job:{instructions:'Repair Coin World source card',acceptance:['Real stories']}}]]);
 let modelCalls=0;
 const good=JSON.stringify({summary:'Inspect verified source',requirements:['Real stories'],subtasks:[],files:['premium-source-cards.mjs'],acceptance:['Working article previews'],blockers:[],notes:[]});
 const clock=new BrainClock({storage:{get:async k=>memory.get(k),put:async(k,v)=>memory.set(k,v)}},{WRITER_AI:{run:async()=>({response:++modelCalls===1?"{'summary':'invalid JSON5'}":good})}});
 const result=await clock.runner(new Request('https://clock/runner/plan',{method:'POST',body:JSON.stringify({runId:'42',runnerRepository:'www-infinity4/Moltnook',key:'key',leaseId:'lease',evidence:{runtime:{repositoryCloned:true}}})}));
 assert.equal((await result.json()).summary,'Inspect verified source');
 assert.equal(modelCalls,2,'Retry malformed model output only once');
});
test('repository plan fails closed after repeated malformed model JSON',async()=>{
 const memory=new Map([['key',{key:'key',leaseId:'lease',runId:'42',engine:true,leaseUntil:Date.now()+60000,job:{instructions:'Inspect source'}}]]);
 let modelCalls=0;
 const clock=new BrainClock({storage:{get:async k=>memory.get(k),put:async(k,v)=>memory.set(k,v)}},{WRITER_AI:{run:async()=>{modelCalls++;return {response:"{'invalid':'output'}"}}}});
 await assert.rejects(clock.runner(new Request('https://clock/runner/plan',{method:'POST',body:JSON.stringify({runId:'42',runnerRepository:'www-infinity4/Moltnook',key:'key',leaseId:'lease',evidence:{}})})),/engine_model_json_invalid/);
 assert.equal(modelCalls,2,'Do not run open-ended retries');
});


test('signed Brain plans bounded color advice but never treats it as a provider-backed write',async()=>{
 const job={id:'TASK-4',instructions:'Research a licensed provider feed and import approved records\n\nExecution plan\n- generated detail not owner scope',acceptance:['Verify source before ingest']};
 const lease={key:'key',leaseId:'lease',runId:'42',engine:true,leaseUntil:Date.now()+60000,repository:'www-infinity4/QuantaPhi',jobId:'TASK-4',ticketId:'TICKET',job};
 const memory=new Map([['key',lease]]),seen=[];
 const ai={run:async(model,input)=>{
  const system=input.messages?.[0]?.content||'',payload=JSON.parse(input.messages[1].content);
  if(/the (red|orange|blue) color role/i.test(system)){
   const color=/the (red|orange|blue) color role/i.exec(system)[1];seen.push(color);
   assert.doesNotMatch(payload.task,/generated detail/);
   return {response:JSON.stringify({finding:'Advisory only '+color,nextAction:'Inspect pinned evidence',blockers:[],toolRequests:[]})};
  }
  seen.push('plan');
  assert.equal(payload.evidence.roleHandoffStatus,'model_inference_completed');
  assert.deepEqual(payload.evidence.roleHandoffs.map(x=>x.role),['red','orange','blue']);
  assert.equal(payload.evidence.roleHandoffs.every(x=>x.authorizedOperationsPerformed===false),true);
  return {response:JSON.stringify({summary:'Review provider scope',files:[],subtasks:[],blockers:[]})};
 }};
 const clock=new BrainClock({storage:{get:async k=>memory.get(k),put:async(k,v)=>memory.set(k,v)}},{WRITER_AI:ai});
 const res=await clock.runner(new Request('https://clock/runner/plan',{method:'POST',body:JSON.stringify({runId:'42',runnerRepository:'www-infinity4/Moltnook',key:'key',leaseId:'lease',evidence:{pinnedSourceSha:'a'.repeat(40)}})}));
 assert.equal(res.status,200);
 const body=await res.json();
 assert.equal(body.roleHandoffStatus,'model_inference_completed');
 assert.equal(body.authorizedColorOperationsPerformed,false);
 assert.deepEqual(seen,['red','orange','blue','plan']);
});
test('failed optional color inference cannot claim work or disable the existing scoped planner',async()=>{
 const job={id:'TASK-5',instructions:'Design a universal renderer architecture',acceptance:['Bounded review']};
 const lease={key:'key',leaseId:'lease',runId:'42',engine:true,leaseUntil:Date.now()+60000,repository:'www-infinity4/QuantaPhi',jobId:'TASK-5',ticketId:'TICKET',job};
 const memory=new Map([['key',lease]]);let calls=0;
 const clock=new BrainClock({storage:{get:async k=>memory.get(k),put:async(k,v)=>memory.set(k,v)}},{WRITER_AI:{run:async(model,options)=>{
  calls++;
  if(/the red color role/i.test(options.messages?.[0]?.content||''))throw Error('color-model-unavailable');
  const payload=JSON.parse(options.messages[1].content);
  assert.equal(payload.evidence.roleHandoffStatus,'model_inference_blocked');
  assert.deepEqual(payload.evidence.roleHandoffs,[]);
  return {response:JSON.stringify({summary:'Inspect existing source',files:[],subtasks:[],blockers:[]})};
 }}});
 const res=await clock.runner(new Request('https://clock/runner/plan',{method:'POST',body:JSON.stringify({runId:'42',runnerRepository:'www-infinity4/Moltnook',key:'key',leaseId:'lease',evidence:{}})}));
 assert.equal(res.status,200);
 const body=await res.json();
 assert.equal(body.roleHandoffStatus,'model_inference_blocked');
 assert.deepEqual(body.roleHandoffs,[]);
 assert.equal(body.authorizedColorOperationsPerformed,false);
 assert.equal(calls,2);
});


test('signed runner-supplied color findings are reused without duplicate model inference',async()=>{
 const job={id:'TASK-6',instructions:'Research the approved dataset and import verified source records',acceptance:['Review before any write']};
 const lease={key:'key',leaseId:'lease',runId:'42',engine:true,leaseUntil:Date.now()+60000,
  repository:'www-infinity4/QuantaPhi',jobId:'TASK-6',ticketId:'TICKET',job};
 const memory=new Map([['key',lease]]);
 const findings={red:{finding:'Pinned source',nextAction:'Verify',blockers:[],requestedAppendages:[]},
  orange:{finding:'Destination chosen',nextAction:'Apply source policy',blockers:[],requestedAppendages:[]}};
 let aiCalls=0;
 const clock=new BrainClock({storage:{get:async k=>memory.get(k),put:async(k,v)=>memory.set(k,v)}},{
  WRITER_AI:{run:async(model,options)=>{
   aiCalls++;
   assert.doesNotMatch(options.messages[0].content,/the (red|orange|blue) color role/i);
   const payload=JSON.parse(options.messages[1].content);
   assert.deepEqual(payload.evidence.colorFindings,findings);
   assert.deepEqual(payload.evidence.roleHandoffs,[]);
   assert.equal(payload.evidence.roleHandoffStatus,'runner_route_supplied');
   return {response:JSON.stringify({summary:'Use runner source and existing scope',files:[],subtasks:[],blockers:[]})};
  }}
 });
 const res=await clock.runner(new Request('https://clock/runner/plan',{method:'POST',
  body:JSON.stringify({runId:'42',runnerRepository:'www-infinity4/Moltnook',key:'key',leaseId:'lease',
   evidence:{colorFindings:findings,runtime:{baseSha:'a'.repeat(40)}}})}));
 assert.equal(res.status,200);
 const result=await res.json();
 assert.equal(result.roleHandoffStatus,'runner_route_supplied');
 assert.equal(result.authorizedColorOperationsPerformed,false);
 assert.deepEqual(result.roleHandoffs,[]);
 assert.equal(aiCalls,1);
});

test('C13B0 malformed ticket graph cannot stop independent valid work',async t=>{
 const fixture=continuityRunnerFixture(t,[
  continuityJob('BROKEN'),
  continuityJob('VALID','www-infinity4/Moltnook')
 ]);
 fixture.setGraph(0,[null,continuityJob('BROKEN')]);
 const response=await fixture.send('/runner/claim','918');
 assert.equal(response.status,200);
 const result=await response.json();
 assert.equal(result.lease.jobId,'VALID');
 assert.equal(fixture.job(0),null);
 assert.equal(fixture.job(0,1).status,'queued');
});

test('C13B0 malformed dependency graph remains blocked and unchanged',async t=>{
 const fixture=continuityRunnerFixture(t,[
  continuityJob('BROKEN'),
  continuityJob('VALID','www-infinity4/Moltnook')
 ]);
 fixture.setGraph(0,[{
  ...continuityJob('BROKEN'),
  dependencies:'invalid'
 }]);
 const response=await fixture.send('/runner/claim','919');
 assert.equal(response.status,200);
 const result=await response.json();
 assert.equal(result.lease.jobId,'VALID');
 assert.equal(fixture.job(0).dependencies,'invalid');
 assert.equal(fixture.job(0).status,'queued');
});

test('C13B0 malformed queue is never reported as empty',async t=>{
 const fixture=continuityRunnerFixture(t,[
  continuityJob('BROKEN')
 ]);
 fixture.setGraph(0,[null]);
 const response=await fixture.send('/runner/claim','920');
 assert.equal(response.status,503);
 assert.equal((await response.json()).ok,false);
 assert.equal(fixture.job(0),null);
});


test('D1 read exhaustion is explicit, durable and retries only after the UTC reset window',async t=>{
 let now=Date.parse('2026-12-07T04:05:00Z'),reads=0;
 t.mock.method(Date,'now',()=>now);
 const memory=new Map(),storage=testStorage(memory);
 const db={prepare(){reads++;return {bind(){return this},async all(){
  if(now<Date.parse('2026-12-08T00:01:00Z'))throw Error("D1_ERROR: Your account has exceeded D1's free tier daily row read limit. private-provider-detail");
  return {results:[]};
 }}}};
 const create=()=>new BrainClock({storage,blockConcurrencyWhile:fn=>fn()},{WORK_DB:db,WRITER_OWNER_HASH:'owner'});
 const send=(clock,runId)=>clock.fetch(new Request('https://clock.internal/runner/claim',{method:'POST',body:JSON.stringify({runId,runnerRepository:'www-infinity4/Moltnook'})}));
 const first=await send(create(),'910');
 assert.equal(first.status,429);
 const receipt=await first.json();
 assert.equal(receipt.error,'runner_database_read_quota_exhausted');
 assert.equal(receipt.provider,'cloudflare-d1');
 assert.equal(receipt.retryAt,Date.parse('2026-12-08T00:01:00Z'));
 assert.equal(receipt.recoveryVerified,false);
 assert.ok(Number(first.headers.get('Retry-After'))>0);
 assert.doesNotMatch(JSON.stringify(receipt),/private-provider-detail/);
 const next=await send(create(),'911');assert.equal(next.status,429);
 assert.deepEqual(await next.json(),receipt);assert.equal(reads,1);
 assert.ok(![...memory.keys()].some(k=>k.startsWith('runner-claim:')||k.startsWith('repository-lease:')));
 const {readBrainRunnerResponse}=await import('../scripts/brain-runner-response.mjs');
 await assert.rejects(readBrainRunnerResponse(await send(create(),'912'),'claim'),/runner_database_read_quota_exhausted/);
 assert.equal(reads,1);
 now=receipt.retryAt;
 const recovered=await send(create(),'913');
 assert.equal(recovered.status,200);
 assert.equal((await recovered.json()).lease,null);
 assert.equal(reads,2);
});

test('Brain queue alarm shares the D1 hold without changing saved leases or querying the database again',async()=>{
 const memory=new Map(),storage=testStorage(memory,{setAlarm:async()=>{}});
 let reads=0;
 const env={WRITER_OWNER_HASH:'owner',WORK_DB:{prepare(){reads++;throw Error("D1_ERROR: Your account has exceeded D1's free tier daily row read limit. private-provider-detail");}}};
 const clock=new BrainClock({storage},env);
 await clock.alarm();
 assert.equal(memory.get('state').error,'runner_database_read_quota_exhausted');
 const before=reads;assert.ok(before>0);
 await clock.alarm();assert.equal(reads,before);
 assert.ok(![...memory.keys()].some(k=>k.startsWith('repository-lease:')));
 assert.doesNotMatch(JSON.stringify(memory.get('state')),/private-provider-detail/);
});

test('background queue reconciliation runs at most once per five minutes without limiting direct signed claims',async t=>{
 let now=Date.now(),calls=0;
 t.mock.method(Date,'now',()=>now);
 const memory=new Map([['alarm-global-next-at',now+60*60*1000]]);
 const clock=new BrainClock({storage:testStorage(memory)},{});
 clock.reconcilePendingWork=async()=>{calls++;};
 await clock.retryPendingWork();await clock.retryPendingWork();
 assert.equal(calls,1);
 now+=5*60*1000;await clock.retryPendingWork();assert.equal(calls,2);
});
