// Cloudflare Brain zero-traffic staging preflight and postflight.
// This script NEVER uploads, deploys or changes a Worker or any secret.
// It compares binding identities in memory, and records only safe metadata.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const mode=process.argv[2];
const worker='infinity-brain-clock';
const account=process.env.CLOUDFLARE_ACCOUNT_ID;
const token=process.env.CLOUDFLARE_API_TOKEN;
const receiptPath='repository-receipts/brain-clock-staged-version.json';
const statePath='/tmp/brain-clock-version-before.json';
function sourceReceipt(){
 const evidence=JSON.parse(readFileSync(receiptPath,'utf8'));
 if(evidence.stageReady!==true||evidence.stageUploadAttempted!==false||
  evidence.sourceDryRunVerified!==true||
  evidence.githubSha!==process.env.GITHUB_SHA||
  !/^[a-f0-9]{64}$/.test(evidence.sourceBundleSha256||''))
  throw Error('source_bundle_stage_provenance_missing_or_unverified');
 return evidence;
}

const REQUIRED={
 WORK_DB:'d1',CLOCK:'durable_object_namespace',BOT_WALLET:'service',
 MODELS:'service',WRITER_AI:'ai',BOT_WORK_SECRET:'secret_text',
 WRITER_OWNER_HASH:'plain_text'
};
if(!['before','after'].includes(mode))throw Error('stage_validation_mode_invalid');
if(!/^[a-f0-9]{32}$/.test(account||'')||!token)
 throw Error('cloudflare_staging_account_or_token_missing');
