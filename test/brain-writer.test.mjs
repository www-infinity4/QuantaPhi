import test from 'node:test';
import './brain-runner-origin.test.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {execFileSync,spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {checkClaims,supported,authenticate} from '../workers/infinity-brain-clock/runner-auth.mjs';
import {applyEdits,clearButtonPatch} from '../scripts/brain-patch.mjs';
import {ticketStatusFromJobs} from '../workers/infinity-brain-clock/ticket-status.mjs';
test('runner identity restricts audience, exact repo, workflow, main and expiry',()=>{
 const c={iss:'https://token.actions.githubusercontent.com',aud:'infinity-brain-writer',repository:'www-infinity4/QuantaPhi',repository_id:'1380883643',ref:'refs/heads/main',workflow_ref:'www-infinity4/QuantaPhi/.github/workflows/brain-writer.yml@refs/heads/main',event_name:'schedule',run_id:'123',exp:200,nbf:0};
 assert.equal(checkClaims(c,100),c);
 for(const change of [{aud:'other'},{repository:'www-infinity4/Moltnook'},{ref:'refs/pull/1/merge'},{workflow_ref:'other'},{exp:99},{event_name:'pull_request'}])assert.throws(()=>checkClaims({...c,...change},100));
});
test('unsigned public callers cannot claim writer access',async()=>{
 await assert.rejects(authenticate(new Request('https://brain/runner/claim')),/identity_required/);
});
test('adapter honors repository and dependency scope',()=>{
 assert.equal(supported({repository:'www-infinity4/QuantaPhi',instructions:'Create a clear text button',dependencies:[]}),true);
 assert.equal(supported({repository:'www-infinity4/Moltnook',instructions:'clear text'}),false);
 assert.equal(supported({repository:'www-infinity4/QuantaPhi',instructions:'clear text',dependencies:['ledger']}),false);
});
test('clear patch uniquely edits source and cannot mutate privileged files',async()=>{
 const original={'robot-directions.js':await fs.readFile(new URL('../robot-directions.js',import.meta.url),'utf8')};
 const edits=clearButtonPatch(original);
 if(edits.length){const result=applyEdits(original,edits);assert.match(result['robot-directions.js'],/clearButton.dataset.clear='1'/);assert.match(result['robot-directions.js'],/localStorage.removeItem\(DRAFT\)/);assert.deepEqual(clearButtonPatch(result),[]);}
 assert.throws(()=>applyEdits({'.github/workflows/x.yml':'abc'},[{path:'.github/workflows/x.yml',before:'abc',after:'xyz'}]));
 assert.throws(()=>applyEdits({'robot-directions.js':'abc abc'},[{path:'robot-directions.js',before:'abc',after:'xyz'}]));
});

test('explicit production executor cannot be claimed by the narrow interface writer',()=>{assert.equal(supported({repository:'www-infinity4/QuantaPhi',executor:'repository-engine',instructions:'Robot presentation reads source inputs and displays scene buttons',dependencies:[]}),false)});

test('a blocked Greenbeans job and dependent queued Pink Panther ticket do not claim active work',()=>{
 const blocked=[{id:'TASK-1',status:'blocked',dependencies:[]},{id:'TASK-2',status:'queued',dependencies:['TASK-1']}];
 assert.equal(ticketStatusFromJobs(blocked),'blocked');
 assert.equal(ticketStatusFromJobs([{id:'TASK-1',status:'working'},blocked[1]]),'working');
 assert.equal(ticketStatusFromJobs([{id:'TASK-1',status:'committed_unverified'},blocked[1]]),'blocked');
 assert.equal(ticketStatusFromJobs([{id:'TASK-1',status:'complete'},blocked[1]]),'ready');
 assert.equal(ticketStatusFromJobs([{id:'TASK-1',status:'complete'},{id:'TASK-2',status:'complete'}]),'complete');
 assert.equal(ticketStatusFromJobs([...blocked,{id:'TASK-3',status:'queued',dependencies:[]}]),'ready');
 assert.equal(ticketStatusFromJobs([]),'draft');
});


