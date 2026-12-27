import {publishReviewed} from './brain-publish.mjs';
import {readBrainRunnerResponse,claimWithBackoff} from './brain-runner-response.mjs';
import {archiveScreenshots} from './archive-screenshots.mjs';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {allowedFiles,applyEdits,clearButtonPatch} from './brain-patch.mjs';
import {capturePair} from './brain-preview.mjs';
import {brainRunnerOrigin} from './brain-runner-origin.mjs';
const API=brainRunnerOrigin();
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
let lease,commitSha,testsPassed=false,reviewApproved=false;
const report={when:new Date().toISOString(),events:[],status:'starting'};
async function call(path,body){
 const identityUrl=new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL);identityUrl.searchParams.set('audience','infinity-brain-writer');
 const identity=await fetch(identityUrl,{headers:{Authorization:'Bearer '+process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN},signal:AbortSignal.timeout(15000)});
 if(!identity.ok)throw Error('GitHub runner identity HTTP '+identity.status);
 const token=(await identity.json()).value;
 const response=await fetch(API+'/runner/'+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({...body,key:lease?.key,leaseId:lease?.leaseId}),signal:AbortSignal.timeout(120000),redirect:'manual'});
 return readBrainRunnerResponse(response,path);
}
async function event(agent,message,receipt={}){report.events.push({agent,message,when:new Date().toISOString()});await call('event',{agent,message,...receipt});}
async function browserCheck(){
 const {chromium}=await import('playwright');
 const browser=await chromium.launch({headless:true});
 try{
  const context=await browser.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('https://quantaphi.org/?brainRepair='+commitSha,{waitUntil:'domcontentloaded',timeout:60000});
  const input=page.locator('#robotDirections textarea');await input.waitFor();
  const clear=page.locator('#robotDirections [data-clear]');await clear.waitFor({timeout:30000});
  await input.fill('temporary browser verification draft');await page.waitForTimeout(500);
  await clear.click();await page.waitForTimeout(500);
  if(await input.inputValue()!=='')throw Error('Clear text did not empty input');
  await page.reload({waitUntil:'domcontentloaded'});await input.waitFor();await page.waitForTimeout(1200);
  if(await input.inputValue()!=='')throw Error('Cleared draft returned after reload');
  if(await clear.evaluate(e=>e.getBoundingClientRect().height)<44)throw Error('Android target below 44px');
  await page.locator('#robotDirections').screenshot({path:'brain-receipts/android-after.png'});
  report.browser={passed:true,viewport:'360x800',checks:['clear empties text','cleared draft stays empty after reload','44px touch target'],pageErrors:errors};
 }finally{await browser.close()}
}
try{
 await fs.mkdir('brain-receipts',{recursive:true});
 const claimed=await claimWithBackoff(()=>call('claim',{}),{
  onRetry(waitMs){ (report.claimRetryDelaysMs ??= []).push(waitMs); }
 });
 lease=claimed.lease;
 if(claimed.claimObservations)report.claimObservations=claimed.claimObservations;
 if(!lease){
  report.status='idle';console.log('No eligible brain-interface job.');
  // An idle claim authorizes no new repair or historical preview publication.
  // Preserve prior evidence; reconciliation belongs to its existing agent.
  if(['owner_queue_empty','admission_deferred','no_matching_runner_adapter','eligible_but_not_claimed','runner_attempt_already_claimed'].includes(claimed.idle?.code))
   report.idleCode=claimed.idle.code;
 }
 else{
  report.jobId=lease.ticketId+'/'+lease.jobId;report.baseSha=git('rev-parse','HEAD');
  await event('greenbeans','Claimed '+report.jobId+'. Reading exact repository files before editing.');
  const original={};for(const path of allowedFiles)original[path]=await fs.readFile(path,'utf8');
  // Validate repository slug and base SHA before performing source‑routing actions
  if (!lease.job.repository || !/^[^\/]+\/[^\/]+$/.test(lease.job.repository)) {
    throw Error('source_adapter_invalid_repository');
  }
  // Prefer an explicit SHA from the lease; fall back to the current HEAD if available
  const providedSha = lease.job.sha || lease.job.baseSha;
  const headSha = git('rev-parse','HEAD');
  if (!providedSha && !headSha) {
    throw Error('source_adapter_missing_sha');
  }
  const clearJob = /clear\s+(?:text|input)/i.test(lease.job.instructions);
  let edits=clearJob?clearButtonPatch(original):(await call('propose',{source:original})).edits;
  // Never exit successfully with an active lease. An early exit bypassed
  // the runner result, retry backoff, and saved receipt. This left
  // tickets claiming "working" with no successful commit or failure evidence.
  if(!Array.isArray(edits))throw Error('The writer returned no bounded edit list.');
  // A previous claimed SHA is not an authenticated deploy or owner-accepted
  // PR receipt. Reconciliation belongs to the separate GitHub readback agent.
  if(edits.length===0){
    await event('yellow-jacket','No applicable source diff was proposed. Recording the blocker instead of pretending the build succeeded.');
    throw Error('No source diff: the requested change may already exist or this job needs another implementation adapter. Reconcile exact source and receipts before retrying.');
  }
  const patched=applyEdits(original,edits);report.edits=edits;
  const reviewedSource=Object.fromEntries(Object.entries(patched).filter(([path])=>edits.some(e=>e.path===path)));
  const review=await call('review',{job:lease.job,edits,source:reviewedSource});
  if(review.approved!==true)throw Error('GPT patch review rejected: '+review.reason);
  reviewApproved=true;report.review=review;
  await event('pink-panther','Separate GPT review accepted the bounded source patch. Running repository regressions before commit.');
  const paths=Object.keys(patched).filter(p=>patched[p]!==original[p]);
  for(const path of paths)await fs.writeFile(path,patched[path]);
  try{
   for(const path of paths.filter(p=>p.endsWith('.js')))execFileSync(process.execPath,['--check',path],{stdio:'pipe'});
   execFileSync(process.execPath,['--test','test/brain-writer.test.mjs','test/brain-clock.test.mjs','test/agent-iteration-card.test.cjs'],{stdio:'pipe'});
  }catch(e){for(const path of paths)await fs.writeFile(path,original[path]);throw Error('Regression failure: '+String(e.stderr||e.message).slice(-1400));}
  testsPassed=true;
  {
  git('fetch','origin','main');if(git('rev-parse','origin/main')!==report.baseSha)throw Error('Main changed; retry against the new head');
  git('config','user.name','infinity-brain[bot]');git('config','user.email','41898282+github-actions[bot]@users.noreply.github.com');
  git('add','--',...paths);git('commit','-m','Repair '+report.jobId+' after GPT review and tests');commitSha=git('rev-parse','HEAD');
  report.publication=await publishReviewed({repository:'www-infinity4/QuantaPhi',base:'main',commitSha,jobId:report.jobId,runId:process.env.GITHUB_RUN_ID,push:ref=>git('push','origin',ref),api:async(resource,options)=>{const r=await fetch('https://api.github.com/'+resource,{method:options.method,headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,'Content-Type':'application/json',Accept:'application/vnd.github+json'},body:JSON.stringify(options.body),signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('Reviewed PR could not be created: HTTP '+r.status);return r.json()},
   requestCI:async({branch:ciBranch,commitSha:ciSha})=>{
    if(ciSha!==commitSha||!/^robot\/[A-Za-z0-9_-]+\/[1-9][0-9]+$/.test(ciBranch))
     throw Error('brain_ci_scope_invalid');
    const r=await fetch('https://api.github.com/repos/www-infinity4/QuantaPhi/actions/workflows/bubbles-brain-full-diagnostic.yml/dispatches',{
     method:'POST',headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,
      'Content-Type':'application/vnd.github+json','Accept':'application/vnd.github+json'},
     body:JSON.stringify({ref:ciBranch}),signal:AbortSignal.timeout(20000)});
    return r.status===204;
   }});
  if(report.publication.publishedToDefault!==false||report.publication.draft!==true)
   throw Error('writer_must_publish_draft_pr_only');
  report.status='committed_unverified';
  report.preview={baseSha:report.baseSha,commitSha,paths,
   summary:'Reviewed draft PR — CI, owner merge and deployment unverified: '+report.jobId,jobId:report.jobId};
  await call('result',{status:'committed_unverified',commitSha,testsPassed,reviewApproved,
   message:'Source patch is in draft PR '+report.publication.prUrl+
    '. CI dispatch '+(report.publication.ciDispatchRequested?'requested':'not verified')+'. '+
    ' Target CI, owner merge, live site and Android acceptance remain unverified.'});
  throw Object.assign(new Error('draft_pr_review_pending'),{reviewPending:true});

  }
  report.preview={baseSha:git('rev-parse',commitSha+'^'),commitSha,paths:git('diff-tree','--no-commit-id','--name-only','-r',commitSha).split('\n').filter(Boolean),summary:'Bot repair: '+report.jobId,jobId:report.jobId};
  await event('greenbeans','Committed '+commitSha.slice(0,9)+' for '+report.jobId+'. Waiting for the deployed source, then opening the hosted Android browser.',{commitSha});
  // The existing .org edge serves source from main. Verify exact deployed bytes, not HTTP alone.
  let matched=false;
  const deployedPaths=paths;
  for(let attempt=0;attempt<18&&!matched;attempt++){
   matched=true;
   for(const path of deployedPaths){const r=await fetch('https://quantaphi.org/'+path+'?brainCommit='+commitSha+'&attempt='+attempt,{cache:'no-store',signal:AbortSignal.timeout(20000)});if(!r.ok||await r.text()!==patched[path])matched=false;}
   if(!matched)await new Promise(resolve=>setTimeout(resolve,10000));
  }
  if(!matched)throw Error('Committed source has not reached the .org deployment');
  if(!clearJob)throw Error('Committed patch requires a job-specific browser acceptance adapter');
  await browserCheck();
  await call('result',{status:'deployed_verified',commitSha,testsPassed,browserPassed:true,deployedFilesMatched:true,reviewApproved,message:'Fixed '+report.jobId+'. GPT reviewed the patch; tests passed; exact source is live on .org. Hosted Android browser verified Clear text, draft persistence after reload, and the touch target. Screenshot and logs are in this run.'});
  report.status='deployed_verified';
 }
}catch(e){
 if(e.reviewPending){report.status='committed_unverified';}else{
 report.status=commitSha?'committed_unverified':'blocked';report.error=e.message;
 if(e.runnerFailure){
  report.runnerFailure=e.runnerFailure;
  console.error(report.status,e.runnerFailure.operation,'HTTP',e.runnerFailure.httpStatus,e.message);
 }else console.error(report.status,e.message);
 if(lease)try{await call('result',{status:report.status,commitSha,testsPassed,reviewApproved,message:report.error});}catch(resultError){report.receiptError=resultError.message;}
 process.exitCode=1;}
}finally{if(lease&&/^[a-f0-9]{40}$/.test(commitSha||report.baseSha||''))try{report.visualEvidence=await archiveScreenshots('brain-receipts',{repository:lease.job.repository||lease.repository,commitSha:commitSha||report.baseSha},call)}catch(e){report.evidenceArchiveError=String(e.message).slice(0,300)}
 if(report.preview){try{
  const pair=await capturePair({...report.preview,status:report.status==='deployed_verified'?'deployed_verified':'committed_unverified'});
  await fs.writeFile('brain-receipts/work-preview.json',JSON.stringify(pair));
  await call('preview',{preview:pair,verificationToken:process.env.GITHUB_TOKEN});report.previewPublished=true;
 }catch(e){report.previewError=e.message;}}
 report.commitSha=commitSha||null;report.testsPassed=testsPassed;
 await fs.mkdir('brain-receipts',{recursive:true});await fs.writeFile('brain-receipts/report.json',JSON.stringify(report,null,2));
}

