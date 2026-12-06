import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runWatsonWriter} from '../workers/bubbles-tools/writer-inference.mjs';
import {runWriterInference} from '../workers/infinity-brain-clock/watson-writer.mjs';
import {directGithubAgent} from '../workers/infinity-brain-clock/direct-github.mjs';
import gateway from '../workers/bubbles-tools/worker.mjs';

const model='@cf/openai/gpt-oss-120b';
const options={messages:[{role:'user',content:'Synthetic public source fixture'}],max_tokens:100};
const providerToken='fixture-provider-token';

test('private service uses only its stored token at the fixed Watson provider',async()=>{
 let calls=0;
 const result=await runWatsonWriter({WATSON_OWNER_AI_TOKEN:providerToken},model,options,async(url,request)=>{
  calls++;
  assert.equal(url,'https://api.cloudflare.com/client/v4/accounts/392a60022046dd9f6d11b1d4b511a2ad/ai/run/'+model);
  assert.equal(request.headers.Authorization,'Bearer '+providerToken);
  assert.equal(request.redirect,'error');
  assert.deepEqual(JSON.parse(request.body),options);
  return Response.json({success:true,result:{response:'FIXTURE READY'}});
 });
 assert.deepEqual(result,{ok:true,result:{response:'FIXTURE READY'}});
 assert.equal(calls,1);
 assert.doesNotMatch(JSON.stringify(result),/fixture-provider-token|Authorization/);
});

test('invalid input, missing token and unsupported models fail before inference',async()=>{
 const send=()=>assert.fail('no provider request admitted');
 assert.equal((await runWatsonWriter({},model,options,send)).error,'watson_writer_unavailable');
 assert.equal((await runWatsonWriter({WATSON_OWNER_AI_TOKEN:providerToken},'unknown',options,send)).error,'watson_writer_model_unsupported');
 for(const input of [null,[],{}, {messages:[]}, {...options,stream:true},
  {messages:[{role:'user',content:'x'.repeat(2_000_000)}]}]){
  assert.equal((await runWatsonWriter({WATSON_OWNER_AI_TOKEN:providerToken},model,input,send)).error,'watson_writer_invalid_request');
 }
});

test('service returns fixed failure codes and never raw provider or transport errors',async()=>{
 for(const send of [
  async()=>{throw Error('private '+providerToken);},
  async()=>new Response('private '+providerToken,{status:403}),
  async()=>Response.json({success:false,errors:[{message:'private '+providerToken}]},{status:401})
 ]){
  const result=await runWatsonWriter({WATSON_OWNER_AI_TOKEN:providerToken},model,options,send);
  assert.equal(result.ok,false);
  assert.match(result.error,/^watson_writer_(?:request_failed|invalid_response)$/);
  assert.doesNotMatch(JSON.stringify(result),/private|fixture-provider-token/);
 }
});

test('JSON quota and non-JSON throttle cross the service without retries or fallback',async()=>{
 for(const [body,headers,expected] of [
  [JSON.stringify({success:false,errors:[{code:4006,message:'Daily free allocation of neurons exceeded'}]}),{},'provider_quota_exhausted'],
  ['<html>temporary throttle</html>',{'Retry-After':'23'},'watson_writer_rate_limited']
 ]){
  let calls=0;
  const env={WATSON_WRITER_PROVIDER:'watson-service',
   WRITER_AI:{run:()=>assert.fail('no original-account fallback')},
   WATSON_WRITER_SERVICE:{run:(m,input)=>runWatsonWriter({WATSON_OWNER_AI_TOKEN:providerToken},m,input,async()=>{
    calls++;return new Response(body,{status:429,headers});
   })}};
  await assert.rejects(runWriterInference(env,model,options),error=>
   error.message===expected&&(expected!=='watson_writer_rate_limited'||error.status===429&&error.retryAfter==='23'));
  assert.equal(calls,1);
 }
});

test('the private named entrypoint delegates inference while public HTTP routes stay unavailable',async t=>{
 const source=readFileSync(new URL('../workers/bubbles-tools/entrypoint.mjs',import.meta.url),'utf8')
  .replace("import { WorkerEntrypoint } from 'cloudflare:workers';",'class WorkerEntrypoint {constructor(ctx,env){this.env=env;}}')
  .replace('./writer-inference.mjs',new URL('../workers/bubbles-tools/writer-inference.mjs',import.meta.url).href)
  .replace('./worker.mjs',new URL('../workers/bubbles-tools/worker.mjs',import.meta.url).href);
 const entry=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 assert.equal(entry.default,gateway);
 assert.equal(Object.hasOwn(entry.WatsonWriter.prototype,'fetch'),false);
 let calls=0;
 t.mock.method(globalThis,'fetch',async()=>{calls++;return Response.json({success:true,result:{response:'PRIVATE READY'}});});
 const service=new entry.WatsonWriter({},{WATSON_OWNER_AI_TOKEN:providerToken});
 assert.equal((await service.run(model,options)).result.response,'PRIVATE READY');
 for(const path of ['/writer','/v1/writer','/WatsonWriter']){
  const response=await gateway.fetch(new Request('https://tools.test'+path,{method:'POST',
   headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},body:JSON.stringify(options)}),
   {WATSON_OWNER_AI_TOKEN:providerToken});
  assert.equal(response.status,404);
 }
 assert.equal(calls,1);
});

test('an existing direct GitHub read completes beyond iteration two using the private writer',async()=>{
 const sha='a'.repeat(40),receipts=[],models=[];
 const steps=[
  {tool_calls:[{name:'read_repository',arguments:{}}]},
  {tool_calls:[{name:'list_workflows',arguments:{}}]},
  {tool_calls:[{name:'list_runs',arguments:{}}]},
  {tool_calls:[{name:'finish',arguments:{summary:'Synthetic public reads complete.'}}]}
 ];
 const service={run:(m,input)=>runWatsonWriter({WATSON_OWNER_AI_TOKEN:providerToken},m,input,async(url,request)=>{
  models.push(JSON.parse(request.body));
  return Response.json({success:true,result:steps.shift()});
 })};
 const env={GITHUB_TOKEN:'fixture-github-token',WATSON_WRITER_PROVIDER:'watson-service',WATSON_WRITER_SERVICE:service};
 env.WRITER_AI={run:(m,input)=>runWriterInference(env,m,input)};
 const result=await directGithubAgent(env,{repository:'www-infinity4/QuantaPhi',mode:'read',request:'Inspect public repository, workflows and run status.'},async(url,request)=>{
  assert.equal(request.method,'GET');
  if(url.endsWith('/git/ref/heads/main'))return Response.json({object:{sha}});
  if(url.includes('/actions/workflows'))return Response.json({total_count:0,workflows:[]});
  if(url.includes('/actions/runs'))return Response.json({workflow_runs:[]});
  return Response.json({default_branch:'main',full_name:'www-infinity4/QuantaPhi'});
 },async receipt=>receipts.push(receipt));
 assert.equal(result.status,'inspected');
 assert.equal(models.length,4);
 assert.equal(receipts.length,3);
 assert.equal(result.testsVerified,false);
 assert.doesNotMatch(JSON.stringify(models),/fixture-provider-token|fixture-github-token/);
});