test('Brain writer diagnoses HTML and invalid JSON without leaking upstream body',async()=>{
 const {readBrainRunnerResponse}=await import('../scripts/brain-runner-response.mjs');
 for(const status of [200,403,429,502,503]){
  await assert.rejects(readBrainRunnerResponse(new Response('<!DOCTYPE html>private upstream marker',{status,headers:{'content-type':'text/html'}}),'claim'),e=>e.message==='runner_claim_non_json_http_'+status);
 }
 await assert.rejects(readBrainRunnerResponse(new Response('{broken',{status:503,headers:{'content-type':'application/json'}}),'claim'),/runner_claim_invalid_json_http_503/);
 await assert.rejects(readBrainRunnerResponse(Response.json({ok:false,error:'private upstream marker'},{status:503}),'claim'),/runner_claim_http_503/);
 assert.deepEqual(await readBrainRunnerResponse(Response.json({ok:true,lease:null}),'claim'),{ok:true,lease:null});
 await assert.rejects(readBrainRunnerResponse(Response.json({ok:false,error:'runner_operation_unavailable'},{status:503}),'claim'),/runner_operation_unavailable/);
});
test('Brain writer rejects redirects and malformed success without calling it idle',async()=>{
 const {readBrainRunnerResponse}=await import('../scripts/brain-runner-response.mjs');
 await assert.rejects(readBrainRunnerResponse(new Response(null,{status:302,headers:{location:'https://untrusted.invalid'}}),'claim'),/runner_claim_redirect_http_302/);
 for(const data of [{ok:true},{ok:true,lease:42},[],null])
  await assert.rejects(readBrainRunnerResponse(Response.json(data),'claim'),/runner_claim_invalid_receipt_http_200/);
 const source=await fs.readFile(new URL('../scripts/brain-writer.mjs',import.meta.url),'utf8');
 assert.match(source,/readBrainRunnerResponse\(response,path\)/);
 assert.match(source,/redirect:'manual'/);
});


test('Brain writer rejects incomplete or inconsistent active leases before execution',async()=>{
 const {readBrainRunnerResponse}=await import('../scripts/brain-runner-response.mjs');
 const lease={"key":"writer:WT-1:TASK-1:revision","leaseId":"synthetic-lease","ticketId":"WT-1","jobId":"TASK-1","repository":"www-infinity4/QuantaPhi","status":"claimed","leaseUntil":2000000000000,"job":{"id":"TASK-1","repository":"www-infinity4/QuantaPhi","instructions":"Test scoped file"}};
 const malformed=[{}, {key:lease.key}, {...lease,leaseId:''}, {...lease,job:null}, {...lease,job:{...lease.job,id:'TASK-2'}}, {...lease,job:{...lease.job,repository:'www-infinity4/Moltnook'}}, {...lease,job:{...lease.job,instructions:null}}, {...lease,leaseUntil:0}, {...lease,status:'complete'}];
 for(const invalid of malformed)await assert.rejects(readBrainRunnerResponse(Response.json({ok:true,lease:invalid}),'claim'),/runner_claim_invalid_receipt_http_200/);
 assert.deepEqual(await readBrainRunnerResponse(Response.json({ok:true,lease}),'claim'),{ok:true,lease});
 assert.deepEqual(await readBrainRunnerResponse(Response.json({ok:true,lease:null}),'claim'),{ok:true,lease:null});
});

