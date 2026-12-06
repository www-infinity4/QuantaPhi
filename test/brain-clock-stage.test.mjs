import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const config=readFileSync('workers/infinity-brain-clock/wrangler.toml','utf8');
const workflow=readFileSync('.github/workflows/brain-clock-stage-verified.yml','utf8');
const script=readFileSync('scripts/verify-brain-stage.mjs','utf8');
test('source-only Brain staging retains existing owner identity and secret bindings',()=>{
 assert.match(config,/^keep_vars = true$/m);
 assert.match(config,/\[secrets\]\s*\nrequired = \["BOT_WORK_SECRET"\]/);
 for(const name of ['WORK_DB','CLOCK','BOT_WALLET','MODELS','WRITER_AI'])
  assert.match(config,new RegExp('\\b'+name+'\\b'));
});
test('a trusted main commit may stage a zero-traffic version but NEVER routes production Worker traffic',()=>{
 assert.match(workflow,/^  workflow_dispatch:/m);
 assert.match(workflow,/^  push:/m);
 assert.doesNotMatch(workflow,/^  (?:schedule|pull_request):/m);
 assert.match(workflow,/^\s*--dry-run --outdir \/tmp\/brain-clock-staged-build$/m);
 assert.match(workflow,/wrangler@4 versions upload/);
 assert.doesNotMatch(workflow,/wrangler@4 versions deploy/);
 assert.equal((workflow.match(/wrangler@4 deploy\b/g)||[]).length,1);
 const build=workflow.slice(workflow.indexOf('npx --yes wrangler@4 deploy'));
 assert.match(build,/--dry-run/);
 assert.match(workflow,/persist-credentials: false/);
 assert.equal((workflow.match(/if: \${{ steps\.stage_gate\.outputs\.stage_ready == 'true' }}/g)||[]).length,3);
 assert.match(workflow,/node scripts\/brain-stage-source-receipt\.mjs gate/);
 assert.match(workflow,/CLOUDFLARE_API_TOKEN: \${{ secrets\.CLOUDFLARE_API_TOKEN }}/);
 assert.match(workflow,/This workflow never deploys a Worker/);
});
test('staging preflight checks every sensitive binding BEFORE upload and then exact identity AFTER',()=>{
 const check=workflow.indexOf('Verify original live version');
 const stage=workflow.indexOf('Upload immutable version');
 const verify=workflow.indexOf('Prove staged version');
 assert.ok(check>0&&stage>check&&verify>stage);
 assert.match(workflow,/node scripts\/verify-brain-stage\.mjs before/);
 assert.match(workflow,/node scripts\/verify-brain-stage\.mjs after/);
 for(const name of ['BOT_WORK_SECRET','WRITER_OWNER_HASH','WORK_DB','CLOCK','MODELS','BOT_WALLET'])
  assert.match(script,new RegExp('\\b'+name+'\\b'));
 for(const phrase of ['production_worker_traffic_changed_during_stage','candidate_binding_identity_changed',
  'no_new_immutable_stage_version','source','candidate_version_list_missing'])
  assert.ok(script.includes(phrase),phrase);
 assert.match(script,/productionUnchanged:true/);
 assert.match(script,/canaryPromoted:false/);
 assert.doesNotMatch(script,/method:\s*['"](?:POST|PUT|PATCH|DELETE)['"]/);
});

test('staging admits only the owner-approved additive Bubble Bits flag, keeping every existing binding identical',()=>{
 const start=script.indexOf('function compareBindings(');
 const end=script.indexOf("\nif(mode==='before')",start);
 assert.ok(start>=0&&end>start);
 const compare=new Function(script.slice(start,end)+'\nreturn compareBindings;')();
 const before={WORK_DB:{name:'WORK_DB',type:'d1',id:'original'},BOT_WORK_SECRET:{name:'BOT_WORK_SECRET',type:'secret_text'}};
 const flag={name:'BUBBLE_BITS_ENABLED',type:'plain_text',text:'1'};
 assert.doesNotThrow(()=>compare(before,before));
 assert.doesNotThrow(()=>compare(before,{...before,BUBBLE_BITS_ENABLED:flag}));
 assert.throws(()=>compare(before,{...before,BUBBLE_BITS_ENABLED:{...flag,text:'0'}}),/candidate_binding/);
 assert.throws(()=>compare(before,{...before,BUBBLE_BITS_ENABLED:{...flag,type:'secret_text'}}),/candidate_binding/);
 assert.throws(()=>compare(before,{...before,BUBBLE_BITS_ENABLED:flag,UNAPPROVED:{name:'UNAPPROVED',type:'plain_text',text:'1'}}),/candidate_binding/);
 assert.throws(()=>compare(before,{...before,WORK_DB:{...before.WORK_DB,id:'different'},BUBBLE_BITS_ENABLED:flag}),/candidate_binding/);
 assert.throws(()=>compare(before,{WORK_DB:before.WORK_DB,BUBBLE_BITS_ENABLED:flag}),/candidate_binding/);
 assert.throws(()=>compare({...before,BUBBLE_BITS_ENABLED:flag},{...before,BUBBLE_BITS_ENABLED:{...flag,text:'0'}}),/candidate_binding/);
});

test('Watson staging permits only the complete private service pair and preserves every original binding',()=>{
 const start=script.indexOf('function compareBindings(');
 const end=script.indexOf("\nif(mode==='before')",start);
 const compare=new Function(script.slice(start,end)+'\nreturn compareBindings;')();
 const before={WORK_DB:{name:'WORK_DB',type:'d1',id:'original'},
  BOT_WORK_SECRET:{name:'BOT_WORK_SECRET',type:'secret_text'}};
 const pair={
  WATSON_WRITER_PROVIDER:{name:'WATSON_WRITER_PROVIDER',type:'plain_text',text:'watson-service'},
  WATSON_WRITER_SERVICE:{name:'WATSON_WRITER_SERVICE',type:'service',service:'bubbles-tools',
   environment:'production',entrypoint:'WatsonWriter'}
 };
 assert.deepEqual(compare(before,{...before,...pair}),Object.keys(pair));
 for(const bad of [
  {WATSON_WRITER_PROVIDER:pair.WATSON_WRITER_PROVIDER},
  {WATSON_WRITER_SERVICE:pair.WATSON_WRITER_SERVICE},
  {...pair,WATSON_WRITER_PROVIDER:{...pair.WATSON_WRITER_PROVIDER,text:'watson'}},
  {...pair,WATSON_WRITER_SERVICE:{...pair.WATSON_WRITER_SERVICE,service:'other-worker'}},
  {...pair,WATSON_WRITER_SERVICE:{...pair.WATSON_WRITER_SERVICE,entrypoint:'default'}},
  {...pair,WATSON_WRITER_SERVICE:{...pair.WATSON_WRITER_SERVICE,environment:'staging'}},
  {...pair,WATSON_OWNER_AI_TOKEN:{name:'WATSON_OWNER_AI_TOKEN',type:'secret_text'}}
 ])assert.throws(()=>compare(before,{...before,...bad}),/candidate_binding/);
 assert.throws(()=>compare(before,{...before,...pair,WORK_DB:{...before.WORK_DB,id:'replacement'}}),/candidate_binding_identity/);
});