const base='/accounts/'+account+'/workers/scripts/'+worker;
async function api(path){
 const res=await fetch('https://api.cloudflare.com/client/v4'+path,{
  headers:{Authorization:'Bearer '+token,Accept:'application/json'},
  redirect:'error',signal:AbortSignal.timeout(15000)
 });
 if(!res.ok)throw Error('cloudflare_read_failed_'+res.status+'_'+path.split('/').at(-1));
 const body=await res.json();
 if(body?.success!==true)throw Error('cloudflare_response_unsuccessful');
 return body.result;
}
function deployment(list){
 const current=(list?.deployments||list||[])[0];
 if(!current?.id||current.versions?.length!==1||current.versions[0]?.percentage!==100||
  !/^[a-f0-9-]{36}$/.test(current.versions[0]?.version_id||''))
  throw Error('expected_exactly_one_100_percent_deployed_version');
 return {id:current.id,versionId:current.versions[0].version_id};
}
function bindings(version){
 const list=version?.resources?.bindings;
 if(!Array.isArray(list))throw Error('script_version_binding_list_unavailable');
 const map=new Map(list.map(v=>[v.name,v]));
 for(const [name,type] of Object.entries(REQUIRED))
  if(map.get(name)?.type!==type)throw Error('required_binding_absent_or_wrong_type: '+name);
 return Object.fromEntries([...map].sort(([a],[b])=>a.localeCompare(b)));
}
function runtimeEvidence(live,candidate){
 const active=live?.resources?.script_runtime;
 const staged=candidate?.resources?.script_runtime;
 const flags=v=>[...(v?.compatibility_flags||[])].sort();
 const classes=v=>(v?.resources?.script?.named_handlers||[])
  .filter(h=>h.handlers?.includes('class')).map(h=>h.name).sort();
 const blockers=[];
 if(active?.migration_tag!=='v1')blockers.push('active_migration_unverified');
 if(!staged?.migration_tag)blockers.push('candidate_migration_unreported');
 else if(staged.migration_tag!==active?.migration_tag)blockers.push('migration_tag_changed');
 if(!active?.compatibility_date||staged?.compatibility_date!==active.compatibility_date)
  blockers.push('compatibility_date_changed');
 const expected=[...new Set([...flags(active),'fetch_redirect_error'])].sort();
 if(!expected.includes('global_fetch_strictly_public')||JSON.stringify(flags(staged))!==JSON.stringify(expected))
  blockers.push('candidate_runtime_flags_changed');
 if(!classes(live).includes('BrainClock')||JSON.stringify(classes(live))!==JSON.stringify(classes(candidate)))
  blockers.push('clock_class_drift');
 for(const name of ['CLOCK','WORK_DB']){
  const field=name==='CLOCK'?'namespace_id':'database_id';
  const identity=v=>v?.resources?.bindings?.find(x=>x.name===name)?.[field];
  if(!identity(live)||identity(live)!==identity(candidate))blockers.push(name+'_identity_unverified');
 }
 return {liveVersion:live.id,candidateVersion:candidate.id,
  activeMigration:active?.migration_tag??null,candidateMigration:staged?.migration_tag??null,
  blockers,releaseAuthorized:false};
}
// The script-level tag can describe an undeployed upload. Only omit the
// already-applied creation step for this exact, verified singleton baseline.
function versionConfig(config,active,current,latest,hash){
 const migration='[[migrations]]\ntag = "v1"\nnew_sqlite_classes = ["BrainClock"]\n';
 if(latest.resources?.script_runtime?.migration_tag==='v1')return config;
 const bound=current.resources.bindings;
 if(active.id!=='ab70a0cb-e9d1-4871-b179-450a39ace452'||
    active.versionId!=='63c87dd9-626d-45b4-a620-45afd836bde0'||current.id!==active.versionId||
    current.resources.script_runtime?.migration_tag!=='v1'||
    latest.id!=='34e9c0f1-c172-4954-8d46-a3b6ce7c88a9'||
    hash(config)!=='0f75b0ea9f34764fc57f5c3b666d828fac246716d2367c320993e0c476431be6'||
    !config.includes(migration)||bound.length!==15||
    !bound.some(b=>b.name==='CLOCK'&&b.class_name==='BrainClock'&&b.namespace_id==='8382b0eec646486191f23cb0caf0ed8b')||
    !bound.some(b=>b.name==='WORK_DB'&&b.database_id==='4aa6a463-02c6-48c3-854f-a87c0ca5f41c')||
    runtimeEvidence(current,latest).blockers.join(',')!=='candidate_migration_unreported'||
    compareBindings(bindings(current),bindings(latest)).length)
  throw Error('cannot_prove_prior_v1_application');
 return config.replace(migration,'');
}
function compareBindings(a,b){
 const names=Object.keys(a);
 const added=Object.keys(b).filter(name=>!Object.hasOwn(a,name));
 // #1296 / #2201: the ONLY admitted additive binding is the explicitly
 // approved Bubble Bits enablement. This is still zero-traffic staging.
 if(names.some(name=>!Object.hasOwn(b,name))||added.some(name=>
  name!=='BUBBLE_BITS_ENABLED'||b[name]?.name!==name||
  b[name]?.type!=='plain_text'||b[name]?.text!=='1'||
  Object.keys(b[name]).some(key=>!['name','type','text'].includes(key))))
  throw Error('candidate_binding_names_changed');
 for(const name of names){
  const prior=a[name],candidate=b[name];
  // Never print binding values or decrypted owner identifiers. Verify all
  // identities and routing config, not merely binding labels or types.
  if(JSON.stringify(prior)!==JSON.stringify(candidate))
   throw Error('candidate_binding_identity_changed: '+name);
 }
 return added;
}
if(mode==='before'){
 sourceReceipt();
 const active=deployment(await api(base+'/deployments'));
 const current=await api(base+'/versions/'+active.versionId);
 const bound=bindings(current);
 // The newest upload can be different from the deployed singleton.
 // Report stale metadata without preventing a corrective version upload.
 const versions=await api(base+'/versions?per_page=1');
 const latest=(versions?.items||versions)?.[0]?.id;
 if(!/^[a-f0-9-]{36}$/.test(latest||''))throw Error('candidate_version_list_missing');
 const staged=latest===active.versionId?current:await api(base+'/versions/'+latest);
 const preflight=runtimeEvidence(current,staged);
 writeFileSync(receiptPath,JSON.stringify({...sourceReceipt(),preflight},null,2)+'\n');
 console.log('Brain runtime preflight '+JSON.stringify(preflight));
 if(preflight.blockers.includes('active_migration_unverified'))throw Error('active_migration_unverified');
 const directory='workers/infinity-brain-clock/';
 const original=readFileSync(directory+'wrangler.toml','utf8');
 const uploadConfig=versionConfig(original,active,current,staged,s=>createHash('sha256').update(s).digest('hex'));
 writeFileSync(directory+'wrangler.stage.toml',uploadConfig,{flag:'wx',mode:0o600});
 // Keep this temporary file on the short-lived GitHub runner only.
 writeFileSync(statePath,JSON.stringify({active,latest,bindings:bound,at:Date.now()}),{mode:0o600});
 console.log('Cloudflare baseline saved: single active production version; all required binding types present.');
}else{
 const prior=JSON.parse(readFileSync(statePath,'utf8'));
 const source=sourceReceipt();
 const active=deployment(await api(base+'/deployments'));
 if(active.id!==prior.active.id||active.versionId!==prior.active.versionId)
  throw Error('production_worker_traffic_changed_during_stage');
 const versions=await api(base+'/versions?per_page=5');
 const list=versions?.items||versions||[];
 if(!Array.isArray(list)||!list.length)throw Error('candidate_version_list_missing');
 const candidateId=list[0].id;
 if(candidateId===prior.latest||candidateId===prior.active.versionId||!/^[a-f0-9-]{36}$/.test(candidateId||''))
  throw Error('no_new_immutable_stage_version');
 const candidate=await api(base+'/versions/'+candidateId);
 const live=await api(base+'/versions/'+active.versionId);
 const postflight=runtimeEvidence(live,candidate);
 if(postflight.blockers.length){
  writeFileSync(receiptPath,JSON.stringify({...source,postflight,status:'stage_runtime_unverified',
   stageUploadAttempted:true,stageVersionVerified:false},null,2)+'\n');
  throw Error('stage_runtime_unverified '+postflight.blockers.join(','));
 }
 const approvedAddedBindings=compareBindings(prior.bindings,bindings(candidate));
 const message=String(candidate.annotations?.['workers/message']||'');
 if(!message.includes(String(process.env.GITHUB_SHA||''))||!message.includes('recovery'))
  throw Error('staged_source_commit_provenance_missing');
 mkdirSync('repository-receipts',{recursive:true});
 const receipt={...source,postflight,status:'staged_zero_traffic',stageUploadAttempted:true,
  stageVersionVerified:true,stagedVersionId:candidateId,
  previousActiveVersionId:prior.active.versionId,
  productionDeploymentId:active.id,productionUnchanged:true,
  allBindingIdentitiesMatched:true,approvedAddedBindings,
  githubSha:process.env.GITHUB_SHA,canaryPromoted:false,
  verifiedAt:new Date().toISOString()};
 writeFileSync(receiptPath,JSON.stringify(receipt,null,2)+'\n');
 console.log('Staging VERIFIED: existing binding identities match baseline; approved additions recorded; Cloudflare active traffic remains unchanged.');
}