test('claim observation receipts preserve only bounded known unverified states for a real lease',async()=>{
 const {readBrainRunnerResponse}=await import('../scripts/brain-runner-response.mjs');
 const lease={key:'writer:WT-1:TASK-1:revision',leaseId:'fixture-lease',ticketId:'WT-1',jobId:'TASK-1',repository:'www-infinity4/QuantaPhi',status:'claimed',leaseUntil:2000000000000,job:{id:'TASK-1',repository:'www-infinity4/QuantaPhi',instructions:'Verify scoped source'}};
 const claimObservations={activity:'unverified',ownerSelection:'unverified'};
 const accepted=await readBrainRunnerResponse(Response.json({ok:true,lease,claimObservations}),'claim');
 assert.deepEqual(accepted.claimObservations,claimObservations);
 for(const value of [null,[],{},'unverified',{activity:'verified'},{activity:'private provider marker'},{private:'private provider marker'},{activity:'unverified',extra:'private provider marker'}]){
  const message=await readBrainRunnerResponse(Response.json({ok:true,lease,claimObservations:value}),'claim').catch(error=>error.message);
  assert.equal(message,'runner_claim_invalid_receipt_http_200');
 }
 const idle=await readBrainRunnerResponse(Response.json({ok:true,lease:null,claimObservations}),'claim').catch(error=>error.message);
 assert.equal(idle,'runner_claim_invalid_receipt_http_200');
});

async function idleWriterFixture(t,{status=200,quotaRetryAt=null,throttleOnce=false,origin='',idleCode='no_matching_runner_adapter'}={}){
 const dir=await fs.mkdtemp(join(tmpdir(),'brain-idle-writer-'));
 t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const git=args=>execFileSync('git',args,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 git(['init','-q']);
 git(['-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','--allow-empty','-qm','Fixture baseline']);
 git(['-c','user.name=infinity-brain[bot]','-c','user.email=fixture@example.invalid','commit','--allow-empty','-qm','Repair fixture/TASK-1 after GPT review and tests']);
 const originalHead=git(['rev-parse','HEAD']);
 await fs.mkdir(join(dir,'brain-receipts'));
 const previewPath=join(dir,'brain-receipts','work-preview.json');
 const originalPreview=JSON.stringify({commitSha:originalHead,sentinel:'retained owner fixture'});
 await fs.writeFile(previewPath,originalPreview);
 const logPath=join(dir,'fixture-traffic.jsonl'),preload=join(dir,'preload.mjs');
 const writer=new URL('../scripts/brain-writer.mjs',import.meta.url);
 const previewFixture="import {appendFileSync} from 'node:fs'; export async function capturePair(){appendFileSync(process.env.FIXTURE_TRAFFIC_LOG,JSON.stringify({kind:'preview'})+'\\n');throw Error('fixture historical preview must not run');}";
 const hook="export async function resolve(specifier,context,next){if(specifier==='./brain-preview.mjs'&&context.parentURL==="+JSON.stringify(writer.href)+")return {url:"+JSON.stringify('data:text/javascript;base64,'+Buffer.from(previewFixture).toString('base64'))+",shortCircuit:true};return next(specifier,context);}";
 const claim=status===200?{ok:true,lease:null,idle:{code:idleCode}}:{ok:false,error:'runner_operation_unavailable',detail:'private provider marker'};
 await fs.writeFile(preload,`
import {register} from 'node:module';
import {appendFileSync} from 'node:fs';
register(${JSON.stringify('data:text/javascript;base64,'+Buffer.from(hook).toString('base64'))},import.meta.url);
let throttleOnce=${throttleOnce};
globalThis.fetch=async(url,options={})=>{
 const u=new URL(url);
 appendFileSync(process.env.FIXTURE_TRAFFIC_LOG,JSON.stringify({kind:'fetch',path:u.origin+u.pathname})+'\\n');
 if(u.origin==='https://fixture-identity.invalid'&&u.searchParams.get('audience')==='infinity-brain-writer')return Response.json({value:'fixture-oidc'});
 if(u.href==='${origin||"https://infinity-brain-clock.marvaseater.workers.dev"}/runner/claim'&&options.headers.Authorization==='Bearer fixture-oidc'){
  if(${quotaRetryAt}!==null)return Response.json({
   ok:false,error:'runner_database_read_quota_exhausted',provider:'cloudflare-d1',
   retryAt:${quotaRetryAt},recoveryVerified:false,detail:'private provider marker'
  },{status:429});
  if(throttleOnce||${status}===429){
   throttleOnce=false;
   return new Response("private provider marker",{status:429});
  }
  return Response.json(${JSON.stringify(claim)},{status:${status}});
 }
 throw Error('unexpected fixture network operation');
};
`);
 // Capture the real diagnostic even on runners without child-process pipes.
 const stderrPath=join(dir,'writer.stderr');
 const stderrFile=await fs.open(stderrPath,'w',0o600);
 let result;
 try{
  result=spawnSync(process.execPath,['--import',preload,fileURLToPath(writer)],{cwd:dir,encoding:'utf8',timeout:10000,
   stdio:['ignore','ignore',stderrFile.fd],
   env:{...process.env,BRAIN_RUNNER_ORIGIN:origin,ACTIONS_ID_TOKEN_REQUEST_URL:'https://fixture-identity.invalid/token',ACTIONS_ID_TOKEN_REQUEST_TOKEN:'fixture-request',GITHUB_TOKEN:'fixture-github',FIXTURE_TRAFFIC_LOG:logPath}});
 }finally{
  await stderrFile.close();
 }
 if(result.error)throw result.error;
 result.stderr=await fs.readFile(stderrPath,'utf8');
 const report=JSON.parse(await fs.readFile(join(dir,'brain-receipts','report.json'),'utf8'));
 const traffic=(await fs.readFile(logPath,'utf8')).trim().split('\n').map(line=>JSON.parse(line));
 return {result,report,traffic,originalHead,head:git(['rev-parse','HEAD']),originalPreview,preview:await fs.readFile(previewPath,'utf8')};
}

test('idle writer preserves historical previews and performs only identity and claim requests',async t=>{
 const f=await idleWriterFixture(t);
 assert.equal(f.result.status,0,f.result.stderr.slice(-1200));
 assert.equal(f.report.status,'idle');assert.equal(f.report.idleCode,'no_matching_runner_adapter');
 assert.deepEqual(f.traffic,[{kind:'fetch',path:'https://fixture-identity.invalid/token'},{kind:'fetch',path:'https://infinity-brain-clock.marvaseater.workers.dev/runner/claim'}]);
 assert.equal(f.preview,f.originalPreview);assert.equal(f.head,f.originalHead);
 assert.equal(f.report.previewCommit,undefined);assert.equal(f.report.commitSha,null);assert.equal(f.report.testsPassed,false);
});

test('idle writer does not echo an unknown upstream idle reason or rebuild old work',async t=>{
 const f=await idleWriterFixture(t,{idleCode:'private provider marker'});
 assert.equal(f.result.status,0,f.result.stderr.slice(-1200));assert.equal(f.report.status,'idle');
 assert.equal(f.report.idleCode,undefined);assert.doesNotMatch(JSON.stringify(f.report),/private provider marker/);
 assert.equal(f.traffic.length,2);assert.equal(f.preview,f.originalPreview);
});

test('failed claim stays blocked rather than becoming an apparently successful idle run',async t=>{
 const f=await idleWriterFixture(t,{status:503});
 assert.equal(f.result.status,1);assert.equal(f.report.status,'blocked');
 assert.equal(f.report.error,'runner_operation_unavailable');
 assert.deepEqual(f.report.runnerFailure,{operation:'claim',httpStatus:503});
 assert.match(f.result.stderr,/blocked claim HTTP 503 runner_operation_unavailable/);
 assert.doesNotMatch(JSON.stringify(f.report),/private provider marker/);
 assert.equal(f.traffic.length,2);assert.equal(f.preview,f.originalPreview);assert.equal(f.head,f.originalHead);
});

test('claim throttling honors server waits and preserves blocked receipts',async()=>{
 const {claimWithBackoff,readBrainRunnerResponse}=await import('../scripts/brain-runner-response.mjs');
 const waits=[];
 const options={sleep:async ms=>waits.push(ms),random:()=>0.5,now:()=>0};
 const throttle=header=>new Response('gateway',{status:429,headers:header?{'Retry-After':header}:{}});
 const run=(responses,op='claim')=>{
  waits.length=0;
  return claimWithBackoff(()=>readBrainRunnerResponse(responses.shift(),op),options);
 };
 const idle={ok:true,lease:null};
 assert.deepEqual(await run([throttle('3'),throttle(new Date(8000).toUTCString()),Response.json(idle)]),idle);
 assert.deepEqual(waits,[3250,8250]);
 await assert.rejects(run([throttle(),throttle(),throttle()]),error=>{
  assert.deepEqual(error.runnerFailure,{operation:'claim',httpStatus:429});
  return error.message==='runner_claim_non_json_http_429';
 });
 assert.deepEqual(waits,[1250,2250]);
 for(const [response,op,reason] of [
  [throttle('31'),'claim',/non_json_http_429/],
  [throttle('invalid'),'claim',/non_json_http_429/],
  [throttle(),'result',/runner_result_non_json_http_429/],
  [new Response(null,{status:403}),'claim',/non_json_http_403/],
  [Response.json({error:'provider_quota_exhausted'},{status:429}),'claim',/provider_quota_exhausted/]
 ]){
  await assert.rejects(run([response],op),reason);
  assert.deepEqual(waits,[]);
 }
});

test('persistent gateway 429 retries twice with fresh identity then blocks',async t=>{
 const f=await idleWriterFixture(t,{status:429});
 assert.equal(f.result.status,1);
 assert.equal(f.report.status,'blocked');
 assert.deepEqual(f.report.runnerFailure,{operation:'claim',httpStatus:429});
 assert.equal(f.report.error,'runner_claim_non_json_http_429');
 assert.doesNotMatch(JSON.stringify(f.report),/private provider marker/);
 assert.equal(f.report.claimRetryDelaysMs.length,2);
 assert.equal(f.traffic.length,6);
 assert.deepEqual(f.traffic,[...f.traffic.slice(0,2),...f.traffic.slice(0,2),...f.traffic.slice(0,2)]);
 assert.equal(f.head,f.originalHead);
});

test('recovered claim keeps the configured origin and reports the retry',async t=>{
 const origin='https://fixture-runner.invalid';
 const f=await idleWriterFixture(t,{origin,throttleOnce:true});
 assert.equal(f.result.status,0);
 assert.equal(f.report.status,'idle');
 assert.equal(f.report.claimRetryDelaysMs.length,1);
 const [delay]=f.report.claimRetryDelaysMs;
 assert.ok(delay>=1000&&delay<1500);
 assert.deepEqual(f.traffic.map(x=>x.path),Array(2).fill([
  'https://fixture-identity.invalid/token',origin+'/runner/claim'
 ]).flat());
 assert.doesNotMatch(JSON.stringify(f.report),/private provider marker|fixture-oidc/);
});

test('D1 daily limit preserves retry time without retrying or reporting recovery',async t=>{
 const retryAt=Date.now()+3600000;
 const f=await idleWriterFixture(t,{quotaRetryAt:retryAt});
 assert.equal(f.result.status,1);
 assert.equal(f.report.status,'blocked');
 assert.equal(f.report.error,'runner_database_read_quota_exhausted');
 assert.deepEqual(f.report.runnerFailure,{operation:'claim',httpStatus:429,
  provider:'cloudflare-d1',retryAt,recoveryVerified:false});
 assert.equal(f.traffic.length,2);
 assert.equal(f.report.claimRetryDelaysMs,undefined);
 assert.doesNotMatch(JSON.stringify(f.report),/private provider marker|fixture-oidc/);
});

test('invalid or unrelated quota details are omitted',async()=>{
 const {readBrainRunnerResponse}=await import('../scripts/brain-runner-response.mjs');
 const quota={ok:false,error:'runner_database_read_quota_exhausted',provider:'cloudflare-d1',
  retryAt:Date.now()+3600000,recoveryVerified:false};
 for(const extra of [{retryAt:'private'},{retryAt:-1},{retryAt:Number.MAX_SAFE_INTEGER},
  {provider:'other'},{recoveryVerified:true},{error:'provider_quota_exhausted'}]){
  await assert.rejects(readBrainRunnerResponse(Response.json({...quota,...extra},{status:429}),'claim'),err=>{
   assert.deepEqual(err.runnerFailure,{operation:'claim',httpStatus:429});
   return true;
  });
 }
});
